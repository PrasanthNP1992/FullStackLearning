import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** App shell shown after login: top bar + side navigation + routed page content. */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class LayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.currentUser;
  protected readonly initials = computed(() =>
    (this.user()?.fullName ?? '?')
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );

  /** "Add Employee" is shown only to ADMIN users (the backend also blocks it for others: 403). */
  protected readonly navItems = computed(() => [
    { label: 'Home', path: '/home', icon: '🏠' },
    { label: 'Employees', path: '/employees', icon: '👥' },
    ...(this.auth.isAdmin() ? [{ label: 'Add Employee', path: '/employees/new', icon: '➕' }] : []),
  ]);

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
