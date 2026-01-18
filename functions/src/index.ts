/**
 * Taskido Firebase Cloud Functions
 *
 * This file exports all Cloud Functions for the Taskido application.
 * Functions are implemented using Firebase Functions v2 SDK.
 *
 * Available functions:
 * - helloWorld: Health check endpoint to verify emulator setup
 * - generateExercises: Generates personalized exercises using Claude API
 * - createCheckoutSession: Creates Stripe checkout session for premium upgrades
 * - stripeWebhook: Handles Stripe webhook events for subscription management
 * - cancelSubscription: Cancels user subscription (immediate or at period end)
 * - reactivateSubscription: Reactivates a pending cancellation
 * - createCustomerPortalSession: Creates Stripe portal for self-service management
 * - upgradeSubscription: Upgrades/changes subscription plan
 * - getSubscriptionStatus: Gets current subscription status from Stripe
 * - resetMonthlyFicheCounter: Scheduled task to reset fiche counters on 1st of month
 * - seedThemes: Seeds the themes collection with predefined themes (admin only)
 * - getThemes: Returns all active themes from the database
 */

import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';

// Initialize Firebase Admin SDK
admin.initializeApp();

/**
 * Hello World - Health check endpoint
 *
 * Simple function to verify Firebase Functions emulator is working correctly.
 * Can be called at: http://localhost:5001/{project-id}/{region}/helloWorld
 */
export const helloWorld = onRequest((request, response) => {
  response.json({
    message: 'Hello from Taskido!',
    timestamp: new Date().toISOString(),
    status: 'ok',
  });
});

// Export exercise generation function
export { generateExercises } from './generateExercises';

// Export Stripe checkout session function
export { createCheckoutSession } from './createCheckoutSession';

// Export Stripe webhook handler
export { stripeWebhook } from './stripeWebhooks';

// Export subscription management functions
export {
  cancelSubscription,
  reactivateSubscription,
  createCustomerPortalSession,
  upgradeSubscription,
  getSubscriptionStatus,
} from './manageSubscription';

// Export scheduled tasks
export { resetMonthlyFicheCounter } from './scheduledTasks';

// Export theme management functions
export { seedThemes, getThemes } from './seedThemes';
