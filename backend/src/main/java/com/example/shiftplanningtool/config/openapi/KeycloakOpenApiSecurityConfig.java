package com.example.shiftplanningtool.config.openapi;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.GlobalOpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("openapi & keycloak-idp")
public class KeycloakOpenApiSecurityConfig {

    public static final String BEARER_AUTH = "bearerAuth";

    @Bean
    public GlobalOpenApiCustomizer bearerSecurityCustomizer() {
        return openApi -> {
            if (openApi.getComponents() == null) {
                openApi.setComponents(new Components());
            }

            openApi.getComponents()
                    .addSecuritySchemes(
                            BEARER_AUTH,
                            new SecurityScheme()
                                    .type(SecurityScheme.Type.HTTP)
                                    .scheme("bearer")
                                    .bearerFormat("JWT")
                    );

            openApi.addSecurityItem(
                    new SecurityRequirement()
                            .addList(BEARER_AUTH)
            );
        };
    }
}