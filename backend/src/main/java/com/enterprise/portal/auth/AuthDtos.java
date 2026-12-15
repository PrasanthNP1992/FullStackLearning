package com.enterprise.portal.auth;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

/**
 * The JSON shapes of the login API — Java twins of user.model.ts in Angular.
 * (Small records grouped in one file because they are only used together.)
 */
public final class AuthDtos {

    private AuthDtos() {
    }

    /** What Angular sends:  { "username": "admin", "password": "Admin@123" }  (rememberMe is ignored here). */
    public record LoginRequest(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "Password is required") String password
    ) {
    }

    /** The user info Angular shows (never includes the password hash). */
    public record UserDto(Long id, String username, String fullName, String email, List<String> roles) {
    }

    /** What we send back after a successful login:  { "token": "eyJ...", "user": { ... } } */
    public record LoginResponse(String token, UserDto user) {
    }
}
