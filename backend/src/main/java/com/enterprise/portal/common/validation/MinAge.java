package com.enterprise.portal.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * A CUSTOM validation rule: "this date of birth must be at least N years ago".
 * Same rule as CustomValidators.minAge(18) in Angular.
 *
 * Usage:  @MinAge(18) LocalDate dateOfBirth
 * The actual check is in MinAgeValidator.
 */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = MinAgeValidator.class)
public @interface MinAge {

    /** Minimum age in years. */
    int value();

    String message() default "must be at least {value} years old";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
