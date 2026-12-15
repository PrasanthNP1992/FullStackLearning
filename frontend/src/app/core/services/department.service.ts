import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Department } from '../models/employee.model';

/** Sample data used only while `environment.useMockApi` is true. */
export const MOCK_DEPARTMENTS: Department[] = [
  { id: 1, name: 'Engineering' },
  { id: 2, name: 'Finance' },
  { id: 3, name: 'Human Resources' },
  { id: 4, name: 'Marketing' },
  { id: 5, name: 'Operations' },
  { id: 6, name: 'Sales' },
];

/**
 * Department data access: GET /api/departments.
 *
 * The list used to be hard-coded in Angular. Now it comes from the "departments" table,
 * so a department added in the database shows up in the dropdown without changing this app.
 */
@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/departments`;

  getAll(): Observable<Department[]> {
    if (environment.useMockApi) return of(MOCK_DEPARTMENTS);
    return this.http.get<Department[]>(this.baseUrl);
  }
}
