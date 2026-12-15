import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { EMPLOYMENT_TYPES, Employee } from '../../../core/models/employee.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { AuthService } from '../../../core/auth/auth.service';

/**
 * Shows one employee: /employees/:id
 *
 * The switchMap lesson in action:
 *   URL changes  ->  read the id  ->  switchMap to GET /api/employees/{id}
 * If the id changes before the old request finishes, switchMap cancels the old request.
 */
@Component({
  selector: 'app-employee-details',
  imports: [RouterLink, DatePipe, CurrencyPipe],
  template: `
    <div class="page-header">
      <h1>Employee details</h1>
      <div class="actions">
        @if (isAdmin() && employee(); as e) {
          <a class="btn btn-primary" [routerLink]="['/employees', e.id, 'edit']">✏️ Edit</a>
        }
        <a class="btn btn-secondary" routerLink="/employees">← Back to list</a>
      </div>
    </div>

    @if (loading()) {
      <div class="card">Loading employee...</div>
    } @else if (error()) {
      <div class="alert alert-danger" role="alert">⚠️ {{ error() }}</div>
    } @else if (employee(); as e) {
      <div class="card">
        <h2>{{ e.firstName }} {{ e.lastName }} <span class="badge">#{{ e.id }}</span></h2>
        <p class="muted">{{ e.designation }} · {{ e.department.name }}</p>

        <dl class="details">
          <dt>Email</dt><dd>{{ e.email }}</dd>
          <dt>Phone</dt><dd>{{ e.phone }}</dd>
          <dt>Date of birth</dt><dd>{{ e.dateOfBirth | date: 'mediumDate' }}</dd>
          <dt>Gender</dt><dd>{{ e.gender }}</dd>
          <dt>Employment type</dt><dd>{{ typeLabel(e.employmentType) }}</dd>
          <dt>Joined</dt><dd>{{ e.joiningDate | date: 'mediumDate' }}</dd>
          <dt>Salary</dt><dd>{{ e.salary | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
          <dt>Address</dt>
          <dd>{{ e.address.street }}, {{ e.address.city }}, {{ e.address.state }} {{ e.address.zipCode }}</dd>
          @if (e.notes) {
            <dt>Notes</dt><dd>{{ e.notes }}</dd>
          }
        </dl>

        <!-- Try it: these links change only the :id in the URL. switchMap cancels the old request. -->
        <div class="nav">
          @if (e.id > 1) {
            <a class="btn btn-secondary" [routerLink]="['/employees', e.id - 1]">← Previous</a>
          }
          <a class="btn btn-secondary" [routerLink]="['/employees', e.id + 1]">Next →</a>
        </div>
      </div>
    }
  `,
  styles: `
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .actions { display: flex; gap: 0.5rem; }
    h2 { margin: 0 0 0.25rem; }
    .muted { color: var(--color-text-muted); margin: 0 0 1.25rem; }
    .badge { background: var(--color-primary-soft); color: var(--color-primary); padding: 2px 8px; border-radius: 999px; font-size: 0.8rem; vertical-align: middle; }
    .details { display: grid; grid-template-columns: max-content 1fr; gap: 0.6rem 1.5rem; margin: 0; }
    dt { color: var(--color-text-muted); font-weight: 600; }
    dd { margin: 0; }
    .nav { display: flex; gap: 0.5rem; margin-top: 1.5rem; }
  `,
})
export class EmployeeDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);
  protected readonly isAdmin = inject(AuthService).isAdmin;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /**
   * paramMap = an Observable of the URL parameters. It emits again whenever :id changes.
   * toSignal() subscribes for us, turns the result into a signal, and unsubscribes when the page closes.
   */
  protected readonly employee = toSignal(
    this.route.paramMap.pipe(
      // 1. Take the id from the URL: "3" -> 3
      map((params) => Number(params.get('id'))),

      // 2. Switch to the HTTP call for this id.
      //    switchMap first CANCELS the previous call (if still running), then runs this function.
      switchMap((id) => {
        // A new id arrived: show "Loading..." and clear any old error.
        this.loading.set(true);
        this.error.set(null);

        return this.employeeService.getById(id).pipe(
          // Handle errors INSIDE switchMap, so one failed id doesn't stop the whole stream.
          catchError((err: HttpErrorResponse) => {
            this.error.set(err.status === 404 ? `No employee found with id ${id}.` : 'Could not load the employee.');
            return of(null);
          }),
          finalize(() => this.loading.set(false)),
        );
      }),
    ),
    { initialValue: null as Employee | null },
  );

  protected typeLabel(value: string): string {
    return EMPLOYMENT_TYPES.find((t) => t.value === value)?.label ?? value;
  }
}
