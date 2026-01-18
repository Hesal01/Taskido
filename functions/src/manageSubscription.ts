/**
 * Subscription Management Cloud Functions
 *
 * This file contains Cloud Functions for managing user subscriptions.
 * Includes functions for:
 * - Canceling subscriptions (immediate or at period end)
 * - Creating customer portal sessions for self-service management
 * - Upgrading/downgrading subscription plans
 *
 * All functions require authentication and validate user ownership.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

// Define secrets for Stripe
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');

// Type definitions for request/response

interface CancelSubscriptionRequest {
  cancelImmediately?: boolean;
}

interface CancelSubscriptionResponse {
  success: boolean;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd?: string;
  message: string;
}

interface CreatePortalSessionRequest {
  returnUrl?: string;
}

interface CreatePortalSessionResponse {
  url: string;
}

interface UpgradeSubscriptionRequest {
  newPriceId: string;
}

interface UpgradeSubscriptionResponse {
  success: boolean;
  subscriptionId: string;
  message: string;
}

interface GetSubscriptionStatusResponse {
  status: string;
  plan: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  subscriptionId: string | null;
}

// Valid Stripe price ID pattern
const STRIPE_PRICE_ID_REGEX = /^price_[a-zA-Z0-9]+$/;

/**
 * Cancel Subscription - Cloud Function
 *
 * Allows users to cancel their subscription.
 * By default, cancels at the end of the current billing period.
 * Set cancelImmediately: true for immediate cancellation.
 */
export const cancelSubscription = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<CancelSubscriptionResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour gérer votre abonnement.'
      );
    }

    const userId = request.auth.uid;
    const data = (request.data as CancelSubscriptionRequest) || {};
    const cancelImmediately = data.cancelImmediately || false;

    const db = admin.firestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data()!;
    const subscriptionId = userData.stripeSubscriptionId;

    if (!subscriptionId) {
      throw new HttpsError(
        'failed-precondition',
        'Aucun abonnement actif trouvé.'
      );
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      let subscription: Stripe.Subscription;

      if (cancelImmediately) {
        // Cancel immediately - subscription ends now
        subscription = await stripe.subscriptions.cancel(subscriptionId);

        // Update user document immediately for immediate cancellation
        await userRef.update({
          plan: 'free',
          stripeSubscriptionId: null,
          stripeSubscriptionStatus: 'canceled',
          planUpdatedAt: admin.firestore.Timestamp.now(),
        });

        return {
          success: true,
          cancelAtPeriodEnd: false,
          message: 'Votre abonnement a été annulé immédiatement.',
        };
      } else {
        // Cancel at period end - subscription remains active until end of billing cycle
        subscription = await stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: true,
        });

        // Update user document to reflect pending cancellation
        await userRef.update({
          stripeSubscriptionStatus: 'cancel_pending',
          cancelAtPeriodEnd: true,
          currentPeriodEnd: admin.firestore.Timestamp.fromMillis(
            subscription.current_period_end * 1000
          ),
          planUpdatedAt: admin.firestore.Timestamp.now(),
        });

        const periodEndDate = new Date(subscription.current_period_end * 1000);

        return {
          success: true,
          cancelAtPeriodEnd: true,
          currentPeriodEnd: periodEndDate.toISOString(),
          message: `Votre abonnement sera annulé le ${periodEndDate.toLocaleDateString('fr-FR')}.`,
        };
      }
    } catch (err) {
      return handleStripeError(err, 'cancelSubscription');
    }
  }
);

/**
 * Reactivate Subscription - Cloud Function
 *
 * Reactivates a subscription that was set to cancel at period end.
 * Only works if the subscription hasn't actually ended yet.
 */
