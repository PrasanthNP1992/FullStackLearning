import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Runs for EVERY HTTP request Angular sends.
 *
 * 1. Going out:  adds  "Authorization: Bearer <token>"  so Spring Boot knows who we are.
 * 2. Coming back: if the server says 401 (token missing, expired or fake), log out and go to
 *    the login page — the user must log in again to get a fresh token.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.getToken();
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      // A 401 from the login call itself just means "wrong password" — the login page handles that.
      const isLoginCall = req.url.endsWith('/auth/login');
      if (err.status === 401 && !isLoginCall) {
        auth.logout();
        router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => err);
    }),
  );
};
