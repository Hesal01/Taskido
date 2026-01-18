import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * Footer component with legal links and copyright
 * Displays navigation links to legal pages (terms, privacy, etc.)
 * Follows standalone component architecture
 */
@Component({
  selector: 'task-footer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  /** Current year for copyright */
  readonly currentYear = new Date().getFullYear();

  /** Legal links */
  readonly legalLinks = [
    { path: '/legal/terms', label: 'Conditions d\'utilisation' },
    { path: '/legal/privacy', label: 'Politique de confidentialité' },
    { path: '/legal/mentions', label: 'Mentions légales' }
  ];

  /** Navigation links */
  readonly navLinks = [
    { path: '/', label: 'Accueil' },
    { path: '/pricing', label: 'Tarifs' },
    { path: '/auth/login', label: 'Connexion' }
  ];

  /** Social links (for future use) */
  readonly socialLinks = [
    { name: 'Facebook', url: '#', icon: 'facebook' },
    { name: 'Twitter', url: '#', icon: 'twitter' }
  ];
}
