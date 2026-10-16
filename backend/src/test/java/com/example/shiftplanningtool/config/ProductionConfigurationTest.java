package com.example.shiftplanningtool.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.*;

class ProductionConfigurationTest {
    private MockEnvironment production() {
        var environment = new MockEnvironment()
                .withProperty("spring.security.oauth2.resourceserver.jwt.issuer-uri", "https://planning.example.com/auth/realms/shift-planning");
        environment.setActiveProfiles("prod", "keycloak-idp");
        return environment;
    }

    @Test
    void acceptsProductionWithNoSampleDataOrSharedPassword() {
        assertDoesNotThrow(() -> new ProductionConfiguration(production()).validate());
    }

    @Test
    void rejectsEveryDevelopmentProfileEvenWhenSeedingIsDisabled() {
        for (String profile : new String[]{"dev", "dev-stub-idp", "local", "dev-data", "stub-idp", "openapi"}) {
            var environment = production();
            environment.addActiveProfile(profile);
            assertThrows(IllegalStateException.class, () -> new ProductionConfiguration(environment).validate(), profile);
        }
    }

    @Test
    void rejectsSampleDataAndDevelopmentIdentitySeeding() {
        for (String property : new String[]{"app.initialization.dev-data-enabled", "app.initialization.dev-identity-enabled"}) {
            var environment = production().withProperty(property, "true");
            assertThrows(IllegalStateException.class, () -> new ProductionConfiguration(environment).validate());
        }
    }

    @Test
    void requiresHttpsIssuerWithoutCredentialsQueryOrFragment() {
        for (String issuer : new String[]{"", "http://localhost:8081/realms/test", "https://user:password@example.com/realm", "https://example.com/realm?x=1", "https://example.com/realm#test"}) {
            var environment = production().withProperty("spring.security.oauth2.resourceserver.jwt.issuer-uri", issuer);
            assertThrows(IllegalStateException.class, () -> new ProductionConfiguration(environment).validate());
        }
    }

    @Test
    void rejectsSharedPasswordOnboarding() {
        var environment = production().withProperty("app.identity-provisioning.onboarding-mode", "INITIAL_PASSWORD");
        assertThrows(IllegalStateException.class, () -> new ProductionConfiguration(environment).validate());
    }

    @Test
    void bootstrapRequiresAnExplicitIdentityBinding() {
        var environment = production().withProperty("app.initialization.system-admin-enabled", "true")
                .withProperty("app.initialization.system-admin.email", "admin@example.com");
        assertThrows(IllegalStateException.class, () -> new ProductionConfiguration(environment).validate());
        environment.setProperty("app.initialization.system-admin.external-subject", "keycloak-user-id");
        assertDoesNotThrow(() -> new ProductionConfiguration(environment).validate());
    }
}
