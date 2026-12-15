import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';

/**
 * Routes are lazy-loaded (loadComponent) so each page is its own bundle chunk.
 *
 *   /login              -> public login page
 *   /home               -> dashboard            (protected)
 *   /employees          -> employee list        (protected)
 *   /employees/new      -> employee form        (protected)
 *   /employees/:id      -> employee details     (protected)
 *   /employees/:id/edit -> employee form, edit  (protected)
 */
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in | Enterprise Portal',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/layout/layout').then((m) => m.LayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        title: 'Home | Enterprise Portal',
        loadComponent: () => import('./features/home/home').then((m) => m.HomeComponent),
      },
      {
        path: 'employees',
        title: 'Employees | Enterprise Portal',
        loadComponent: () =>
          import('./features/employees/employee-list/employee-list').then((m) => m.EmployeeListComponent),
      },
      {
        path: 'employees/new',
        title: 'New Employee | Enterprise Portal',
        loadComponent: () =>
          import('./features/employees/employee-form/employee-form').then((m) => m.EmployeeFormComponent),
      },
      {
        // Same form component as "new" — it sees the :id and switches to Edit mode (PUT).
        path: 'employees/:id/edit',
        title: 'Edit Employee | Enterprise Portal',
        loadComponent: () =>
          import('./features/employees/employee-form/employee-form').then((m) => m.EmployeeFormComponent),
      },
      {
        // Must stay AFTER 'employees/new', otherwise "new" would be treated as an id.
        path: 'employees/:id',
        title: 'Employee Details | Enterprise Portal',
        loadComponent: () =>
          import('./features/employees/employee-details/employee-details').then((m) => m.EmployeeDetailsComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