export const reactivateSubscription = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<{ success: boolean; message: string }> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour gérer votre abonnement.'
      );
    }

    const userId = request.auth.uid;

    const db = admin.firestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data()!;
    const subscriptionId = userData.stripeSubscriptionId;

    if (!subscriptionId) {
      throw new HttpsError(
        'failed-precondition',
        'Aucun abonnement trouvé à réactiver.'
      );
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      // Check current subscription status
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      if (!subscription.cancel_at_period_end) {
        throw new HttpsError(
          'failed-precondition',
          'Votre abonnement n\'est pas en cours d\'annulation.'
        );
      }

      if (subscription.status === 'canceled') {
        throw new HttpsError(
          'failed-precondition',
          'Votre abonnement a déjà été annulé. Veuillez créer un nouvel abonnement.'
        );
      }

      // Reactivate subscription by removing cancel_at_period_end
      await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: false,
      });

      // Update user document
      await userRef.update({
        stripeSubscriptionStatus: 'active',
        cancelAtPeriodEnd: false,
        currentPeriodEnd: admin.firestore.FieldValue.delete(),
        planUpdatedAt: admin.firestore.Timestamp.now(),
      });

      return {
        success: true,
        message: 'Votre abonnement a été réactivé avec succès.',
      };
    } catch (err) {
      return handleStripeError(err, 'reactivateSubscription');
    }
  }
);

/**
 * Create Customer Portal Session - Cloud Function
 *
 * Creates a Stripe Customer Portal session for self-service subscription management.
 * Users can update payment methods, view invoices, and manage their subscription.
 */
export const createCustomerPortalSession = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<CreatePortalSessionResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour accéder au portail client.'
      );
    }

    const userId = request.auth.uid;
    const data = (request.data as CreatePortalSessionRequest) || {};

    const db = admin.firestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data()!;
    const customerId = userData.stripeCustomerId;

    if (!customerId) {
      throw new HttpsError(
        'failed-precondition',
        'Aucun compte client Stripe trouvé. Veuillez d\'abord souscrire à un abonnement.'
      );
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      // Build return URL
      const returnUrl = data.returnUrl || getBaseUrl() + '/pricing';

      // Create portal session
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });

      return {
        url: session.url,
      };
    } catch (err) {
      return handleStripeError(err, 'createCustomerPortalSession');
    }
  }
);

/**
 * Upgrade Subscription - Cloud Function
 *
 * Upgrades or changes the user's subscription to a different price/plan.
 * Handles proration automatically.
 */
export const upgradeSubscription = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<UpgradeSubscriptionResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour modifier votre abonnement.'
      );
    }

    const userId = request.auth.uid;
    const data = request.data as UpgradeSubscriptionRequest;

    // Validate request data
    if (!data || !data.newPriceId) {
      throw new HttpsError(
        'invalid-argument',
        'L\'identifiant du nouveau prix est requis.'
      );
    }

    if (!STRIPE_PRICE_ID_REGEX.test(data.newPriceId)) {
      throw new HttpsError(
        'invalid-argument',
        'Format de l\'identifiant du prix invalide.'
      );
    }

    const db = admin.firestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data()!;
    const subscriptionId = userData.stripeSubscriptionId;

    if (!subscriptionId) {
      throw new HttpsError(
        'failed-precondition',
        'Aucun abonnement actif trouvé. Veuillez d\'abord créer un abonnement.'
      );
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      // Get current subscription to find the item ID
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      if (subscription.status === 'canceled') {
        throw new HttpsError(
          'failed-precondition',
          'Votre abonnement a été annulé. Veuillez créer un nouvel abonnement.'
        );
      }

      // Get the subscription item ID (assuming single-item subscription)
      const subscriptionItemId = subscription.items.data[0]?.id;

      if (!subscriptionItemId) {
        throw new HttpsError(
          'internal',
          'Structure d\'abonnement invalide.'
        );
      }

      // Update subscription with new price
      // proration_behavior: 'create_prorations' handles billing adjustments automatically
      const updatedSubscription = await stripe.subscriptions.update(subscriptionId, {
        items: [
          {
            id: subscriptionItemId,
            price: data.newPriceId,
          },
        ],
        proration_behavior: 'create_prorations',
        // If subscription was set to cancel, reactivate it
        cancel_at_period_end: false,
      });

      // Update user document
      await userRef.update({
        stripeSubscriptionStatus: updatedSubscription.status,
        cancelAtPeriodEnd: false,
        planUpdatedAt: admin.firestore.Timestamp.now(),
      });

      return {
        success: true,
        subscriptionId: updatedSubscription.id,
        message: 'Votre abonnement a été mis à jour avec succès.',
      };
    } catch (err) {
      return handleStripeError(err, 'upgradeSubscription');
    }
  }
);

/**
 * Get Subscription Status - Cloud Function
 *
 * Returns the current subscription status for the authenticated user.
 * Syncs with Stripe to ensure data is up-to-date.
 */
