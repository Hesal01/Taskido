import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Reset password component for password recovery
 * Allows users to request a password reset email
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent {
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);

  /** Reset password form with email field */
  resetForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  /** Loading state from auth service */
  readonly loading = this.authService.loading;

  /** Error message from auth service */
  readonly error = this.authService.error;

  /** Local error for form validation */
  readonly formError = signal<string | null>(null);

  /** Success state after email is sent */
  readonly emailSent = signal<boolean>(false);

  /**
   * Handle password reset form submission
   */
  async onSubmit(): Promise<void> {
    this.formError.set(null);
    this.authService.clearError();
    this.emailSent.set(false);

    if (this.resetForm.invalid) {
      this.formError.set('Veuillez entrer une adresse email valide.');
      return;
    }

    const { email } = this.resetForm.value;

    try {
      await this.authService.sendPasswordResetEmail(email);
      this.emailSent.set(true);
    } catch (error) {
      // Error is handled by AuthService and exposed via error signal
    }
  }

  /**
   * Check if a form field has an error
   */
  hasFieldError(fieldName: string): boolean {
    const field = this.resetForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for a specific field
   */
  getFieldError(fieldName: string): string | null {
    const field = this.resetForm.get(fieldName);
    if (!field || !field.errors) return null;

    if (field.errors['required']) {
      return 'L\'email est requis.';
    }
    if (field.errors['email']) {
      return 'Veuillez entrer une adresse email valide.';
    }
    return null;
  }
}
