package com.enterprise.portal.employee;

/**
 * The 3 numbers on the home page:  { "totalEmployees": 1000, "departments": 6, "fullTime": 742 }
 *
 * The DATABASE counts them (SELECT COUNT(*) ...) and sends back just 3 numbers,
 * instead of us downloading all 1000 employees only to count them in the browser.
 */
public record EmployeeSummary(long totalEmployees, long departments, long fullTime) {
}
