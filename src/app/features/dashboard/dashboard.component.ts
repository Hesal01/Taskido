import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { ChildProfileComponent } from './child-profile/child-profile.component';
import { RecentFichesComponent } from './recent-fiches/recent-fiches.component';

/**
 * Dashboard component with welcome message and quick actions
 * Shows user's fiche count and quick link to generator
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ChildProfileComponent, RecentFichesComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);

  /** User display name from auth service */
  readonly userDisplayName = this.authService.userDisplayName;

  /** User plan and fiche info from user service */
  readonly userPlan = this.userService.userPlan;
  readonly isPremium = this.userService.isPremium;
  readonly remainingFiches = this.userService.remainingFiches;
  readonly ficheCount = this.userService.ficheCount;
  readonly canGenerateFiche = this.userService.canGenerateFiche;
  readonly children = this.userService.children;

  /** Loading state from user service */
  readonly loading = this.userService.loading;

  /** Welcome message based on time of day */
  readonly welcomeMessage = computed(() => {
    const name = this.userDisplayName() || 'utilisateur';
    const hour = new Date().getHours();

    if (hour < 12) {
      return `Bonjour, ${name} !`;
    } else if (hour < 18) {
      return `Bon apr\u00e8s-midi, ${name} !`;
    } else {
      return `Bonsoir, ${name} !`;
    }
  });

  /** Plan display text in French */
  readonly planDisplayText = computed(() => {
    switch (this.userPlan()) {
      case 'premium':
        return 'Premium';
      case 'education':
        return 'Enseignant';
      case 'school':
        return '\u00c9tablissement';
      default:
        return 'Gratuit';
    }
  });

  /** Quick action cards configuration */
  readonly quickActions = [
    {
      icon: 'create',
      title: 'Cr\u00e9er une fiche',
      description: 'G\u00e9n\u00e9rez des exercices personnalis\u00e9s pour votre enfant',
      link: '/generator',
      primary: true
    },
    {
      icon: 'history',
      title: 'Mes fiches',
      description: 'Consultez et t\u00e9l\u00e9chargez vos fiches pr\u00e9c\u00e9dentes',
      link: '/fiches',
      primary: false
    },
    {
      icon: 'child',
      title: 'Profils enfants',
      description: 'G\u00e9rez les profils de vos enfants',
      link: '/dashboard',
      primary: false,
      scrollTo: 'children-section'
    }
  ];

  /** Statistics for dashboard display */
  readonly stats = computed(() => [
    {
      label: 'Fiches ce mois',
      value: this.ficheCount(),
      icon: 'document'
    },
    {
      label: 'Fiches restantes',
      value: this.isPremium() ? '\u221e' : this.remainingFiches(),
      icon: 'remaining',
      highlight: !this.isPremium() && this.remainingFiches() <= 2
    },
    {
      label: 'Enfants',
      value: this.children().length,
      icon: 'children'
    }
  ]);
}
