import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Firestore, doc, docData } from '@angular/fire/firestore';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, switchMap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import {
  Fiche,
  SUBJECT_LABELS,
  EXERCISE_TYPE_LABELS
} from '@core/models/fiche.model';
import { SCHOOL_LEVEL_LABELS } from '@core/models/child.model';
import { LoadingComponent } from '@shared/components/loading/loading.component';

/**
 * Theme icons mapping for visual decoration
 */
const THEME_ICONS: Record<string, string> = {
  dinosaures: '🦖',
  espace: '🚀',
  animaux: '🐾',
  pirates: '🏴‍☠️',
  superheros: '🦸',
  sport: '⚽',
  nature: '🌳',
  voitures: '🚗',
  princesses: '👑',
  magie: '✨',
  robots: '🤖',
  ocean: '🌊',
  musique: '🎵',
  cuisine: '🍳'
};

/**
 * FicheAnswersComponent for displaying answer keys
 * Shows correct answers and optional explanations for exercises
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-fiche-answers',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingComponent],
  templateUrl: './fiche-answers.component.html',
  styleUrls: ['./fiche-answers.component.scss']
})
export class FicheAnswersComponent implements OnInit {
  private firestore = inject(Firestore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** Labels for display */
  readonly subjectLabels = SUBJECT_LABELS;
  readonly exerciseTypeLabels = EXERCISE_TYPE_LABELS;
  readonly schoolLevelLabels = SCHOOL_LEVEL_LABELS;

  /** Loading state */
  readonly loading = signal<boolean>(true);

  /** Error state */
  readonly error = signal<string | null>(null);

  /** Fiche ID from route params */
  readonly ficheId = toSignal(
    this.route.paramMap.pipe(
      map(params => params.get('id'))
    )
  );

  /** Fiche data loaded from Firestore */
  readonly fiche = toSignal<Fiche | null>(
    this.route.paramMap.pipe(
      map(params => params.get('id')),
      switchMap(id => {
        if (!id) {
          this.loading.set(false);
          this.error.set('ID de fiche manquant');
          return of(null);
        }
        return docData(doc(this.firestore, `fiches/${id}`), { idField: 'id' }).pipe(
          map(data => {
            this.loading.set(false);
            if (!data) {
              this.error.set('Fiche introuvable');
              return null;
            }
            // Convert Firestore Timestamp to Date if needed
            const fiche = data as Fiche;
            if (fiche.createdAt && typeof (fiche.createdAt as any).toDate === 'function') {
              fiche.createdAt = (fiche.createdAt as any).toDate();
            }
            return fiche;
          }),
          catchError(err => {
            this.loading.set(false);
            this.error.set('Erreur lors du chargement de la fiche');
            return of(null);
          })
        );
      })
    )
  );

  /** Theme icon for decoration */
  readonly themeIcon = computed(() => {
    const fiche = this.fiche();
    if (!fiche?.theme) return '🎯';
    return THEME_ICONS[fiche.theme.toLowerCase()] || '🎯';
  });

  /** Formatted creation date */
  readonly formattedDate = computed(() => {
    const fiche = this.fiche();
    if (!fiche?.createdAt) return '';
    const date = new Date(fiche.createdAt);
    return date.toLocaleDateString('fr-BE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  });

  /** Show print/download options */
  readonly showActions = signal<boolean>(true);

  ngOnInit(): void {
    // Component initialization handled by signals
  }

  /**
   * Navigate back to the fiche (exercise view)
   */
  viewFiche(): void {
    const id = this.ficheId();
    if (id) {
      this.router.navigate(['/fiche', id]);
    }
  }

  /**
   * Print the answer key (opens browser print dialog)
   */
  printAnswers(): void {
    // Hide actions for printing
    this.showActions.set(false);
    setTimeout(() => {
      window.print();
      // Show actions again after print dialog closes
      setTimeout(() => this.showActions.set(true), 500);
    }, 100);
  }

  /**
   * Navigate back to dashboard
   */
  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  /**
   * Get theme display name (capitalized)
   */
  getThemeDisplayName(theme: string): string {
    return theme.charAt(0).toUpperCase() + theme.slice(1);
  }
}
