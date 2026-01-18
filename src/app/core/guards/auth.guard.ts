import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, filter, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Auth guard for protected routes
 * Redirects unauthenticated users to the login page with return URL
 * Waits for auth state to be determined before making decision
 */
export const authGuard: CanActivateFn = (route, state): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.authState$.pipe(
    // Wait until loading is complete (first emission after initial auth check)
    filter(() => !authService.loading()),
    take(1),
    map((user) => {
      if (user) {
        // User is authenticated, allow access
        return true;
      }

      // User is not authenticated, redirect to login with return URL
      const returnUrl = state.url;
      return router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl }
      });
    })
  );
};

/**
 * Guest guard for auth routes (login, register)
 * Redirects authenticated users to the dashboard
 */
export const guestGuard: CanActivateFn = (): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.authState$.pipe(
    // Wait until loading is complete
    filter(() => !authService.loading()),
    take(1),
    map((user) => {
      if (!user) {
        // User is not authenticated, allow access to auth pages
        return true;
      }

      // User is already authenticated, redirect to dashboard
      return router.createUrlTree(['/dashboard']);
    })
  );
};
