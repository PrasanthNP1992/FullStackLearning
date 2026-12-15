import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';

/**
 * Shows ONE friendly validation message for a form control.
 * The message appears only after the user has touched the field (or the form was submitted).
 *
 * Usage:  <app-field-error [control]="form.controls.email" label="Email" />
 */
@Component({
  selector: 'app-field-error',
  template: `
    @if (message(); as msg) {
      <small class="field-error" role="alert">{{ msg }}</small>
    }
  `,
  styles: `
    .field-error {
      display: block;
      margin-top: 4px;
      color: var(--color-danger);
      font-size: 0.8rem;
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input.required<AbstractControl>();
  readonly label = input('This field');

  /** Re-emits whenever the control's value / status / touched state changes. */
  private readonly controlState = toSignal(
    toObservable(this.control).pipe(
      switchMap((c) => c.events.pipe(startWith(null), map(() => ({ c })))),
    ),
  );

  protected readonly message = computed(() => {
    const c = this.controlState()?.c;
    if (!c || !c.errors || !(c.touched || c.dirty)) {
      return null;
    }
    return this.toMessage(c.errors);
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toMessage(errors: Record<string, any>): string {
    const label = this.label();
    const [key, value] = Object.entries(errors)[0];

    switch (key) {
      case 'required':
        return `${label} is required.`;
      case 'requiredTrue':
        return `You must accept this to continue.`;
      case 'email':
        return `Enter a valid email address.`;
      case 'minlength':
        return `${label} must be at least ${value.requiredLength} characters.`;
      case 'maxlength':
        return `${label} cannot exceed ${value.requiredLength} characters.`;
      case 'min':
        return `${label} must be at least ${value.min.toLocaleString()}.`;
      case 'max':
        return `${label} cannot exceed ${value.max.toLocaleString()}.`;
      case 'pattern':
        return `${label} format is invalid.`;
      case 'whitespace':
        return `${label} cannot be blank.`;
      case 'personName':
        return `${label} can contain only letters, spaces, ' and -.`;
      case 'strongPassword':
        return `Must include upper & lower case letters, a number and a symbol.`;
      case 'minAge':
        return `Employee must be at least ${value.requiredAge} years old.`;
      case 'futureDate':
        return `${label} cannot be in the future.`;
      case 'server':
        return value; // the message sent by the backend (ApiError.fieldErrors)
      default:
        return `${label} is invalid.`;
    }
  }
}
