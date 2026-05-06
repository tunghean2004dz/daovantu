package com.tingbox.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI().info(new Info()
            .title("TingBox API")
            .description("Backend APIs for TingBox user, customer, provider, location, trip, and realtime management.")
            .version("1.0.0")
            .contact(new Contact().name("TingBox Engineering"))
            .license(new License().name("Proprietary")));
    }
}
