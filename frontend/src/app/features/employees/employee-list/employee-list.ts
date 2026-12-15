import { Component, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { EMPLOYMENT_TYPES, SortColumn, SortDirection } from '../../../core/models/employee.model';
import { EmployeeService } from '../../../core/services/employee.service';
import { AuthService } from '../../../core/auth/auth.service';

/** The "rows per page" choices. */
const PAGE_SIZES = [10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;
/** How long to wait after the last key press before searching (milliseconds). */
const SEARCH_DELAY_MS = 300;

/** The table's sortable columns: `key` goes in the URL (?sort=salary), `label` is the heading. */
const COLUMNS: { key: SortColumn; label: string; numeric?: boolean }[] = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'department', label: 'Department' },
  { key: 'designation', label: 'Designation' },
  { key: 'type', label: 'Type' },
  { key: 'joined', label: 'Joined' },
  { key: 'salary', label: 'Salary', numeric: true },
];

/**
 * The employee list, ONE PAGE at a time.
 *
 * The page, the order AND the search live in the address bar:
 *   /employees?search=priya&page=3&size=20&sort=salary&dir=desc
 *   - Back from an employee's details returns to the same search, page and order.
 *   - You can bookmark or share a page.
 * In the URL, pages count from 1 (for people). The server counts from 0, so we subtract 1 when asking it.
 */