export const getSubscriptionStatus = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<GetSubscriptionStatusResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour voir votre abonnement.'
      );
    }

    const userId = request.auth.uid;

    const db = admin.firestore();
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data()!;
    const subscriptionId = userData.stripeSubscriptionId;

    // If no subscription, return free plan status
    if (!subscriptionId) {
      return {
        status: 'none',
        plan: userData.plan || 'free',
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        subscriptionId: null,
      };
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      // Get subscription details from Stripe
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

      // Sync status with Firestore if needed
      const shouldSync = userData.stripeSubscriptionStatus !== subscription.status ||
        userData.cancelAtPeriodEnd !== subscription.cancel_at_period_end;

      if (shouldSync) {
        const syncData: Record<string, unknown> = {
          stripeSubscriptionStatus: subscription.status,
          cancelAtPeriodEnd: subscription.cancel_at_period_end,
        };

        // Update plan based on subscription status
        if (subscription.status === 'active' || subscription.status === 'trialing') {
          syncData.plan = 'premium';
        } else if (subscription.status === 'canceled' || subscription.status === 'unpaid') {
          syncData.plan = 'free';
          syncData.stripeSubscriptionId = null;
        }

        await userRef.update(syncData);
      }

      // Determine plan from subscription status
      let plan: string;
      if (subscription.status === 'active' || subscription.status === 'trialing') {
        plan = 'premium';
      } else if (subscription.status === 'past_due') {
        plan = 'premium'; // Still premium but payment issue
      } else {
        plan = 'free';
      }

      return {
        status: subscription.status,
        plan,
        currentPeriodEnd: currentPeriodEnd.toISOString(),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        subscriptionId: subscription.id,
      };
    } catch (err) {
      // If subscription not found in Stripe, clean up Firestore
      if (err instanceof Stripe.errors.StripeError && err.code === 'resource_missing') {
        await userRef.update({
          stripeSubscriptionId: null,
          stripeSubscriptionStatus: null,
          plan: 'free',
        });

        return {
          status: 'none',
          plan: 'free',
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
          subscriptionId: null,
        };
      }

      return handleStripeError(err, 'getSubscriptionStatus');
    }
  }
);

/**
 * Helper function to handle Stripe errors consistently
 */
function handleStripeError(err: unknown, functionName: string): never {
  // Handle Stripe-specific errors
  if (err instanceof Stripe.errors.StripeError) {
    console.error(`Stripe Error in ${functionName}:`, err.type, err.message);

    if (err.type === 'StripeCardError') {
      throw new HttpsError(
        'invalid-argument',
        'Erreur avec la carte de paiement. Veuillez vérifier vos informations.'
      );
    }

    if (err.type === 'StripeRateLimitError') {
      throw new HttpsError(
        'resource-exhausted',
        'Service temporairement surchargé. Veuillez réessayer dans quelques instants.'
      );
    }

    if (err.type === 'StripeInvalidRequestError') {
      if (err.code === 'resource_missing') {
        throw new HttpsError(
          'not-found',
          'Abonnement non trouvé. Il a peut-être déjà été annulé.'
        );
      }
      throw new HttpsError(
        'invalid-argument',
        'Requête invalide. Veuillez réessayer.'
      );
    }

    if (err.type === 'StripeAuthenticationError') {
      console.error('Stripe authentication failed - check API key configuration');
      throw new HttpsError(
        'internal',
        'Erreur de configuration du service de paiement. Contactez le support.'
      );
    }

    throw new HttpsError(
      'unavailable',
      'Le service de paiement est temporairement indisponible. Veuillez réessayer plus tard.'
    );
  }

  // Re-throw HttpsErrors as-is
  if (err instanceof HttpsError) {
    throw err;
  }

  // Log unexpected errors
  console.error(`Unexpected error in ${functionName}:`, err);
  throw new HttpsError(
    'internal',
    'Une erreur inattendue est survenue. Veuillez réessayer.'
  );
}

/**
 * Get base URL for redirects
 * Uses environment-appropriate URL
 */
function getBaseUrl(): string {
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG
    ? JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId
    : 'taskido';

  // Check if running in emulator
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return 'http://localhost:4200';
  }

  // Production URL
  return `https://${projectId}.web.app`;
}
