import { inject, Injectable, signal } from '@angular/core';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { environment } from '@environments/environment';

/**
 * Stripe checkout session response
 */
export interface CheckoutSessionResponse {
  sessionId: string;
}

/**
 * Customer portal session response
 */
export interface PortalSessionResponse {
  url: string;
}

/**
 * Subscription status response
 */
export interface SubscriptionStatusResponse {
  status: 'active' | 'past_due' | 'canceled' | 'unpaid' | 'trialing' | 'incomplete' | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

/**
 * Stripe service for frontend payment integration
 * Handles Stripe.js loading and checkout/portal redirects
 * Uses signals for reactive state management
 */
@Injectable({ providedIn: 'root' })
export class StripeService {
  private functions = inject(Functions);

  /** Stripe.js instance promise (loaded from CDN for PCI compliance) */
  private stripePromise: Promise<Stripe | null>;

  /** Loading state for Stripe operations */
  private loadingSignal = signal<boolean>(false);

  /** Error message from last operation */
  private errorSignal = signal<string | null>(null);

  /** Public readonly signals */
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  constructor() {
    // PCI Compliance: Load Stripe.js from CDN (cannot bundle)
    this.stripePromise = loadStripe(environment.stripe.publishableKey);
  }

  /**
   * Redirect user to Stripe Checkout for subscription
   * Creates a checkout session via Cloud Function and redirects
   * @param priceId Stripe price ID for the subscription plan
   */
  async redirectToCheckout(priceId: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      // Create checkout session via Cloud Function
      const createCheckoutSession = httpsCallable<{ priceId: string }, CheckoutSessionResponse>(
        this.functions,
        'createCheckoutSession'
      );
      const { data } = await createCheckoutSession({ priceId });

      // Redirect to Stripe Checkout
      const stripe = await this.stripePromise;
      if (stripe) {
        const { error } = await stripe.redirectToCheckout({ sessionId: data.sessionId });
        if (error) {
          throw new Error(error.message);
        }
      } else {
        throw new Error('Stripe n\'a pas pu être chargé');
      }
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Redirect user to Stripe Customer Portal for subscription management
   * Portal allows users to update payment method, cancel subscription, etc.
   */
  async redirectToCustomerPortal(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const createPortalSession = httpsCallable<void, PortalSessionResponse>(
        this.functions,
        'createCustomerPortalSession'
      );
      const { data } = await createPortalSession();

      // Redirect to Stripe Customer Portal
      window.location.href = data.url;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Cancel the user's subscription
   * @param immediate If true, cancel immediately. Otherwise cancel at period end.
   */
  async cancelSubscription(immediate: boolean = false): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const cancelSubscriptionCallable = httpsCallable<{ immediate: boolean }, { success: boolean }>(
        this.functions,
        'cancelSubscription'
      );
      await cancelSubscriptionCallable({ immediate });
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Reactivate a subscription that was set to cancel at period end
   */
  async reactivateSubscription(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const reactivateCallable = httpsCallable<void, { success: boolean }>(
        this.functions,
        'reactivateSubscription'
      );
      await reactivateCallable();
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Get current subscription status from Stripe
   */
  async getSubscriptionStatus(): Promise<SubscriptionStatusResponse> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const getStatusCallable = httpsCallable<void, SubscriptionStatusResponse>(
        this.functions,
        'getSubscriptionStatus'
      );
      const { data } = await getStatusCallable();
      return data;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Clear any existing error
   */
  clearError(): void {
    this.errorSignal.set(null);
  }

  /**
   * Convert errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object') {
      // Firebase Functions error structure
      if ('code' in error) {
        const code = (error as { code: string }).code;
        const errorCode = code.replace('functions/', '');

        switch (errorCode) {
          case 'unauthenticated':
            return 'Vous devez être connecté pour effectuer cette action.';
          case 'permission-denied':
            return 'Vous n\'avez pas la permission d\'effectuer cette action.';
          case 'not-found':
            return 'Abonnement non trouvé.';
          case 'failed-precondition':
            return 'Action non autorisée dans l\'état actuel de l\'abonnement.';
          case 'unavailable':
            return 'Le service de paiement est temporairement indisponible.';
          case 'invalid-argument':
            return 'Les paramètres fournis sont invalides.';
          default:
            if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
              return (error as { message: string }).message;
            }
            return 'Une erreur est survenue lors du paiement.';
        }
      }

      // Stripe.js error structure
      if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
        return (error as { message: string }).message;
      }
    }

    return 'Une erreur inattendue est survenue.';
  }
}