@Component({
  selector: 'app-employee-list',
  imports: [RouterLink, DatePipe, CurrencyPipe, DecimalPipe],
  template: `
    <div class="page-header">
      <h1>Employees</h1>
      @if (isAdmin()) {
        <a class="btn btn-primary" routerLink="/employees/new">➕ Add employee</a>
      }
    </div>

    <div class="card">
      <!-- The box shows what's in the URL (?search=...), so Back and refresh keep the text.
           Each key press goes to searchInput$, which waits for a pause before searching. -->
      <input class="form-control search" type="search" placeholder="Search by name, email, department or designation..."
             aria-label="Search employees" maxlength="100"
             [value]="searchText()" (input)="searchInput$.next($any($event.target).value)" />

      @if (error()) {
        <p class="error">⚠️ {{ error() }}</p>
      }

      <div class="table-wrapper" [class.loading]="loading()">
        <table>
          <thead>
            <tr>
              @for (col of columns; track col.key) {
                <!-- aria-sort tells screen readers which column is sorted, and which way. -->
                <th [class.num]="col.numeric" [attr.aria-sort]="ariaSort(col.key)">
                  <button type="button" class="sort-btn" [class.active]="sortColumn() === col.key"
                          (click)="sortBy(col.key)" [title]="'Sort by ' + col.label">
                    {{ col.label }} <span class="arrow">{{ arrow(col.key) }}</span>
                  </button>
                </th>
              }
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (e of employees(); track e.id) {
              <tr>
                <td><a [routerLink]="['/employees', e.id]">{{ e.firstName }} {{ e.lastName }}</a></td>
                <td>{{ e.email }}</td>
                <td>{{ e.department.name }}</td>
                <td>{{ e.designation }}</td>
                <td><span class="badge">{{ typeLabel(e.employmentType) }}</span></td>
                <td>{{ e.joiningDate | date: 'mediumDate' }}</td>
                <td class="num">{{ e.salary | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                <td>
                  @if (isAdmin()) {
                    <a [routerLink]="['/employees', e.id, 'edit']">✏️ Edit</a>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8" class="empty">
                  @if (loading()) {
                    Loading employees...
                  } @else if (searchText()) {
                    No employees match "{{ searchText() }}".
                  } @else {
                    No employees found.
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (total() > 0) {
        <div class="pager">
          <span class="muted">
            Showing {{ firstRow() | number }}–{{ lastRow() | number }} of {{ total() | number }}
          </span>

          <div class="pager-buttons">
            <button class="btn btn-secondary" (click)="goTo(1)" [disabled]="pageNumber() <= 1">« First</button>
            <button class="btn btn-secondary" (click)="goTo(pageNumber() - 1)" [disabled]="pageNumber() <= 1">‹ Previous</button>
            <span class="page-of">Page {{ pageNumber() }} of {{ totalPages() | number }}</span>
            <button class="btn btn-secondary" (click)="goTo(pageNumber() + 1)" [disabled]="pageNumber() >= totalPages()">Next ›</button>
            <button class="btn btn-secondary" (click)="goTo(totalPages())" [disabled]="pageNumber() >= totalPages()">Last »</button>
          </div>

          <label class="muted">
            Rows per page
            <select class="form-control size-select" [value]="pageSize()" (change)="changeSize($any($event.target).value)">
              @for (s of pageSizes; track s) {
                <option [value]="s">{{ s }}</option>
              }
            </select>
          </label>
        </div>
      }
    </div>
  `,
  styles: `
    .search { max-width: 420px; margin-bottom: 1rem; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .table-wrapper { overflow-x: auto; transition: opacity 0.15s; }
    .table-wrapper.loading { opacity: 0.5; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.7rem 0.75rem; border-bottom: 1px solid var(--color-border); white-space: nowrap; }
    th { color: var(--color-text-muted); font-weight: 600; font-size: 0.8rem; text-transform: uppercase; }
    .sort-btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 0.3rem; }
    .sort-btn:hover, .sort-btn.active { color: var(--color-text, inherit); }
    .sort-btn:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; border-radius: 3px; }
    .arrow { font-size: 0.7rem; opacity: 0.35; }
    .sort-btn.active .arrow { opacity: 1; color: var(--color-primary); }
    tbody tr:hover { background: var(--color-bg); }
    .num { text-align: right; }
    .badge { background: var(--color-primary-soft); color: var(--color-primary); padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .empty { text-align: center; color: var(--color-text-muted); padding: 2rem; }
    .error { color: #b42318; background: #fef3f2; padding: 0.6rem 0.8rem; border-radius: 6px; margin-bottom: 1rem; }
    .muted { color: var(--color-text-muted); font-size: 0.85rem; }
    .pager { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
    .pager-buttons { display: flex; align-items: center; gap: 0.4rem; }
    .pager-buttons button:disabled { opacity: 0.45; cursor: not-allowed; }
    .page-of { padding: 0 0.5rem; font-weight: 600; font-size: 0.9rem; }
    .size-select { display: inline-block; width: auto; margin-left: 0.4rem; padding: 0.25rem 0.5rem; }
  `,
})
export class EmployeeListComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  protected readonly isAdmin = inject(AuthService).isAdmin;
  protected readonly loading = this.employeeService.loading;
  protected readonly error = this.employeeService.error;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly columns = COLUMNS;

  /**
   * The ?page=3&size=20 values from the address bar. withComponentInputBinding() (in app.config.ts)
   * copies URL query params into inputs with the same name, so these update whenever the URL changes.
   * They arrive as text (or undefined when missing), so we turn them into safe numbers below.
   */
  readonly page = input<string>();
  readonly size = input<string>();
  readonly sort = input<string>();
  readonly dir = input<string>();
  readonly search = input<string>();

  /** The search text from the URL ('' when there is none). */
  protected readonly searchText = computed(() => this.search() ?? '');

  /**
   * Every key press in the search box is pushed into this "stream" with .next(text).
   * Below, in the constructor, we listen to it, but only act once typing PAUSES.
   */
  protected readonly searchInput$ = new Subject<string>();

  /** Page number as people count it: 1, 2, 3... (anything odd, like ?page=abc or ?page=-4, becomes 1). */
  protected readonly pageNumber = computed(() => Math.max(1, Math.floor(Number(this.page())) || 1));
  protected readonly pageSize = computed(() => {
    const size = Number(this.size());
    return PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE;
  });

  /** The sorted column, or null (= the server's default order, by id). Unknown names like ?sort=xyz become null. */
  protected readonly sortColumn = computed(() => COLUMNS.find((c) => c.key === this.sort())?.key ?? null);
  /** Anything other than ?dir=desc means ascending (A→Z, smallest first). */
  protected readonly sortDirection = computed<SortDirection>(() => (this.dir() === 'desc' ? 'desc' : 'asc'));

  // What the server sent back for this page.
  private readonly currentPage = this.employeeService.page;
  protected readonly employees = computed(() => this.currentPage()?.content ?? []);
  protected readonly total = computed(() => this.currentPage()?.totalElements ?? 0);
  protected readonly totalPages = computed(() => this.currentPage()?.totalPages ?? 1);

  /** "Showing 21–40 of 1,000": the row numbers on this page. */
  protected readonly firstRow = computed(() => (this.pageNumber() - 1) * this.pageSize() + 1);
  protected readonly lastRow = computed(() => this.firstRow() + this.employees().length - 1);

  constructor() {
    // effect() re-runs whenever a signal it reads changes. It reads the page, size, sort and direction,
    // so every time one of them changes in the URL, we ask the server for that page in that order.
    effect(() => {
      this.employeeService.loadPage({
        pageIndex: this.pageNumber() - 1, // server counts from 0
        size: this.pageSize(),
        sort: this.sortColumn(),
        direction: this.sortDirection(),
        search: this.searchText(),
      });
    });

    // DEBOUNCE: typing "priya" is 5 key presses. Without this we'd ask the server 5 times
    // (p, pr, pri, priy, priya). debounceTime waits until NO key was pressed for 300 ms, then
    // passes on only the latest text, so the server is asked once.
    //   distinctUntilChanged = skip it if the text is the same as last time (e.g. typed a letter, then deleted it)
    //   takeUntilDestroyed   = stop listening when you leave this page
    this.searchInput$
      .pipe(debounceTime(SEARCH_DELAY_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        // Put the text in the URL (the effect above then loads the results), and go back to page 1:
        // the new results may have fewer pages than the page you were on.
        // search: null removes ?search= from the URL when the box is emptied.
        // replaceUrl: typing shouldn't add a Back-button step for every pause.
        this.router.navigate([], {
          queryParams: { search: text || null, page: 1 },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      });

    // Asked for a page past the end (an old bookmark, or ?page=999 typed by hand)?
    // The server answers with 0 rows, so jump to the last page that really exists.
    effect(() => {
      const loaded = this.currentPage();
      if (loaded && loaded.totalPages > 0 && this.pageNumber() > loaded.totalPages) {
        this.goTo(loaded.totalPages, true);
      }
    });
  }

  /**
   * Moves to another page by changing the URL; the first effect above then loads it.
   * replaceUrl = swap the current history entry instead of adding one, so Back skips the broken page.
   */
  protected goTo(pageNumber: number, replaceUrl = false): void {
    this.router.navigate([], { queryParams: { page: pageNumber }, queryParamsHandling: 'merge', replaceUrl });
  }

  /** New page size: start again from page 1 (page 30 of 20-per-page may not exist with 100-per-page). */
  protected changeSize(size: string): void {
    this.router.navigate([], { queryParams: { page: 1, size }, queryParamsHandling: 'merge' });
  }

  /**
   * A column heading was clicked.
   *   Same column again -> flip the direction (A→Z becomes Z→A).
   *   A different column -> sort by it, A→Z.
   * Always back to page 1: after re-ordering, "page 7" would show a random-looking slice of the new order.
   */
  protected sortBy(column: SortColumn): void {
    const direction: SortDirection =
      this.sortColumn() === column && this.sortDirection() === 'asc' ? 'desc' : 'asc';
    this.router.navigate([], {
      queryParams: { page: 1, sort: column, dir: direction },
      queryParamsHandling: 'merge',
    });
  }

  /** ▲ / ▼ on the sorted column, a faint ↕ on the others (hinting "you can click me"). */
  protected arrow(column: SortColumn): string {
    if (this.sortColumn() !== column) return '↕';
    return this.sortDirection() === 'asc' ? '▲' : '▼';
  }

  protected ariaSort(column: SortColumn): 'ascending' | 'descending' | 'none' {
    if (this.sortColumn() !== column) return 'none';
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  protected typeLabel(value: string): string {
    return EMPLOYMENT_TYPES.find((t) => t.value === value)?.label ?? value;
  }
}
