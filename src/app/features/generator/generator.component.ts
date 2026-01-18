import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '@core/services/user.service';
import { ApiService } from '@core/services/api.service';
import {
  SchoolLevel,
  SCHOOL_LEVEL_LABELS,
  Child
} from '@core/models/child.model';
import {
  Subject,
  ExerciseType,
  SUBJECT_LABELS,
  EXERCISE_TYPE_LABELS,
  getExerciseTypesForSubject,
  GenerateFicheRequest
} from '@core/models/fiche.model';
import {
  Theme,
  DEFAULT_THEMES
} from '@core/models/theme.model';
import { ThemeSelectorComponent } from './theme-selector/theme-selector.component';

/**
 * Generator component for creating personalized exercise worksheets
 * Allows users to configure level, subject, exercise type, theme, and child name
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-generator',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ThemeSelectorComponent],
  templateUrl: './generator.component.html',
  styleUrls: ['./generator.component.scss']
})
export class GeneratorComponent {
  private userService = inject(UserService);
  private apiService = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  /** Available school levels for selection */
  readonly schoolLevels: SchoolLevel[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
  readonly schoolLevelLabels = SCHOOL_LEVEL_LABELS;

  /** Available subjects for selection */
  readonly subjects: Subject[] = ['maths', 'francais'];
  readonly subjectLabels = SUBJECT_LABELS;
  readonly exerciseTypeLabels = EXERCISE_TYPE_LABELS;

  /** Available themes from default themes */
  readonly themes = DEFAULT_THEMES.filter(t => t.isActive);

  /** User's children for child selection */
  readonly children = this.userService.children;

  /** User's plan status for theme access */
  readonly isPremium = this.userService.isPremium;

  /** Fiche generation limits */
  readonly canGenerateFiche = this.userService.canGenerateFiche;
  readonly remainingFiches = this.userService.remainingFiches;

  /** Warning threshold - show warning when remaining fiches <= this value */
  private readonly LIMIT_WARNING_THRESHOLD = 2;

  /** Monthly limit for free users */
  readonly FREE_MONTHLY_LIMIT = 5;

  /** Check if free user is approaching their fiche limit (for warning display) */
  readonly isApproachingLimit = computed(() => {
    // Only show warning for free users
    if (this.isPremium()) return false;

    const remaining = this.remainingFiches();
    // Show warning when approaching limit but still have fiches left
    return remaining > 0 && remaining <= this.LIMIT_WARNING_THRESHOLD;
  });

  /** Check if free user has reached their fiche limit */
  readonly hasReachedLimit = computed(() => {
    if (this.isPremium()) return false;
    return !this.canGenerateFiche();
  });

  /** Loading state from API service */
  readonly loading = this.apiService.loading;

  /** Error message from API service */
  readonly error = this.apiService.error;

  /** Local form error for validation */
  readonly formError = signal<string | null>(null);

  /** Selected subject for dynamic exercise type options */
  readonly selectedSubject = signal<Subject | null>(null);

  /** Available exercise types based on selected subject */
  readonly availableExerciseTypes = computed<ExerciseType[]>(() => {
    const subject = this.selectedSubject();
    if (!subject) return [];
    return getExerciseTypesForSubject(subject);
  });

  /** Generator form with all configuration fields */
  generatorForm: FormGroup = this.fb.group({
    childName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    level: ['', Validators.required],
    subject: ['', Validators.required],
    exerciseType: ['', Validators.required],
    theme: ['', Validators.required]
  });

  constructor() {
    // Watch for subject changes to update exercise type options
    this.generatorForm.get('subject')?.valueChanges.subscribe((subject: Subject) => {
      this.selectedSubject.set(subject);
      // Reset exercise type when subject changes
      this.generatorForm.patchValue({ exerciseType: '' });
    });
  }

  /**
   * Pre-fill form with child data when selecting from existing children
   */
  selectChild(child: Child): void {
    this.generatorForm.patchValue({
      childName: child.name,
      level: child.level
    });

    // If child has preferred themes, select the first one if available
    if (child.themes && child.themes.length > 0) {
      const preferredTheme = this.themes.find(t =>
        child.themes.includes(t.name) && this.canSelectTheme(t)
      );
      if (preferredTheme) {
        this.generatorForm.patchValue({ theme: preferredTheme.name });
      }
    }
  }

  /**
   * Check if a theme can be selected based on user's plan
   */
  canSelectTheme(theme: Omit<Theme, 'id'>): boolean {
    if (theme.availability === 'free') return true;
    return this.isPremium();
  }

  /**
   * Handle form submission to generate exercises
   */
  async onSubmit(): Promise<void> {
    this.formError.set(null);
    this.apiService.clearError();

    if (!this.canGenerateFiche()) {
      this.formError.set('Vous avez atteint votre limite mensuelle. Passez Premium pour un accès illimité.');
      return;
    }

    if (this.generatorForm.invalid) {
      this.formError.set('Veuillez remplir tous les champs correctement.');
      this.markFormAsTouched();
      return;
    }

    const formValue = this.generatorForm.value;
    const request: GenerateFicheRequest = {
      childName: formValue.childName.trim(),
      level: formValue.level,
      subject: formValue.subject,
      exerciseType: formValue.exerciseType,
      theme: formValue.theme
    };

    try {
      const response = await this.apiService.generateExercises(request);
      // Navigate to the generated fiche
      await this.router.navigate(['/fiche', response.ficheId]);
    } catch (error) {
      // Error is handled by ApiService and exposed via error signal
    }
  }

  /**
   * Mark all form fields as touched to show validation errors
   */
  private markFormAsTouched(): void {
    Object.keys(this.generatorForm.controls).forEach(key => {
      const control = this.generatorForm.get(key);
      control?.markAsTouched();
    });
  }

  /**
   * Check if a form field has an error
   */
  hasFieldError(fieldName: string): boolean {
    const field = this.generatorForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for a specific field
   */
  getFieldError(fieldName: string): string | null {
    const field = this.generatorForm.get(fieldName);
    if (!field || !field.errors) return null;

    if (field.errors['required']) {
      switch (fieldName) {
        case 'childName':
          return 'Le prénom de l\'enfant est requis.';
        case 'level':
          return 'Le niveau scolaire est requis.';
        case 'subject':
          return 'La matière est requise.';
        case 'exerciseType':
          return 'Le type d\'exercice est requis.';
        case 'theme':
          return 'Le thème est requis.';
        default:
          return 'Ce champ est requis.';
      }
    }

    if (field.errors['minlength']) {
      return 'Le prénom doit contenir au moins 2 caractères.';
    }

    if (field.errors['maxlength']) {
      return 'Le prénom ne peut pas dépasser 50 caractères.';
    }

    return null;
  }

  /**
   * Get currently selected theme name from form
   */
  get selectedTheme(): string | null {
    return this.generatorForm.get('theme')?.value || null;
  }

  /**
   * Handle theme selection from ThemeSelectorComponent
   */
  onThemeSelected(themeName: string): void {
    this.generatorForm.patchValue({ theme: themeName });
    // Mark theme as touched to clear validation error
    this.generatorForm.get('theme')?.markAsTouched();
  }
}
