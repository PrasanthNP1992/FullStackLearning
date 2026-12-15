import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../../core/models/api-error.model';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CreateEmployeeRequest, EMPLOYMENT_TYPES, Employee, Gender } from '../../../core/models/employee.model';
import { DepartmentService } from '../../../core/services/department.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error';
import { CustomValidators } from '../../../shared/validators/custom-validators';

const NAME_VALIDATORS = [
  Validators.required,
  Validators.minLength(2),
  Validators.maxLength(50),
  CustomValidators.noWhitespace,
  CustomValidators.personName,
];

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.scss',
})
export class EmployeeFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /**
   * One form, two modes:
   *   /employees/new       -> no id   -> ADD  (POST)
   *   /employees/3/edit    -> id = 3  -> EDIT (PUT)
   * snapshot is fine here: the id can't change while this page is open.
   */
  protected readonly editId = this.readEditId();
  protected readonly isEdit = this.editId !== null;

  /** Edit mode: true while the employee is being loaded into the form. */
  protected readonly loadingEmployee = signal(this.isEdit);
  /** Edit mode: the values loaded from the server, so Reset can go back to them. */
  private original: Employee | null = null;

  /** Dropdown options, loaded from GET /api/departments (empty until the server answers). */
  protected readonly departments = toSignal(this.departmentService.getAll(), { initialValue: [] });
  protected readonly employmentTypes = EMPLOYMENT_TYPES;
  protected readonly genders: { value: Gender; label: string }[] = [
    { value: 'MALE', label: 'Male' },
    { value: 'FEMALE', label: 'Female' },
    { value: 'OTHER', label: 'Other' },
  ];
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly notesMaxLength = 500;

  protected readonly saving = signal(false);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  /**
   * Strongly-typed reactive form. NonNullableFormBuilder means reset() goes back to
   * the initial values instead of null.
   */
  protected readonly form = this.fb.group({
    // Personal details
    firstName: ['', NAME_VALIDATORS],
    lastName: ['', NAME_VALIDATORS],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    dateOfBirth: ['', [Validators.required, CustomValidators.minAge(18)]],
    gender: this.fb.control<Gender | ''>('', Validators.required),

    // Job details
    // Holds the department's ID (a number), not its name. null = nothing chosen yet.
    departmentId: this.fb.control<number | null>(null, Validators.required),
    designation: ['', [Validators.required, Validators.maxLength(80), CustomValidators.noWhitespace]],
    employmentType: ['FULL_TIME', Validators.required],
    joiningDate: ['', [Validators.required, CustomValidators.notInFuture]],
    salary: this.fb.control<number | null>(null, [Validators.required, Validators.min(10000), Validators.max(10000000)]),

    // Nested group for the address
    address: this.fb.group({
      street: ['', [Validators.required, Validators.maxLength(120), CustomValidators.noWhitespace]],
      city: ['', [Validators.required, Validators.maxLength(50), CustomValidators.noWhitespace]],
      state: ['', [Validators.required, Validators.maxLength(50), CustomValidators.noWhitespace]],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{5,6}$/)]],
    }),

    notes: ['', Validators.maxLength(this.notesMaxLength)],
    agreeTerms: [false, Validators.requiredTrue],
  });

  /** Live character count for the notes textarea. */
  protected readonly notesLength = toSignal(this.form.controls.notes.valueChanges, { initialValue: '' });

  constructor() {
    if (this.editId !== null) {
      this.loadEmployee(this.editId);
    }
  }

  /** Edit mode: GET /api/employees/{id} and fill the form with its values. */
  private loadEmployee(id: number): void {
    this.employeeService.getById(id).subscribe({
      next: (employee) => {
        this.original = employee;
        this.fillForm(employee);
        this.loadingEmployee.set(false);
      },
      error: () => {
        this.errorMessage.set(`Could not load employee ${id}. It may not exist, or the backend is not running.`);
        this.loadingEmployee.set(false);
      },
    });
  }

  protected onSubmit(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalidField();
      return;
    }

    const { agreeTerms, ...values } = this.form.getRawValue();
    const request = { ...values, salary: Number(values.salary) } as CreateEmployeeRequest;

    this.saving.set(true);

    // EDIT -> PUT /api/employees/{id}, then open the details page to show the saved values.
    if (this.editId !== null) {
      this.employeeService.update(this.editId, request).subscribe({
        next: (employee) => {
          this.saving.set(false);
          this.router.navigate(['/employees', employee.id]);
        },
        error: (err: HttpErrorResponse) => this.showSaveError(err),
      });
      return;
    }

    // ADD -> POST /api/employees
    this.employeeService.create(request).subscribe({
      next: (employee) => {
        this.saving.set(false);
        this.successMessage.set(`${employee.firstName} ${employee.lastName} was added successfully.`);
        this.onReset();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (err: HttpErrorResponse) => this.showSaveError(err),
    });
  }

  /**
   * Turns the backend's ApiError into messages on screen.
   *   400 with fieldErrors -> put each message under its own field (e.g. "address.zipCode")
   *   404                  -> the employee no longer exists
   *   0                    -> no response at all: the backend is not running
   *   anything else        -> the backend's own message
   */
  private showSaveError(err: HttpErrorResponse): void {
    this.saving.set(false);
    const apiError = err.error as ApiError | null;

    if (err.status === 400 && apiError?.fieldErrors) {
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        const control = this.form.get(field); // form.get understands dotted paths like "address.zipCode"
        control?.setErrors({ server: message });
        control?.markAsTouched();
      }
      this.errorMessage.set('The server rejected some fields. Please fix the highlighted fields.');
    } else if (err.status === 0) {
      this.errorMessage.set('Could not reach the server. Is the backend running on port 8080?');
    } else {
      this.errorMessage.set(apiError?.message ?? 'Could not save the employee. Please try again.');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Add mode: clear the form. Edit mode: go back to the values loaded from the server. */
  protected onReset(): void {
    this.form.reset();
    if (this.original) {
      this.fillForm(this.original);
    }
  }

  /**
   * Puts an employee's values into the form. patchValue fills every field whose name matches
   * (extra fields like id are ignored). The server sends department: { id, name },
   * but the form field is departmentId, so we copy the id across ourselves.
   */
  private fillForm(employee: Employee): void {
    this.form.patchValue({ ...employee, departmentId: employee.department.id });
  }

  /** Reads :id from /employees/:id/edit, or null on /employees/new. */
  private readEditId(): number | null {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  }

  protected goToList(): void {
    this.router.navigate(['/employees']);
  }

  private focusFirstInvalidField(): void {
    // Wait one tick so Angular has applied the ng-invalid classes.
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>('form .ng-invalid:not(form):not([formGroupName])');
      el?.focus();
    });
  }
}
