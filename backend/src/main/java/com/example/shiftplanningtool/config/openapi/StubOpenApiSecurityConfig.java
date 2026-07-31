package com.example.shiftplanningtool.config.openapi;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.GlobalOpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("openapi & stub-idp")
public class StubOpenApiSecurityConfig {

    private static final String DEV_SUBJECT = "devSubject";
    private static final String DEV_EMAIL = "devEmail";

    @Bean
    public GlobalOpenApiCustomizer devHeaderSecurityCustomizer() {
        return openApi -> {
            if (openApi.getComponents() == null) {
                openApi.setComponents(new Components());
            }

            openApi.getComponents()
                    .addSecuritySchemes(
                            DEV_SUBJECT,
                            headerScheme("X-Dev-Subject")
                    )
                    .addSecuritySchemes(
                            DEV_EMAIL,
                            headerScheme("X-Dev-Email")
                    );

            openApi.addSecurityItem(
                    new SecurityRequirement()
                            .addList(DEV_SUBJECT)
                            .addList(DEV_EMAIL)
            );
        };
    }

    private SecurityScheme headerScheme(String headerName) {
        return new SecurityScheme()
                .type(SecurityScheme.Type.APIKEY)
                .in(SecurityScheme.In.HEADER)
                .name(headerName);
    }
}