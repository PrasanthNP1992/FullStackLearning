import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { EmployeeService } from '../../core/services/employee.service';

/** Landing page after login. */
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <h1>Welcome back, {{ firstName() }} 👋</h1>
    <p class="muted">Here's an overview of your organization today.</p>

    <div class="stats">
      <div class="card stat">
        <span class="stat-label">Total Employees</span>
        <span class="stat-value">{{ employeeCount() }}</span>
      </div>
      <div class="card stat">
        <span class="stat-label">Departments</span>
        <span class="stat-value">{{ departmentCount() }}</span>
      </div>
      <div class="card stat">
        <span class="stat-label">Full-time</span>
        <span class="stat-value">{{ fullTimeCount() }}</span>
      </div>
    </div>

    <div class="card quick-actions">
      <h2>Quick actions</h2>
      <div class="actions">
        @if (isAdmin()) {
          <a class="btn btn-primary" routerLink="/employees/new">➕ Add new employee</a>
        }
        <a class="btn btn-secondary" routerLink="/employees">👥 View all employees</a>
      </div>
    </div>
  `,
  styles: `
    .muted { color: var(--color-text-muted); margin-bottom: 1.5rem; }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .stat { display: flex; flex-direction: column; gap: 0.25rem; }
    .stat-label { color: var(--color-text-muted); font-size: 0.85rem; font-weight: 600; }
    .stat-value { font-size: 2rem; font-weight: 700; }
    .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-top: 0.75rem; }
  `,
})
export class HomeComponent {
  private readonly auth = inject(AuthService);
  protected readonly isAdmin = this.auth.isAdmin;
  private readonly employeeService = inject(EmployeeService);
  private readonly summary = this.employeeService.summary;

  constructor() {
    // GET /api/employees/summary: the DATABASE counts, and sends back just 3 numbers
    // (instead of us downloading every employee only to count them here).
    this.employeeService.loadSummary();
  }

  protected readonly firstName = computed(() => this.auth.currentUser()?.fullName.split(' ')[0] ?? '');
  // "–" until the numbers arrive.
  protected readonly employeeCount = computed(() => this.summary()?.totalEmployees ?? '–');
  protected readonly departmentCount = computed(() => this.summary()?.departments ?? '–');
  protected readonly fullTimeCount = computed(() => this.summary()?.fullTime ?? '–');
}
