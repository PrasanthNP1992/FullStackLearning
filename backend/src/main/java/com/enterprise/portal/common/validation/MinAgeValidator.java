package com.enterprise.portal.common.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.time.LocalDate;
import java.time.Period;

/** The check behind @MinAge: returns true = valid, false = invalid. */
public class MinAgeValidator implements ConstraintValidator<MinAge, LocalDate> {

    private int minAge;

    @Override
    public void initialize(MinAge annotation) {
        this.minAge = annotation.value();
    }

    @Override
    public boolean isValid(LocalDate dateOfBirth, ConstraintValidatorContext context) {
        if (dateOfBirth == null) {
            return true; // "is it empty?" is @NotNull's job, not ours
        }
        return Period.between(dateOfBirth, LocalDate.now()).getYears() >= minAge;
    }
}
