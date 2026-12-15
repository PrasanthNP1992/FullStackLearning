import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, catchError, delay, of, throwError, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, User } from '../models/user.model';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

/**
 * Handles login/logout and keeps the current user in a signal.
 *
 * login() -> POST /api/auth/login  ✅ real Spring Boot call (returns a JWT + the user)
 * The token is saved in the browser; authInterceptor adds it to every later request.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _currentUser = signal<User | null>(this.restoreUser());

  /** Read-only view of the logged-in user. */
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this._currentUser() !== null);
  /** True if the user has the ADMIN role (may add/edit employees). */
  readonly isAdmin = computed(() => this._currentUser()?.roles.includes('ADMIN') ?? false);

  login(request: LoginRequest): Observable<LoginResponse> {
    if (environment.useMockApi) {
      return this.mockLogin(request);
    }

    const body = { username: request.username, password: request.password };
    return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, body).pipe(
      // Success: save the token + user (localStorage if "remember me", else sessionStorage).
      tap((res) => this.storeSession(res, request.rememberMe)),
      // Failure: turn the HTTP error into a simple message the login page can show.
      catchError((err: HttpErrorResponse) => {
        const message =
          err.status === 401
            ? 'Invalid username or password.'
            : err.status === 0
              ? 'Could not reach the server. Is the backend running on port 8080?'
              : 'Login failed. Please try again.';
        return throwError(() => new Error(message));
      }),
    );
  }

  /** Used only when environment.useMockApi is true (no backend). */
  private mockLogin(request: LoginRequest): Observable<LoginResponse> {
    const valid = request.username === 'admin' && request.password === 'Admin@123';

    if (!valid) {
      // Simulate a 401 from the server after a short network delay.
      return throwError(() => new Error('Invalid username or password.')).pipe(delay(600));
    }

    const response: LoginResponse = {
      token: 'mock-jwt-token',
      user: {
        id: 1,
        username: 'admin',
        fullName: 'Admin User',
        email: 'admin@company.com',
        roles: ['ADMIN'],
      },
    };

    return of(response).pipe(
      delay(600),
      tap((res) => this.storeSession(res, request.rememberMe)),
    );
  }

  logout(): void {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
    }
    this._currentUser.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  }

  /** "Remember me" keeps the session in localStorage; otherwise it ends when the tab closes. */
  private storeSession(res: LoginResponse, rememberMe: boolean): void {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, res.token);
    storage.setItem(USER_KEY, JSON.stringify(res.user));
    this._currentUser.set(res.user);
  }

  private restoreUser(): User | null {
    const raw = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
    try {
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
