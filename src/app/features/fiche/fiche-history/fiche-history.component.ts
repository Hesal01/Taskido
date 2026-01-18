import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Firestore,
  collection,
  collectionData,
  query,
  where,
  orderBy,
  Timestamp
} from '@angular/fire/firestore';
import { Observable, of, switchMap, map, catchError } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '@core/services/auth.service';
import {
  FicheListItem,
  Subject,
  ExerciseType,
  SUBJECT_LABELS,
  EXERCISE_TYPE_LABELS,
  SCHOOL_LEVEL_LABELS,
  SchoolLevel
} from '@core/models';

/** Sort direction type */
type SortDirection = 'desc' | 'asc';

/**
 * FicheHistoryComponent displays the complete list of user's past fiches
 * with summary information and quick access to view/download
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-fiche-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './fiche-history.component.html',
  styleUrls: ['./fiche-history.component.scss']
})
export class FicheHistoryComponent {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  /** Loading state for fiches */
  private loadingSignal = signal<boolean>(true);

  /** Error message from last operation */
  private errorSignal = signal<string | null>(null);

  /** Filter by child name (empty string = all children) */
  readonly childFilter = signal<string>('');

  /** Filter by subject (empty string = all subjects) */
  readonly subjectFilter = signal<Subject | ''>('');

  /** Sort direction by date */
  readonly sortDirection = signal<SortDirection>('desc');

  /** Available subjects for filter dropdown */
  readonly availableSubjects: { value: Subject | ''; label: string }[] = [
    { value: '', label: 'Toutes les matières' },
    { value: 'maths', label: SUBJECT_LABELS['maths'] },
    { value: 'francais', label: SUBJECT_LABELS['francais'] }
  ];

  /** Public readonly signals */
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  /** All fiches observable */
  readonly allFiches$: Observable<FicheListItem[]> = this.authService.authState$.pipe(
    switchMap((firebaseUser) => {
      if (!firebaseUser) {
        this.loadingSignal.set(false);
        return of([]);
      }

      const fichesRef = collection(this.firestore, 'fiches');
      const fichesQuery = query(
        fichesRef,
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc')
      );

      return collectionData(fichesQuery, { idField: 'id' }).pipe(
        map((fiches) => {
          this.loadingSignal.set(false);
          return fiches.map((fiche) => this.convertToListItem(fiche));
        }),
        catchError((err) => {
          this.errorSignal.set(this.getErrorMessage(err));
          this.loadingSignal.set(false);
          return of([]);
        })
      );
    })
  );

  /** All fiches as signal (unfiltered) */
  private readonly allFiches = toSignal(this.allFiches$, { initialValue: [] });

  /** Unique child names from all fiches for filter dropdown */
  readonly uniqueChildNames = computed(() => {
    const fiches = this.allFiches();
    const names = [...new Set(fiches.map(f => f.childName))];
    return names.sort((a, b) => a.localeCompare(b, 'fr'));
  });

  /** Filtered and sorted fiches based on current filter state */
  readonly fiches = computed(() => {
    let result = [...this.allFiches()];

    // Apply child filter
    const childName = this.childFilter();
    if (childName) {
      result = result.filter(f => f.childName === childName);
    }

    // Apply subject filter
    const subject = this.subjectFilter();
    if (subject) {
      result = result.filter(f => f.subject === subject);
    }

    // Apply sort direction
    const direction = this.sortDirection();
    result.sort((a, b) => {
      const comparison = a.createdAt.getTime() - b.createdAt.getTime();
      return direction === 'asc' ? comparison : -comparison;
    });

    return result;
  });

  /** Whether there are any fiches (from all fiches, not filtered) */
  readonly hasFiches = computed(() => this.allFiches().length > 0);

  /** Total number of all fiches (unfiltered) */
  readonly ficheCount = computed(() => this.allFiches().length);

  /** Number of filtered fiches */
  readonly filteredFicheCount = computed(() => this.fiches().length);

  /** Whether filters are currently active */
  readonly hasActiveFilters = computed(() =>
    this.childFilter() !== '' || this.subjectFilter() !== ''
  );

  /**
   * Update child filter
   */
  onChildFilterChange(value: string): void {
    this.childFilter.set(value);
  }

  /**
   * Update subject filter
   */
  onSubjectFilterChange(value: Subject | ''): void {
    this.subjectFilter.set(value);
  }

  /**
   * Toggle sort direction between ascending and descending
   */
  toggleSortDirection(): void {
    this.sortDirection.update(current => current === 'desc' ? 'asc' : 'desc');
  }

  /**
   * Clear all active filters
   */
  clearFilters(): void {
    this.childFilter.set('');
    this.subjectFilter.set('');
  }

  /**
   * Get subject display label in French
   */
  getSubjectLabel(subject: Subject): string {
    return SUBJECT_LABELS[subject] || subject;
  }

  /**
   * Get exercise type display label in French
   */
  getExerciseTypeLabel(exerciseType: ExerciseType): string {
    return EXERCISE_TYPE_LABELS[exerciseType] || exerciseType;
  }

  /**
   * Get school level display label in French
   */
  getLevelLabel(level: SchoolLevel): string {
    return SCHOOL_LEVEL_LABELS[level] || level;
  }

  /**
   * Format creation date for display
   */
  formatDate(date: Date): string {
    if (!date) return '';

    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Aujourd\'hui';
    } else if (diffDays === 1) {
      return 'Hier';
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} jours`;
    } else {
      return date.toLocaleDateString('fr-BE', {
        day: 'numeric',
        month: 'long',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  }

  /**
   * Format full date for display
   */
  formatFullDate(date: Date): string {
    if (!date) return '';
    return date.toLocaleDateString('fr-BE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  /**
   * Get icon class based on subject
   */
  getSubjectIconClass(subject: Subject): string {
    return subject === 'maths' ? 'subject-maths' : 'subject-francais';
  }

  /**
   * Convert Firestore document to FicheListItem
   */
  private convertToListItem(data: Record<string, unknown>): FicheListItem {
    let createdAt: Date;
    if (data['createdAt'] instanceof Timestamp) {
      createdAt = data['createdAt'].toDate();
    } else if (data['createdAt'] instanceof Date) {
      createdAt = data['createdAt'];
    } else {
      createdAt = new Date();
    }

    return {
      id: data['id'] as string,
      childName: data['childName'] as string,
      level: data['level'] as SchoolLevel,
      subject: data['subject'] as Subject,
      exerciseType: data['exerciseType'] as ExerciseType,
      theme: data['theme'] as string,
      createdAt
    };
  }

  /**
   * Convert Firestore errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = (error as { code: string }).code;
      switch (code) {
        case 'permission-denied':
          return 'Acces refuse. Veuillez vous reconnecter.';
        case 'unavailable':
          return 'Service temporairement indisponible.';
        default:
          return 'Impossible de charger vos fiches.';
      }
    }
    return 'Une erreur inattendue est survenue.';
  }
}
