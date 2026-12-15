package com.enterprise.portal.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * The security RULES for the whole API.
 *
 * Every request passes through a chain of filters (guards) before reaching a controller:
 *   CORS  ->  our JwtAuthenticationFilter (who is this?)  ->  authorization rules (may they do this?)  ->  controller
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   JwtService jwtService,
                                                   UserDetailsService userDetailsService,
                                                   SecurityErrorHandlers errorHandlers) throws Exception {
        http
                // CSRF protection is for cookie-based logins. We send the token in a header, so it's not needed.
                .csrf(AbstractHttpConfigurer::disable)

                // Use the CorsConfigurationSource bean from CorsConfig (allows the Angular app on :4200).
                .cors(Customizer.withDefaults())

                // STATELESS = no server session. Every request must bring its own token.
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // WHO may call WHAT. Rules are checked top to bottom; the first match wins.
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()          // browser CORS "pre-check"
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll() // anyone may try to log in
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/employees/**").hasAnyRole("ADMIN", "USER") // view
                        .requestMatchers(HttpMethod.POST, "/api/employees/**").hasRole("ADMIN")           // add
                        .requestMatchers(HttpMethod.PUT, "/api/employees/**").hasRole("ADMIN")            // edit
                        .requestMatchers(HttpMethod.GET, "/api/departments/**").hasAnyRole("ADMIN", "USER") // dropdown list
                        .anyRequest().authenticated())                                   // everything else: logged in

                // What to send back when a rule says no (JSON instead of an HTML page).
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(errorHandlers.unauthorized()) // 401: not logged in
                        .accessDeniedHandler(errorHandlers.forbidden()))       // 403: logged in, not allowed

                // Run our JWT check BEFORE Spring's standard username/password filter.
                .addFilterBefore(new JwtAuthenticationFilter(jwtService, userDetailsService),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /** BCrypt = a slow, salted one-way hash. "Admin@123" -> "$2a$10$...". It can be checked, never reversed. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * The AuthenticationManager checks a username + password. Spring Boot builds it from our
     * UserDetailsService (load the user) + PasswordEncoder (compare the hash). AuthController uses it.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
