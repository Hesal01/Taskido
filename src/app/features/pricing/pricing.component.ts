import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StripeService } from '@core/services/stripe.service';
import { UserService } from '@core/services/user.service';
import { AuthService } from '@core/services/auth.service';

/**
 * Plan feature definition
 */
interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

/**
 * Plan definition
 */
interface Plan {
  id: string;
  name: string;
  description: string;
  price: string;
  period: string;
  priceId: string | null;
  features: PlanFeature[];
  popular?: boolean;
  current?: boolean;
}

/**
 * Pricing component with plan comparison and subscription
 * Displays Free and Premium plans with Stripe checkout integration
 * Follows standalone component architecture with signals for state
 */
@Component({
  selector: 'task-pricing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pricing.component.html',
  styleUrls: ['./pricing.component.scss']
})
export class PricingComponent {
  private stripeService = inject(StripeService);
  private userService = inject(UserService);
  private authService = inject(AuthService);

  /** Loading state for subscription operations */
  readonly loading = this.stripeService.loading;

  /** Error from Stripe operations */
  readonly stripeError = this.stripeService.error;

  /** User authentication state */
  readonly isAuthenticated = this.authService.isAuthenticated;

  /** Current user plan */
  readonly userPlan = this.userService.userPlan;

  /** Whether user is premium */
  readonly isPremium = this.userService.isPremium;

  /** Local loading state for subscribe button */
  private subscribingSignal = signal<boolean>(false);
  readonly subscribing = this.subscribingSignal.asReadonly();

  /** Local error message */
  private errorMessageSignal = signal<string | null>(null);
  readonly errorMessage = this.errorMessageSignal.asReadonly();

  /** Premium price ID from environment (would come from Stripe dashboard) */
  private readonly PREMIUM_PRICE_ID = 'price_premium_monthly';

  /** Plans configuration */
  readonly plans = computed<Plan[]>(() => {
    const currentPlan = this.userPlan();
    const isPremiumUser = this.isPremium();

    return [
      {
        id: 'free',
        name: 'Gratuit',
        description: 'Parfait pour découvrir Taskido',
        price: '0€',
        period: 'pour toujours',
        priceId: null,
        current: currentPlan === 'free',
        features: [
          { text: '5 fiches par mois', included: true },
          { text: 'Thèmes de base', included: true },
          { text: 'Export PDF', included: true },
          { text: 'Watermark sur les PDFs', included: true },
          { text: 'Thèmes Premium', included: false },
          { text: 'Génération illimitée', included: false },
          { text: 'Support prioritaire', included: false }
        ]
      },
      {
        id: 'premium',
        name: 'Premium',
        description: 'Accès complet à toutes les fonctionnalités',
        price: '9,99€',
        period: 'par mois',
        priceId: this.PREMIUM_PRICE_ID,
        popular: true,
        current: isPremiumUser,
        features: [
          { text: 'Génération illimitée', included: true, highlight: true },
          { text: 'Tous les thèmes', included: true, highlight: true },
          { text: 'Export PDF', included: true },
          { text: 'Sans watermark', included: true, highlight: true },
          { text: 'Thèmes Premium exclusifs', included: true },
          { text: 'Nouveaux thèmes en avant-première', included: true },
          { text: 'Support prioritaire', included: true }
        ]
      }
    ];
  });

  /** FAQ items */
  readonly faqItems = [
    {
      question: 'Comment fonctionne l\'abonnement Premium ?',
      answer: 'L\'abonnement Premium est mensuel et sans engagement. Vous pouvez l\'annuler à tout moment depuis votre tableau de bord. Vous conservez l\'accès Premium jusqu\'à la fin de la période payée.'
    },
    {
      question: 'Puis-je changer de plan à tout moment ?',
      answer: 'Oui, vous pouvez passer de Gratuit à Premium à tout moment. Si vous annulez votre abonnement Premium, vous reviendrez automatiquement au plan Gratuit à la fin de la période.'
    },
    {
      question: 'Que se passe-t-il avec mes fiches si je passe au plan Gratuit ?',
      answer: 'Toutes vos fiches restent accessibles dans votre historique. Vous pourrez toujours les consulter et les télécharger, mais la génération sera limitée à 5 fiches par mois.'
    },
    {
      question: 'Comment gérer mon abonnement ?',
      answer: 'Depuis votre tableau de bord, vous pouvez accéder au portail de gestion pour modifier votre moyen de paiement, consulter vos factures ou annuler votre abonnement.'
    }
  ];

  /**
   * Subscribe to premium plan
   * Redirects to Stripe Checkout
   */
  async subscribeToPremium(): Promise<void> {
    // Check authentication first
    if (!this.isAuthenticated()) {
      this.errorMessageSignal.set('Veuillez vous connecter pour vous abonner.');
      return;
    }

    // Already premium
    if (this.isPremium()) {
      return;
    }

    this.subscribingSignal.set(true);
    this.errorMessageSignal.set(null);

    try {
      await this.stripeService.redirectToCheckout(this.PREMIUM_PRICE_ID);
    } catch (error) {
      // Error is already set in stripeService.error
      this.errorMessageSignal.set(
        'Une erreur est survenue lors de la redirection vers le paiement. Veuillez réessayer.'
      );
    } finally {
      this.subscribingSignal.set(false);
    }
  }

  /**
   * Redirect to customer portal for subscription management
   */
  async manageSubscription(): Promise<void> {
    if (!this.isAuthenticated()) {
      return;
    }

    this.subscribingSignal.set(true);
    this.errorMessageSignal.set(null);

    try {
      await this.stripeService.redirectToCustomerPortal();
    } catch (error) {
      this.errorMessageSignal.set(
        'Une erreur est survenue. Veuillez réessayer.'
      );
    } finally {
      this.subscribingSignal.set(false);
    }
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this.errorMessageSignal.set(null);
    this.stripeService.clearError();
  }
}
