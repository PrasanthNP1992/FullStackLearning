package com.enterprise.portal.security;

import java.io.IOException;
import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import com.enterprise.portal.common.error.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Security errors happen in the FILTERS, before any controller runs, so @RestControllerAdvice
 * never sees them. These two handlers write the same ApiError JSON for them:
 *
 *   401 Unauthorized = "who are you?"        (no token, bad token, expired token)
 *   403 Forbidden    = "I know you, but no"  (logged in as USER, trying an ADMIN-only action)
 */
@Component
public class SecurityErrorHandlers {

    private final ObjectMapper objectMapper;

    public SecurityErrorHandlers(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public AuthenticationEntryPoint unauthorized() {
        return (request, response, ex) ->
                write(response, request, HttpStatus.UNAUTHORIZED, "Please log in to continue.");
    }

    public AccessDeniedHandler forbidden() {
        return (request, response, ex) ->
                write(response, request, HttpStatus.FORBIDDEN, "You do not have permission to do this.");
    }

    private void write(HttpServletResponse response, HttpServletRequest request, HttpStatus status, String message)
            throws IOException {
        ApiError body = new ApiError(Instant.now(), status.value(), status.getReasonPhrase(), message,
                request.getRequestURI(), null);
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
