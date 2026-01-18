/**
 * Stripe Webhook Handler Cloud Function
 *
 * This function handles Stripe webhook events for subscription management.
 * It validates webhook signatures, processes payment events, and updates
 * user plan status in Firestore.
 *
 * Events handled:
 * - checkout.session.completed: User successfully completed checkout
 * - customer.subscription.deleted: Subscription was cancelled
 * - customer.subscription.updated: Subscription was modified
 * - invoice.payment_failed: Payment failed for subscription renewal
 */

import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

// Define secrets for Stripe
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

/**
 * Stripe Webhook - Main Cloud Function
 *
 * Handles incoming webhook events from Stripe for payment and subscription management.
 * Uses onRequest (not onCall) because Stripe needs raw HTTP access for signature verification.
 */
export const stripeWebhook = onRequest(
  {
    secrets: [stripeSecretKey, stripeWebhookSecret],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 60,
  },
  async (req, res) => {
    // Only allow POST requests
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    const stripe = new Stripe(stripeSecretKey.value(), {
      apiVersion: '2024-12-18.acacia',
    });

    const sig = req.headers['stripe-signature'] as string;

    if (!sig) {
      console.error('Missing stripe-signature header');
      res.status(400).send('Missing stripe-signature header');
      return;
    }

    let event: Stripe.Event;

    try {
      // CRITICAL: Use rawBody for signature verification
      // Firebase Functions provides rawBody for webhook signature verification
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        sig,
        stripeWebhookSecret.value()
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('Webhook signature verification failed:', errorMessage);
      res.status(400).send(`Webhook Error: ${errorMessage}`);
      return;
    }

    // Handle the event
    try {
      switch (event.type) {
        case 'checkout.session.completed':
          await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
          break;

        case 'customer.subscription.deleted':
          await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
          break;

        case 'customer.subscription.updated':
          await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
          break;

        case 'invoice.payment_failed':
          await handlePaymentFailed(event.data.object as Stripe.Invoice);
          break;

        default:
          // Log unhandled event types for debugging
          console.log(`Unhandled event type: ${event.type}`);
      }

      // Acknowledge receipt of the event
      res.json({ received: true });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error(`Error processing webhook event ${event.type}:`, errorMessage);
      // Return 500 so Stripe retries the webhook
      res.status(500).send(`Webhook processing error: ${errorMessage}`);
    }
  }
);

/**
 * Handle successful checkout session completion
 * Updates user plan to premium when payment is successful
 */
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session): Promise<void> {
  // Get Firebase user ID from session metadata
  const firebaseUserId = session.metadata?.firebaseUserId;

  if (!firebaseUserId) {
    console.error('No firebaseUserId in checkout session metadata:', session.id);
    // Try to find user by customer ID
    if (session.customer) {
      await updateUserPlanByCustomerId(session.customer as string, 'premium', session.subscription as string);
    }
    return;
  }

  const db = admin.firestore();
  const userRef = db.collection('users').doc(firebaseUserId);

  const updateData: Record<string, unknown> = {
    plan: 'premium',
    stripeSubscriptionId: session.subscription,
    planUpdatedAt: admin.firestore.Timestamp.now(),
  };

  // Store customer ID if not already stored
  if (session.customer) {
    updateData.stripeCustomerId = session.customer;
  }

  await userRef.update(updateData);

  console.log(`User ${firebaseUserId} upgraded to premium. Subscription: ${session.subscription}`);
}

/**
 * Handle subscription deletion (cancellation)
 * Downgrades user plan to free
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
  // Get Firebase user ID from subscription metadata
  const firebaseUserId = subscription.metadata?.firebaseUserId;

  if (!firebaseUserId) {
    console.error('No firebaseUserId in subscription metadata:', subscription.id);
    // Try to find user by customer ID
    if (subscription.customer) {
      await updateUserPlanByCustomerId(subscription.customer as string, 'free', null);
    }
    return;
  }

  const db = admin.firestore();
  const userRef = db.collection('users').doc(firebaseUserId);

  await userRef.update({
    plan: 'free',
    stripeSubscriptionId: null,
    planUpdatedAt: admin.firestore.Timestamp.now(),
  });

  console.log(`User ${firebaseUserId} downgraded to free. Subscription ${subscription.id} deleted.`);
}

/**
 * Handle subscription updates
 * Updates user plan based on subscription status
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
  const firebaseUserId = subscription.metadata?.firebaseUserId;

  if (!firebaseUserId) {
    console.error('No firebaseUserId in subscription metadata:', subscription.id);
    return;
  }

  const db = admin.firestore();
  const userRef = db.collection('users').doc(firebaseUserId);

  // Determine plan based on subscription status
  let plan: string;
  switch (subscription.status) {
    case 'active':
    case 'trialing':
      plan = 'premium';
      break;
    case 'past_due':
      // Keep premium but flag the issue - could send email notification
      plan = 'premium';
      console.warn(`User ${firebaseUserId} has past_due subscription ${subscription.id}`);
      break;
    case 'canceled':
    case 'unpaid':
    case 'incomplete_expired':
      plan = 'free';
      break;
    default:
      // For 'incomplete' or other states, don't change the plan yet
      console.log(`Subscription ${subscription.id} has status ${subscription.status}, no plan change`);
      return;
  }

  await userRef.update({
    plan,
    stripeSubscriptionStatus: subscription.status,
    planUpdatedAt: admin.firestore.Timestamp.now(),
  });

  console.log(`User ${firebaseUserId} subscription updated. Status: ${subscription.status}, Plan: ${plan}`);
}

/**
 * Handle failed payment for subscription renewal
 * Could be used to notify user or take action
 */
async function handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const customerId = invoice.customer as string;

  // Find user by customer ID
  const db = admin.firestore();
  const usersQuery = await db.collection('users')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();

  if (usersQuery.empty) {
    console.error('No user found for customer:', customerId);
    return;
  }

  const userDoc = usersQuery.docs[0];

  // Log the failed payment - could trigger email notification here
  console.warn(
    `Payment failed for user ${userDoc.id}. ` +
    `Invoice: ${invoice.id}, Amount: ${invoice.amount_due / 100} ${invoice.currency?.toUpperCase()}`
  );

  // Update user document to track payment failure
  await userDoc.ref.update({
    lastPaymentFailed: admin.firestore.Timestamp.now(),
    lastPaymentFailedInvoice: invoice.id,
  });
}

/**
 * Helper function to update user plan by Stripe customer ID
 * Used when Firebase user ID is not in metadata
 */
async function updateUserPlanByCustomerId(
  customerId: string,
  plan: string,
  subscriptionId: string | null
): Promise<void> {
  const db = admin.firestore();
  const usersQuery = await db.collection('users')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();

  if (usersQuery.empty) {
    console.error('No user found for Stripe customer:', customerId);
    return;
  }

  const userDoc = usersQuery.docs[0];

  const updateData: Record<string, unknown> = {
    plan,
    planUpdatedAt: admin.firestore.Timestamp.now(),
  };

  if (subscriptionId !== null) {
    updateData.stripeSubscriptionId = subscriptionId;
  } else {
    updateData.stripeSubscriptionId = null;
  }

  await userDoc.ref.update(updateData);

  console.log(`User ${userDoc.id} plan updated to ${plan} via customer lookup`);
}
