import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Reusable custom validators.
 * Each returns `null` when valid, or an error object whose key is used by
 * FieldErrorComponent to pick a message.
 */
export class CustomValidators {
  /** Rejects values that are only spaces (Validators.required lets "   " pass). */
  static noWhitespace(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (typeof value === 'string' && value.length > 0 && value.trim().length === 0) {
      return { whitespace: true };
    }
    return null;
  }

  /** Letters, spaces, apostrophes and hyphens only (for names). */
  static personName(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    if (!value) return null;
    return /^[A-Za-z][A-Za-z '-]*$/.test(value) ? null : { personName: true };
  }

  /** Requires at least one upper-case, one lower-case, one digit and one special character. */
  static strongPassword(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    if (!value) return null;
    const ok = /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
    return ok ? null : { strongPassword: true };
  }

  /** Person must be at least `years` old, based on a yyyy-MM-dd date value. */
  static minAge(years: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const dob = new Date(control.value);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const birthdayNotYetReached =
        today.getMonth() < dob.getMonth() ||
        (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate());
      if (birthdayNotYetReached) age--;
      return age >= years ? null : { minAge: { requiredAge: years, actualAge: age } };
    };
  }

  /** Date must be today or earlier. */
  static notInFuture(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const date = new Date(control.value);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    return date <= endOfToday ? null : { futureDate: true };
  }
}
