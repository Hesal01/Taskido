import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/services/auth.service';

/**
 * Feature definition for landing page
 */
interface Feature {
  icon: string;
  title: string;
  description: string;
}

/**
 * Step definition for how-it-works section
 */
interface HowItWorksStep {
  number: number;
  title: string;
  description: string;
}

/**
 * Sample exercise for preview
 */
interface SampleExercise {
  number: number;
  question: string;
  answer?: string;
}

/**
 * Sample fiche for preview
 */
interface SampleFiche {
  title: string;
  level: string;
  subject: string;
  theme: string;
  themeIcon: string;
  childName: string;
  exercises: SampleExercise[];
}

/**
 * Landing page component with hero section and features
 * Public marketing page for Taskido
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent {
  private authService = inject(AuthService);

  /** Check if user is authenticated to show different CTAs */
  readonly isAuthenticated = this.authService.isAuthenticated;

  /** Main features of Taskido */
  readonly features: Feature[] = [
    {
      icon: '🎯',
      title: 'Personnalisé',
      description: 'Exercices adaptés au niveau de votre enfant (P1-P6) et à ses centres d\'intérêt préférés.'
    },
    {
      icon: '🤖',
      title: 'Généré par IA',
      description: 'Notre intelligence artificielle crée des exercices uniques et variés à chaque génération.'
    },
    {
      icon: '📄',
      title: 'Export PDF',
      description: 'Téléchargez vos fiches en PDF haute qualité, prêtes à imprimer pour un usage hors-ligne.'
    },
    {
      icon: '🎨',
      title: 'Thèmes ludiques',
      description: 'Dinosaures, espace, animaux... Rendez l\'apprentissage amusant avec des thèmes captivants.'
    },
    {
      icon: '📊',
      title: 'Suivi des progrès',
      description: 'Gardez un historique des fiches générées et suivez l\'évolution de votre enfant.'
    },
    {
      icon: '👨‍👩‍👧‍👦',
      title: 'Multi-enfants',
      description: 'Créez des profils pour chaque enfant avec leurs niveaux et thèmes préférés.'
    }
  ];

  /** How it works steps */
  readonly howItWorksSteps: HowItWorksStep[] = [
    {
      number: 1,
      title: 'Choisissez les paramètres',
      description: 'Sélectionnez le niveau scolaire, la matière et un thème qui plaît à votre enfant.'
    },
    {
      number: 2,
      title: 'Générez la fiche',
      description: 'Notre IA crée instantanément des exercices personnalisés et adaptés.'
    },
    {
      number: 3,
      title: 'Téléchargez et imprimez',
      description: 'Récupérez votre fiche en PDF avec les corrections pour un apprentissage autonome.'
    }
  ];

  /** Supported school levels (Belgian system) */
  readonly schoolLevels = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

  /** Subjects available */
  readonly subjects = [
    { name: 'Mathématiques', icon: '🔢' },
    { name: 'Français', icon: '📝' }
  ];

  /** Sample fiche for preview section */
  readonly sampleFiche: SampleFiche = {
    title: 'Additions avec les dinosaures',
    level: 'P3',
    subject: 'Mathématiques',
    theme: 'Dinosaures',
    themeIcon: '🦖',
    childName: 'Lucas',
    exercises: [
      {
        number: 1,
        question: 'Un T-Rex a trouvé 24 œufs de dinosaure. Il en découvre encore 18 autres. Combien d\'œufs a-t-il au total ?',
        answer: '24 + 18 = 42 œufs'
      },
      {
        number: 2,
        question: 'Un Tricératops parcourt 156 mètres le matin et 234 mètres l\'après-midi. Quelle distance a-t-il parcourue en tout ?',
        answer: '156 + 234 = 390 mètres'
      },
      {
        number: 3,
        question: 'Dans un musée, il y a 89 squelettes de dinosaures carnivores et 67 squelettes d\'herbivores. Combien y a-t-il de squelettes en tout ?',
        answer: '89 + 67 = 156 squelettes'
      }
    ]
  };
}
