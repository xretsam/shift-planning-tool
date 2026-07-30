package com.example.shiftplanningtool.config.openapi;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("openapi")
public class OpenApiConfig {

    @Bean
    public OpenAPI shiftPlanningOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Shift Planning Tool API")
                        .description("""
                                REST API for managing users, departments,
                                contracts, shifts and shift assignments.
                                """)
                        .version("v1")
                        .contact(new Contact()
                                .name("Shift Planning Tool Team")))
                .components(new Components());
    }

    @Bean
    public GroupedOpenApi applicationApi() {
        return GroupedOpenApi.builder()
                .group("spt-api")
                .pathsToMatch("/api/**")
                .build();
    }
}