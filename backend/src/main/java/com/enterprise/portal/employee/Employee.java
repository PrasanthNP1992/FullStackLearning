package com.enterprise.portal.employee;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.enterprise.portal.department.Department;

/**
 * The shape of one employee — the Java twin of `Employee` in employee.model.ts.
 *
 * A "record" is a short way to write a class that just holds data.
 * Spring automatically converts it to JSON like:
 *   { "id": 1, "firstName": "Priya", ..., "address": { "city": "Bengaluru", ... } }
 * Field names must match the TypeScript names exactly.
 */
public record Employee(
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone,
        LocalDate dateOfBirth,      // sent as "1992-04-12"
        Gender gender,              // sent as "FEMALE"
        Department department,     // sent as { "id": 2, "name": "Finance" } (from the departments table)
        String designation,
        EmploymentType employmentType,
        LocalDate joiningDate,
        BigDecimal salary,          // BigDecimal = exact numbers, the right type for money
        Address address,
        String notes
) {

    public record Address(String street, String city, String state, String zipCode) {
    }

    public enum Gender { MALE, FEMALE, OTHER }

    public enum EmploymentType { FULL_TIME, PART_TIME, CONTRACT }
}
