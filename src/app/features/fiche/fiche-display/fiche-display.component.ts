import { Component, inject, signal, computed, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Firestore, doc, docData } from '@angular/fire/firestore';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, switchMap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import {
  Fiche,
  SUBJECT_LABELS,
  EXERCISE_TYPE_LABELS,
  ExerciseItem
} from '@core/models/fiche.model';
import { SCHOOL_LEVEL_LABELS } from '@core/models/child.model';
import { UserService } from '@core/services/user.service';
import { PdfService } from '@core/services/pdf.service';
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
 * FicheDisplayComponent for rendering generated exercises
 * Displays personalized exercises with theme decorations
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-fiche-display',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingComponent],
  templateUrl: './fiche-display.component.html',
  styleUrls: ['./fiche-display.component.scss']
})
export class FicheDisplayComponent implements OnInit {
  private firestore = inject(Firestore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private userService = inject(UserService);
  private pdfService = inject(PdfService);

  /** Reference to the fiche content element for PDF generation */
  @ViewChild('ficheContent') ficheContentRef!: ElementRef<HTMLElement>;

  /** Labels for display */
  readonly subjectLabels = SUBJECT_LABELS;
  readonly exerciseTypeLabels = EXERCISE_TYPE_LABELS;
  readonly schoolLevelLabels = SCHOOL_LEVEL_LABELS;

  /** Loading state */
  readonly loading = signal<boolean>(true);

  /** Error state */
  readonly error = signal<string | null>(null);

  /** PDF generation loading state */
  readonly pdfLoading = signal<boolean>(false);

  /** PDF error state */
  readonly pdfError = signal<string | null>(null);

  /** Whether user is premium (for watermark display) */
  readonly isPremium = this.userService.isPremium;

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
   * Navigate to answers page
   */
  viewAnswers(): void {
    const id = this.ficheId();
    if (id) {
      this.router.navigate(['/fiche', id, 'answers']);
    }
  }

  /**
   * Print the fiche (opens browser print dialog)
   */
  printFiche(): void {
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
   * Get answer space class based on type
   */
  getAnswerSpaceClass(item: ExerciseItem): string {
    switch (item.answerSpace) {
      case 'large':
        return 'answer-space-large';
      case 'medium':
        return 'answer-space-medium';
      case 'small':
      default:
        return 'answer-space-small';
    }
  }

  /**
   * Get theme display name (capitalized)
   */
  getThemeDisplayName(theme: string): string {
    return theme.charAt(0).toUpperCase() + theme.slice(1);
  }

  /**
   * Download exercise sheet as PDF
   */
  async downloadExercisesPdf(): Promise<void> {
    const fiche = this.fiche();
    if (!fiche || !this.ficheContentRef?.nativeElement) {
      this.pdfError.set('Impossible de générer le PDF');
      return;
    }

    this.pdfLoading.set(true);
    this.pdfError.set(null);

    try {
      // Hide actions temporarily for clean PDF
      this.showActions.set(false);

      // Wait for DOM to update
      await new Promise(resolve => setTimeout(resolve, 100));

      const filename = `fiche-${fiche.childName}-${fiche.subject}`.toLowerCase().replace(/\s+/g, '-');

      await this.pdfService.generatePdf(this.ficheContentRef.nativeElement, {
        filename,
        addWatermark: !this.isPremium(),
        watermarkText: 'Taskido - Version gratuite'
      });
    } catch (err) {
      this.pdfError.set('Erreur lors de la génération du PDF. Veuillez réessayer.');
    } finally {
      this.pdfLoading.set(false);
      this.showActions.set(true);
    }
  }

  /**
   * Download answer sheet as PDF
   * Navigates to answers page and triggers download there
   */
  async downloadAnswersPdf(): Promise<void> {
    const id = this.ficheId();
    if (id) {
      // Navigate to answers page with download query param
      this.router.navigate(['/fiche', id, 'answers'], {
        queryParams: { download: 'true' }
      });
    }
  }

  /**
   * Clear PDF error message
   */
  clearPdfError(): void {
    this.pdfError.set(null);
  }
}
