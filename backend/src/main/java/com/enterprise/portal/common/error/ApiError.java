package com.enterprise.portal.common.error;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * The ONE shape every error from this API has, so Angular can always read errors the same way.
 *
 * Example (validation failed):
 * {
 *   "timestamp": "2026-11-29T10:15:30Z",
 *   "status": 400,
 *   "error": "Bad Request",
 *   "message": "Validation failed",
 *   "path": "/api/employees",
 *   "fieldErrors": { "email": "Enter a valid email address", "address.zipCode": "ZIP / PIN code must be 5 or 6 digits" }
 * }
 */
@JsonInclude(JsonInclude.Include.NON_NULL) // leave "fieldErrors" out of the JSON when it is null
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
}
