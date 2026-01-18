import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

/**
 * Login component with email/password and Google OAuth
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  /** Login form with email and password fields */
  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  /** Loading state from auth service */
  readonly loading = this.authService.loading;

  /** Error message from auth service */
  readonly error = this.authService.error;

  /** Local error for form validation */
  readonly formError = signal<string | null>(null);

  /**
   * Handle email/password login form submission
   */
  async onSubmit(): Promise<void> {
    this.formError.set(null);
    this.authService.clearError();

    if (this.loginForm.invalid) {
      this.formError.set('Veuillez remplir tous les champs correctement.');
      return;
    }

    const { email, password } = this.loginForm.value;

    try {
      await this.authService.signInWithEmailAndPassword(email, password);
      // Navigate to dashboard on successful login
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      // Error is handled by AuthService and exposed via error signal
    }
  }

  /**
   * Handle Google OAuth sign-in
   */
  async signInWithGoogle(): Promise<void> {
    this.formError.set(null);
    this.authService.clearError();

    try {
      const credential = await this.authService.signInWithGoogle();

      // Create the Firestore user document for new Google users
      // This is idempotent - if document exists, it won't be overwritten
      if (credential.user) {
        try {
          await this.userService.createUserDocument(credential.user.uid, {
            email: credential.user.email || '',
            displayName: credential.user.displayName || ''
          });
        } catch {
          // Document might already exist for returning users - that's okay
        }
      }

      // Navigate to dashboard on successful login
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      // Error is handled by AuthService and exposed via error signal
    }
  }

  /**
   * Check if a form field has an error
   */
  hasFieldError(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for a specific field
   */
  getFieldError(fieldName: string): string | null {
    const field = this.loginForm.get(fieldName);
    if (!field || !field.errors) return null;

    if (field.errors['required']) {
      return fieldName === 'email' ? 'L\'email est requis.' : 'Le mot de passe est requis.';
    }
    if (field.errors['email']) {
      return 'Veuillez entrer une adresse email valide.';
    }
    if (field.errors['minlength']) {
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    }
    return null;
  }
}
