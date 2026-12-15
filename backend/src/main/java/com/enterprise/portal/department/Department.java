package com.enterprise.portal.department;

/**
 * What Angular receives for a department: { "id": 2, "name": "Finance" }.
 * Used on its own (GET /api/departments) and inside every employee ("department": { ... }).
 */
public record Department(Long id, String name) {
}
