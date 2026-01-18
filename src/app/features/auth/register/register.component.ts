import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

/**
 * Registration component with email/password and Google OAuth
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  /** Registration form with name, email, password and confirmPassword fields */
  registerForm: FormGroup = this.fb.group({
    displayName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordMatchValidator });

  /** Loading state from auth service */
  readonly loading = this.authService.loading;

  /** Error message from auth service */
  readonly error = this.authService.error;

  /** Local error for form validation */
  readonly formError = signal<string | null>(null);

  /**
   * Custom validator to check if password and confirmPassword match
   */
  private passwordMatchValidator(form: FormGroup): { [key: string]: boolean } | null {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  /**
   * Handle email/password registration form submission
   */
  async onSubmit(): Promise<void> {
    this.formError.set(null);
    this.authService.clearError();

    if (this.registerForm.invalid) {
      if (this.registerForm.errors?.['passwordMismatch']) {
        this.formError.set('Les mots de passe ne correspondent pas.');
      } else {
        this.formError.set('Veuillez remplir tous les champs correctement.');
      }
      return;
    }

    const { displayName, email, password } = this.registerForm.value;

    try {
      const credential = await this.authService.createUserWithEmailAndPassword(email, password, displayName);

      // Create the Firestore user document after successful Auth registration
      if (credential.user) {
        await this.userService.createUserDocument(credential.user.uid, {
          email: credential.user.email || email,
          displayName: displayName || credential.user.displayName || ''
        });
      }

      // Navigate to dashboard on successful registration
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
    const field = this.registerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for a specific field
   */
  getFieldError(fieldName: string): string | null {
    const field = this.registerForm.get(fieldName);
    if (!field || !field.errors) return null;

    if (field.errors['required']) {
      switch (fieldName) {
        case 'displayName':
          return 'Le nom est requis.';
        case 'email':
          return 'L\'email est requis.';
        case 'password':
          return 'Le mot de passe est requis.';
        case 'confirmPassword':
          return 'La confirmation du mot de passe est requise.';
        default:
          return 'Ce champ est requis.';
      }
    }
    if (field.errors['email']) {
      return 'Veuillez entrer une adresse email valide.';
    }
    if (field.errors['minlength']) {
      if (fieldName === 'displayName') {
        return 'Le nom doit contenir au moins 2 caractères.';
      }
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    }
    return null;
  }

  /**
   * Check if passwords match error should be shown
   */
  hasPasswordMismatch(): boolean {
    const confirmPassword = this.registerForm.get('confirmPassword');
    return !!(
      this.registerForm.errors?.['passwordMismatch'] &&
      confirmPassword &&
      (confirmPassword.dirty || confirmPassword.touched)
    );
  }
}
