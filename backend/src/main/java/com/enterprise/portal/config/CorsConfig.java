package com.enterprise.portal.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * CORS = "Cross-Origin Resource Sharing".
 *
 * The Angular app runs on http://localhost:4200 and this API on http://localhost:8080.
 * Different ports = different "origins", and browsers block such calls by default.
 * This bean tells the browser: "requests from localhost:4200 are allowed".
 *
 * It is a CorsConfigurationSource bean (instead of WebMvcConfigurer) because Spring Security
 * runs BEFORE Spring MVC and must answer the browser's CORS check itself (SecurityConfig: .cors(...)).
 */
@Configuration
public class CorsConfig {

    @Value("${app.cors.allowed-origins}")
    private List<String> allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*")); // includes "Authorization" (our JWT) and "Content-Type"

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
