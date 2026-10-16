package com.example.shiftplanningtool.config;

import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;

import java.net.URI;
import java.util.Arrays;
import java.util.Set;

/** Reject development configuration before any ApplicationRunner can seed data. */
@Configuration(proxyBeanMethods = false)
@Profile("prod")
public class ProductionConfiguration {
    private static final Set<String> DEVELOPMENT_PROFILES = Set.of(
            "dev", "dev-stub-idp", "local", "dev-data", "stub-idp", "openapi");

    private final Environment environment;

    public ProductionConfiguration(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    public void validate() {
        if (Arrays.stream(environment.getActiveProfiles()).anyMatch(DEVELOPMENT_PROFILES::contains)) {
            throw new IllegalStateException("The prod profile cannot be combined with development profiles");
        }
        for (String property : Set.of("app.initialization.dev-data-enabled", "app.initialization.dev-identity-enabled")) {
            if (environment.getProperty(property, Boolean.class, false)) {
                throw new IllegalStateException(property + " must be false in production");
            }
        }
        URI issuer = URI.create(required("spring.security.oauth2.resourceserver.jwt.issuer-uri"));
        if (!"https".equals(issuer.getScheme()) || issuer.getHost() == null
                || issuer.getRawUserInfo() != null || issuer.getRawQuery() != null || issuer.getRawFragment() != null) {
            throw new IllegalStateException("The production token issuer must be an HTTPS URL");
        }
        if (!"EMAIL_INVITATION".equals(environment.getProperty("app.identity-provisioning.onboarding-mode", "EMAIL_INVITATION"))) {
            throw new IllegalStateException("Production employee onboarding must use EMAIL_INVITATION");
        }
        if (environment.getProperty("app.initialization.system-admin-enabled", Boolean.class, false)) {
            required("app.initialization.system-admin.email");
            required("app.initialization.system-admin.external-subject");
        }
    }

    private String required(String property) {
        String value = environment.getProperty(property);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(property + " must be configured in production");
        }
        return value;
    }
}
