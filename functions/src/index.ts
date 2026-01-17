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

// Export placeholder for exercise generation function
// Will be implemented in functions/src/generateExercises.ts
// export { generateExercises } from './generateExercises';

// Export placeholder for Stripe checkout session function
// Will be implemented in functions/src/createCheckoutSession.ts
// export { createCheckoutSession } from './createCheckoutSession';

// Export placeholder for Stripe webhook handler
// Will be implemented in functions/src/stripeWebhooks.ts
// export { stripeWebhook } from './stripeWebhooks';
