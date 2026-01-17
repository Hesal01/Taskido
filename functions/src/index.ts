/**
 * Taskido Firebase Cloud Functions
 *
 * This file exports all Cloud Functions for the Taskido application.
 * Functions are implemented using Firebase Functions v2 SDK.
 *
 * Available functions:
 * - generateExercises: Generates personalized exercises using Claude API
 * - createCheckoutSession: Creates Stripe checkout session for premium upgrades
 * - stripeWebhook: Handles Stripe webhook events for subscription management
 */

import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
admin.initializeApp();

// Export placeholder for exercise generation function
// Will be implemented in functions/src/generateExercises.ts
// export { generateExercises } from './generateExercises';

// Export placeholder for Stripe checkout session function
// Will be implemented in functions/src/createCheckoutSession.ts
// export { createCheckoutSession } from './createCheckoutSession';

// Export placeholder for Stripe webhook handler
// Will be implemented in functions/src/stripeWebhooks.ts
// export { stripeWebhook } from './stripeWebhooks';
