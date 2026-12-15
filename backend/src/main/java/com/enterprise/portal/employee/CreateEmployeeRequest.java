package com.enterprise.portal.employee;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.enterprise.portal.common.validation.MinAge;
import com.enterprise.portal.employee.Employee.EmploymentType;
import com.enterprise.portal.employee.Employee.Gender;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * What Angular sends when it creates OR edits an employee (no id — the server owns the id).
 *
 * The annotations are the BACKEND rules. They match the Angular form's rules, but they protect
 * the API even if someone skips the UI (Postman, curl, a bug in the frontend...).
 * They are checked when the controller says @Valid.
 */
public record CreateEmployeeRequest(

        @NotBlank(message = "First name is required")
        @Size(min = 2, max = 50, message = "First name must be 2 to 50 characters")
        @Pattern(regexp = NAME_REGEX, message = "First name can contain only letters, spaces, ' and -")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(min = 2, max = 50, message = "Last name must be 2 to 50 characters")
        @Pattern(regexp = NAME_REGEX, message = "Last name can contain only letters, spaces, ' and -")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 100, message = "Email cannot exceed 100 characters")
        String email,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^\\d{10}$", message = "Phone must be exactly 10 digits")
        String phone,

        @NotNull(message = "Date of birth is required")
        @MinAge(value = 18, message = "Employee must be at least 18 years old")
        LocalDate dateOfBirth,

        @NotNull(message = "Gender is required")
        Gender gender,

        /* Only the department's ID is sent (e.g. 2), not its name: the employee just POINTS to a department.
           EmployeeService checks that this id really exists in the departments table. */
        @NotNull(message = "Department is required")
        Long departmentId,

        @NotBlank(message = "Designation is required")
        @Size(max = 80, message = "Designation cannot exceed 80 characters")
        String designation,

        @NotNull(message = "Employment type is required")
        EmploymentType employmentType,

        @NotNull(message = "Joining date is required")
        @PastOrPresent(message = "Joining date cannot be in the future")
        LocalDate joiningDate,

        @NotNull(message = "Salary is required")
        @DecimalMin(value = "10000", message = "Salary must be at least 10,000")
        @DecimalMax(value = "10000000", message = "Salary cannot exceed 10,000,000")
        BigDecimal salary,

        /* @Valid = "also check the rules INSIDE the address" (nested object). */
        @NotNull(message = "Address is required")
        @Valid
        AddressRequest address,

        @Size(max = 500, message = "Notes cannot exceed 500 characters")
        String notes
) {

    /** Letters, spaces, apostrophes and hyphens; must start with a letter (same as Angular's personName). */
    static final String NAME_REGEX = "^[A-Za-z][A-Za-z '-]*$";

    public record AddressRequest(
            @NotBlank(message = "Street is required")
            @Size(max = 120, message = "Street cannot exceed 120 characters")
            String street,

            @NotBlank(message = "City is required")
            @Size(max = 50, message = "City cannot exceed 50 characters")
            String city,

            @NotBlank(message = "State is required")
            @Size(max = 50, message = "State cannot exceed 50 characters")
            String state,

            @NotBlank(message = "ZIP / PIN code is required")
            @Pattern(regexp = "^\\d{5,6}$", message = "ZIP / PIN code must be 5 or 6 digits")
            String zipCode
    ) {
    }
}
