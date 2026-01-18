/**
 * Create Checkout Session Cloud Function
 *
 * This function creates a Stripe checkout session for premium subscription.
 * It validates authentication, creates a checkout session with Stripe,
 * and returns the session ID for frontend redirect.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

// Define secrets for Stripe
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');

// Type definitions for request/response
interface CreateCheckoutSessionRequest {
  priceId: string;
}

interface CreateCheckoutSessionResponse {
  sessionId: string;
}

// Valid Stripe price ID patterns (starts with price_)
const STRIPE_PRICE_ID_REGEX = /^price_[a-zA-Z0-9]+$/;

/**
 * Create Checkout Session - Main Cloud Function
 *
 * Creates a Stripe checkout session for premium subscription upgrade.
 * Validates user authentication and returns session ID for redirect.
 */
export const createCheckoutSession = onCall(
  {
    secrets: [stripeSecretKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  async (request): Promise<CreateCheckoutSessionResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour effectuer un achat.'
      );
    }

    const userId = request.auth.uid;
    const userEmail = request.auth.token.email;

    // Validate request data
    const data = request.data as CreateCheckoutSessionRequest;
    validateRequestData(data);

    const db = admin.firestore();

    // Get user document to check current plan and get Stripe customer ID if exists
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé. Veuillez vous reconnecter.'
      );
    }

    const userData = userDoc.data()!;
    const existingCustomerId = userData.stripeCustomerId;

    // Check if user already has premium
    if (userData.plan === 'premium') {
      throw new HttpsError(
        'already-exists',
        'Vous avez déjà un abonnement Premium actif.'
      );
    }

    // Initialize Stripe client
    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    try {
      // Build success and cancel URLs
      // Note: These URLs should be configured based on your deployment
      const baseUrl = getBaseUrl();
      const successUrl = `${baseUrl}/pricing?success=true&session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${baseUrl}/pricing?canceled=true`;

      // Create or reuse Stripe customer
      let customerId = existingCustomerId;

      if (!customerId && userEmail) {
        // Check if customer already exists with this email
        const existingCustomers = await stripe.customers.list({
          email: userEmail,
          limit: 1,
        });

        if (existingCustomers.data.length > 0) {
          customerId = existingCustomers.data[0].id;
        } else {
          // Create new customer
          const customer = await stripe.customers.create({
            email: userEmail,
            metadata: {
              firebaseUserId: userId,
            },
          });
          customerId = customer.id;
        }

        // Save Stripe customer ID to user document
        await userRef.update({
          stripeCustomerId: customerId,
        });
      }

      // Create checkout session
      const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: data.priceId,
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          firebaseUserId: userId,
        },
        subscription_data: {
          metadata: {
            firebaseUserId: userId,
          },
        },
        allow_promotion_codes: true,
        billing_address_collection: 'required',
        locale: 'fr',
      };

      // Add customer if we have one
      if (customerId) {
        sessionParams.customer = customerId;
      } else if (userEmail) {
        sessionParams.customer_email = userEmail;
      }

      const session = await stripe.checkout.sessions.create(sessionParams);

      return {
        sessionId: session.id,
      };
    } catch (err) {
      // Handle Stripe-specific errors
      if (err instanceof Stripe.errors.StripeError) {
        console.error('Stripe Error:', err.type, err.message);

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
          // This could be an invalid price ID
          if (err.message.includes('price')) {
            throw new HttpsError(
              'invalid-argument',
              'Offre sélectionnée invalide. Veuillez actualiser la page et réessayer.'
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
      console.error('Unexpected error in createCheckoutSession:', err);
      throw new HttpsError(
        'internal',
        'Une erreur inattendue est survenue. Veuillez réessayer.'
      );
    }
  }
);

/**
 * Validates the request data for checkout session creation
 */
function validateRequestData(data: CreateCheckoutSessionRequest): void {
  if (!data) {
    throw new HttpsError('invalid-argument', 'Données de requête manquantes.');
  }

  const { priceId } = data;

  if (!priceId || typeof priceId !== 'string') {
    throw new HttpsError(
      'invalid-argument',
      'L\'identifiant du prix est requis.'
    );
  }

  // Validate price ID format (Stripe price IDs start with 'price_')
  if (!STRIPE_PRICE_ID_REGEX.test(priceId)) {
    throw new HttpsError(
      'invalid-argument',
      'Format de l\'identifiant du prix invalide.'
    );
  }
}

/**
 * Get base URL for success/cancel redirects
 * Uses environment-appropriate URL
 */
function getBaseUrl(): string {
  // In production, use your actual domain
  // This can be configured via environment variables or defineString
  // For now, we'll use a default that works for Firebase Hosting
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG
    ? JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId
    : 'taskido';

  // Check if running in emulator
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return 'http://localhost:4200';
  }

  // Production URL - adjust based on your hosting configuration
  return `https://${projectId}.web.app`;
}
