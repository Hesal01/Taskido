import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/guards/auth.guard';

export const routes: Routes = [
  // ==========================================
  // Public routes (no authentication required)
  // ==========================================
  {
    path: '',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'pricing',
    loadComponent: () => import('./features/pricing/pricing.component').then(m => m.PricingComponent)
  },

  // ==========================================
  // Auth routes (guest only - redirect if authenticated)
  // ==========================================
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
      },
      {
        path: 'reset-password',
        loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
      },
      {
        path: 'forgot-password',
        redirectTo: 'reset-password',
        pathMatch: 'full'
      }
    ]
  },
  // Convenience redirects for auth routes
  {
    path: 'login',
    redirectTo: 'auth/login',
    pathMatch: 'full'
  },
  {
    path: 'register',
    redirectTo: 'auth/register',
    pathMatch: 'full'
  },
  {
    path: 'reset-password',
    redirectTo: 'auth/reset-password',
    pathMatch: 'full'
  },
  {
    path: 'forgot-password',
    redirectTo: 'auth/reset-password',
    pathMatch: 'full'
  },

  // ==========================================
  // Protected routes (authentication required)
  // ==========================================
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'generator',
    canActivate: [authGuard],
    loadComponent: () => import('./features/generator/generator.component').then(m => m.GeneratorComponent)
  },
  {
    path: 'fiche/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/fiche/fiche-display/fiche-display.component').then(m => m.FicheDisplayComponent)
  },
  {
    path: 'fiche/:id/answers',
    canActivate: [authGuard],
    loadComponent: () => import('./features/fiche/fiche-answers/fiche-answers.component').then(m => m.FicheAnswersComponent)
  },
  {
    path: 'fiches',
    canActivate: [authGuard],
    loadComponent: () => import('./features/fiche/fiche-history/fiche-history.component').then(m => m.FicheHistoryComponent)
  },
  {
    path: 'history',
    redirectTo: 'fiches',
    pathMatch: 'full'
  },

  // ==========================================
  // Stripe callback routes (authenticated)
  // ==========================================
  {
    path: 'pricing/success',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pricing/success/success.component').then(m => m.SuccessComponent)
  },
  {
    path: 'pricing/cancel',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pricing/cancel/cancel.component').then(m => m.CancelComponent)
  },

  // ==========================================
  // Legal pages (public)
  // ==========================================
  {
    path: 'cgu',
    loadComponent: () => import('./features/legal/cgu/cgu.component').then(m => m.CguComponent)
  },
  {
    path: 'privacy',
    loadComponent: () => import('./features/legal/privacy/privacy.component').then(m => m.PrivacyComponent)
  },
  {
    path: 'mentions-legales',
    loadComponent: () => import('./features/legal/mentions/mentions.component').then(m => m.MentionsComponent)
  },

  // ==========================================
  // Wildcard route (404 - redirect to home)
  // ==========================================
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full'
  }
];
