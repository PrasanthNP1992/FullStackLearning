import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subscription, catchError, delay, finalize, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateEmployeeRequest,
  Employee,
  EmployeeQuery,
  EmployeeSummary,
  PageResponse,
} from '../models/employee.model';
import { MOCK_DEPARTMENTS } from './department.service';

/** Sample data used only while `environment.useMockApi` is true. */
const MOCK_EMPLOYEES: Employee[] = [
  {
    id: 1,
    firstName: 'Priya',
    lastName: 'Sharma',
    email: 'priya.sharma@company.com',
    phone: '9876543210',
    dateOfBirth: '1992-04-12',
    gender: 'FEMALE',
    department: { id: 1, name: 'Engineering' },
    designation: 'Senior Software Engineer',
    employmentType: 'FULL_TIME',
    joiningDate: '2020-06-01',
    salary: 1800000,
    address: { street: '12 MG Road', city: 'Bengaluru', state: 'Karnataka', zipCode: '560001' },
    notes: '',
  },
  {
    id: 2,
    firstName: 'Rahul',
    lastName: 'Verma',
    email: 'rahul.verma@company.com',
    phone: '9123456780',
    dateOfBirth: '1988-11-30',
    gender: 'MALE',
    department: { id: 2, name: 'Finance' },
    designation: 'Finance Manager',
    employmentType: 'FULL_TIME',
    joiningDate: '2018-02-15',
    salary: 2200000,
    address: { street: '45 Park Street', city: 'Kolkata', state: 'West Bengal', zipCode: '700016' },
    notes: '',
  },
];

/**
 * Employee data access.
 *
 *   loadPage()    -> GET  /api/employees?page=0&size=20   (one page, not everyone)
 *   loadSummary() -> GET  /api/employees/summary          (the 3 home page numbers)
 *   getById()     -> GET  /api/employees/{id}
 *   create()      -> POST /api/employees
 *   update()      -> PUT  /api/employees/{id}
 *
 * There is no "list of all employees" in the browser any more: the list page asks for the page
 * it is showing each time it opens, so it always sees the latest data, including new and edited rows.
 */
