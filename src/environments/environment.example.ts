/**
 * Environment configuration template
 * Copy this file to environment.ts and environment.prod.ts
 * and fill in your Firebase configuration
 */
export const environment = {
  production: false,
  firebase: {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT_ID.appspot.com',
    messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
    appId: 'YOUR_APP_ID'
  },
  stripe: {
    publishableKey: 'pk_test_YOUR_STRIPE_KEY'
  }
};
