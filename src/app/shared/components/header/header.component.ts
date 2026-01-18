import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';

/**
 * Header component with navigation and user menu
 * Shows different navigation for authenticated/unauthenticated users
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private router = inject(Router);

  /** Mobile menu open state */
  readonly mobileMenuOpen = signal<boolean>(false);

  /** User dropdown menu open state */
  readonly userMenuOpen = signal<boolean>(false);

  /** Auth state from auth service */
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly currentUser = this.authService.currentUser;
  readonly userDisplayName = this.authService.userDisplayName;

  /** User plan and fiche info from user service */
  readonly userPlan = this.userService.userPlan;
  readonly remainingFiches = this.userService.remainingFiches;
  readonly isPremium = this.userService.isPremium;

  /** User initials for avatar */
  readonly userInitials = computed(() => {
    const name = this.userDisplayName();
    if (!name) return '?';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  });

  /** Plan display text in French */
  readonly planDisplayText = computed(() => {
    switch (this.userPlan()) {
      case 'premium':
        return 'Premium';
      case 'education':
        return 'Enseignant';
      case 'school':
        return 'Établissement';
      default:
        return 'Gratuit';
    }
  });

  /** Navigation items for authenticated users */
  readonly authNavItems = [
    { path: '/dashboard', label: 'Tableau de bord' },
    { path: '/generator', label: 'Créer une fiche' },
    { path: '/fiches', label: 'Mes fiches' }
  ];

  /** Navigation items for unauthenticated users */
  readonly publicNavItems = [
    { path: '/', label: 'Accueil' },
    { path: '/pricing', label: 'Tarifs' }
  ];

  /**
   * Toggle mobile menu visibility
   */
  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(open => !open);
    // Close user menu when toggling mobile menu
    this.userMenuOpen.set(false);
  }

  /**
   * Toggle user dropdown menu visibility
   */
  toggleUserMenu(): void {
    this.userMenuOpen.update(open => !open);
  }

  /**
   * Close user menu (called on outside click)
   */
  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  /**
   * Close mobile menu
   */
  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  /**
   * Handle user logout
   */
  async logout(): Promise<void> {
    try {
      await this.authService.signOut();
      this.closeUserMenu();
      this.closeMobileMenu();
      await this.router.navigate(['/']);
    } catch (error) {
      // Error is handled by AuthService
    }
  }

  /**
   * Navigate and close menus
   */
  navigateAndClose(path: string): void {
    this.closeMobileMenu();
    this.closeUserMenu();
    this.router.navigate([path]);
  }
}