@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/employees`;

  /** Mock mode only: plays the part of the database table. */
  private mockEmployees = [...MOCK_EMPLOYEES];

  private readonly _page = signal<PageResponse<Employee> | null>(null);
  private readonly _summary = signal<EmployeeSummary | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  /** Read-only views that pages can display. */
  readonly page = this._page.asReadonly();
  readonly summary = this._summary.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** The request for the page currently loading, so we can cancel it if another page is asked for. */
  private pageRequest?: Subscription;

  /**
   * Fetches ONE page: GET /api/employees?page=2&size=20&sort=salary&direction=desc&search=priya
   * and stores it in the `page` signal.
   * `pageIndex` counts from 0 (0 = the first page), exactly like the server.
   * `sort` is a column name from the server's allow-list (name, department, salary...), or null for "by id".
   * `search` is the text typed in the search box, or '' for everyone.
   */
  loadPage(query: EmployeeQuery): void {
    const { pageIndex, size, sort, direction, search } = query;

    if (environment.useMockApi) {
      this._page.set(this.mockPage(pageIndex, size, search));
      return;
    }

    // Someone clicked "Next" twice quickly? Cancel the older request, so a slow
    // answer for page 2 can never arrive late and overwrite page 3.
    this.pageRequest?.unsubscribe();

    this._loading.set(true);
    this._error.set(null);

    // HttpParams builds the "?page=2&size=20&sort=salary&direction=desc&search=priya" part of the URL for us.
    // It also ENCODES the text safely: a search for "a&b" is sent as search=a%26b, so the "&"
    // can't be mistaken for the start of another parameter.
    let params = new HttpParams().set('page', pageIndex).set('size', size);
    if (sort) {
      params = params.set('sort', sort).set('direction', direction);
    }
    if (search.trim()) {
      params = params.set('search', search);
    }

    this.pageRequest = this.http
      .get<PageResponse<Employee>>(this.baseUrl, { params })
      .pipe(
        // 1. Success: save the page into the signal.
        tap((page) => this._page.set(page)),
        // 2. Failure: show a message instead of crashing.
        //    status 0 = no answer at all (backend not running / unreachable).
        //    Anything else = the backend answered, but with an error (e.g. 500 = a bug on the server).
        catchError((err: HttpErrorResponse) => {
          this._error.set(
            err.status === 0
              ? 'Could not reach the server. Is the backend running on port 8080?'
              : `The server could not load employees (error ${err.status}). Check the backend console.`,
          );
          return of(null);
        }),
        // 3. Always (success, failure or cancelled): stop the loading indicator.
        finalize(() => this._loading.set(false)),
      )
      .subscribe(); // Nothing is sent until we subscribe.
  }

  /** Fetches the home page numbers: GET /api/employees/summary. */
  loadSummary(): void {
    if (environment.useMockApi) {
      this._summary.set({
        totalEmployees: this.mockEmployees.length,
        departments: new Set(this.mockEmployees.map((e) => e.department.id)).size,
        fullTime: this.mockEmployees.filter((e) => e.employmentType === 'FULL_TIME').length,
      });
      return;
    }

    this.http
      .get<EmployeeSummary>(`${this.baseUrl}/summary`)
      .pipe(catchError(() => of(null)))
      .subscribe((summary) => this._summary.set(summary));
  }

  /** Fetches one employee: GET /api/employees/{id}. Nothing is sent until someone subscribes. */
  getById(id: number): Observable<Employee> {
    if (environment.useMockApi) {
      const found = this.mockEmployees.find((e) => e.id === id);
      return found ? of(found).pipe(delay(300)) : throwError(() => new Error('Not found'));
    }
    return this.http.get<Employee>(`${this.baseUrl}/${id}`);
  }

  /** Sends the new employee to the server (POST /api/employees). The reply includes its new id. */
  create(request: CreateEmployeeRequest): Observable<Employee> {
    if (environment.useMockApi) {
      const nextId = Math.max(0, ...this.mockEmployees.map((e) => e.id)) + 1;
      const created = this.mockEmployee(nextId, request);
      this.mockEmployees = [...this.mockEmployees, created];
      return of(created).pipe(delay(700));
    }

    return this.http.post<Employee>(this.baseUrl, request);
  }

  /** Saves changes to an existing employee (PUT /api/employees/{id}). The reply is the updated employee. */
  update(id: number, request: CreateEmployeeRequest): Observable<Employee> {
    if (environment.useMockApi) {
      const updated = this.mockEmployee(id, request);
      this.mockEmployees = this.mockEmployees.map((e) => (e.id === id ? updated : e));
      return of(updated).pipe(delay(700));
    }

    return this.http.put<Employee>(`${this.baseUrl}/${id}`, request);
  }

  /** Mock mode only: does what the server does — keeps the matches, then cuts one page out of them. */
  private mockPage(pageIndex: number, size: number, search: string): PageResponse<Employee> {
    const term = search.trim().toLowerCase();
    const matches = this.mockEmployees.filter((e) =>
      [`${e.firstName} ${e.lastName}`, e.email, e.department.name, e.designation].some((v) =>
        v.toLowerCase().includes(term),
      ),
    );
    const start = pageIndex * size;
    return {
      content: matches.slice(start, start + size),
      page: pageIndex,
      size,
      totalElements: matches.length,
      totalPages: Math.ceil(matches.length / size),
    };
  }

  /** Mock mode only: does what the server does — turns departmentId into the full department object. */
  private mockEmployee(id: number, request: CreateEmployeeRequest): Employee {
    const { departmentId, ...rest } = request;
    const department = MOCK_DEPARTMENTS.find((d) => d.id === departmentId) ?? MOCK_DEPARTMENTS[0];
    return { ...rest, id, department };
  }
}
