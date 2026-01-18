import { Component, inject, signal, computed, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '@core/services/user.service';
import {
  Child,
  SchoolLevel,
  SCHOOL_LEVEL_LABELS,
  CreateChildData,
  UpdateChildData
} from '@core/models';
import { DEFAULT_THEMES } from '@core/models/theme.model';

/**
 * ChildProfileComponent for managing children profiles
 * Supports add, edit, and delete operations
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-child-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './child-profile.component.html',
  styleUrls: ['./child-profile.component.scss']
})
export class ChildProfileComponent {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  /** Input: List of children from parent component */
  readonly children = input<Child[]>([]);

  /** Output: Emitted when children list changes */
  readonly childrenChanged = output<void>();

  /** Modal state */
  readonly showModal = signal<boolean>(false);
  readonly isEditing = signal<boolean>(false);
  readonly editingChildId = signal<string | null>(null);

  /** Confirmation dialog state */
  readonly showDeleteConfirm = signal<boolean>(false);
  readonly deletingChildId = signal<string | null>(null);
  readonly deletingChildName = signal<string>('');

  /** Loading and error state */
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  /** Available school levels for dropdown */
  readonly schoolLevels: SchoolLevel[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
  readonly schoolLevelLabels = SCHOOL_LEVEL_LABELS;

  /** Available themes for selection */
  readonly availableThemes = DEFAULT_THEMES.filter(t => t.isActive);

  /** Child form */
  readonly childForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    level: ['P1' as SchoolLevel, [Validators.required]],
    themes: [[] as string[]]
  });

  /** Selected themes signal for UI */
  readonly selectedThemes = signal<string[]>([]);

  /** Modal title based on editing state */
  readonly modalTitle = computed(() =>
    this.isEditing() ? 'Modifier le profil' : 'Ajouter un enfant'
  );

  /** Submit button text based on editing state */
  readonly submitButtonText = computed(() =>
    this.isEditing() ? 'Enregistrer' : 'Ajouter'
  );

  /**
   * Open modal for adding a new child
   */
  openAddModal(): void {
    this.isEditing.set(false);
    this.editingChildId.set(null);
    this.childForm.reset({ name: '', level: 'P1', themes: [] });
    this.selectedThemes.set([]);
    this.error.set(null);
    this.successMessage.set(null);
    this.showModal.set(true);
  }

  /**
   * Open modal for editing an existing child
   */
  openEditModal(child: Child): void {
    this.isEditing.set(true);
    this.editingChildId.set(child.id || null);
    this.childForm.setValue({
      name: child.name,
      level: child.level,
      themes: child.themes || []
    });
    this.selectedThemes.set(child.themes || []);
    this.error.set(null);
    this.successMessage.set(null);
    this.showModal.set(true);
  }

  /**
   * Close the modal
   */
  closeModal(): void {
    this.showModal.set(false);
    this.isEditing.set(false);
    this.editingChildId.set(null);
    this.childForm.reset();
    this.selectedThemes.set([]);
    this.error.set(null);
  }

  /**
   * Toggle theme selection
   */
  toggleTheme(themeName: string): void {
    const current = this.selectedThemes();
    if (current.includes(themeName)) {
      this.selectedThemes.set(current.filter(t => t !== themeName));
    } else {
      this.selectedThemes.set([...current, themeName]);
    }
    // Update form value
    this.childForm.patchValue({ themes: this.selectedThemes() });
  }

  /**
   * Check if a theme is selected
   */
  isThemeSelected(themeName: string): boolean {
    return this.selectedThemes().includes(themeName);
  }

  /**
   * Submit the form (add or edit)
   */
  async onSubmit(): Promise<void> {
    if (this.childForm.invalid) {
      this.childForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.successMessage.set(null);

    try {
      const formValue = this.childForm.value;

      if (this.isEditing() && this.editingChildId()) {
        // Update existing child
        const updateData: UpdateChildData = {
          name: formValue.name!,
          level: formValue.level as SchoolLevel,
          themes: formValue.themes || []
        };
        await this.userService.updateChild(this.editingChildId()!, updateData);
        this.successMessage.set('Profil modifié avec succès !');
      } else {
        // Add new child
        const createData: CreateChildData = {
          name: formValue.name!,
          level: formValue.level as SchoolLevel,
          themes: formValue.themes || []
        };
        await this.userService.addChild(createData);
        this.successMessage.set('Enfant ajouté avec succès !');
      }

      // Emit change event and close modal after short delay
      this.childrenChanged.emit();
      setTimeout(() => {
        this.closeModal();
      }, 1000);
    } catch (err) {
      this.error.set('Une erreur est survenue. Veuillez réessayer.');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Open delete confirmation dialog
   */
  confirmDelete(child: Child): void {
    this.deletingChildId.set(child.id || null);
    this.deletingChildName.set(child.name);
    this.showDeleteConfirm.set(true);
  }

  /**
   * Cancel delete operation
   */
  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.deletingChildId.set(null);
    this.deletingChildName.set('');
  }

  /**
   * Execute delete operation
   */
  async executeDelete(): Promise<void> {
    const childId = this.deletingChildId();
    if (!childId) return;

    this.loading.set(true);
    this.error.set(null);

    try {
      await this.userService.deleteChild(childId);
      this.childrenChanged.emit();
      this.cancelDelete();
    } catch (err) {
      this.error.set('Impossible de supprimer le profil. Veuillez réessayer.');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Get initials from child name
   */
  getInitials(name: string): string {
    return name.charAt(0).toUpperCase();
  }

  /**
   * Get level display label
   */
  getLevelLabel(level: SchoolLevel): string {
    return this.schoolLevelLabels[level] || level;
  }

  /**
   * Get themes display text
   */
  getThemesDisplay(themes: string[]): string {
    if (!themes || themes.length === 0) {
      return 'Aucun thème';
    }
    const themeDisplayNames = themes.map(t => {
      const theme = this.availableThemes.find(th => th.name === t);
      return theme?.displayName || t;
    });
    if (themeDisplayNames.length > 2) {
      return `${themeDisplayNames.slice(0, 2).join(', ')} +${themeDisplayNames.length - 2}`;
    }
    return themeDisplayNames.join(', ');
  }
}
