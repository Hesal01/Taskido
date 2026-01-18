# Taskido Deployment Guide

This guide covers deploying Taskido to Firebase Hosting.

## Prerequisites

1. **Firebase CLI** installed: `npm install -g firebase-tools`
2. **Firebase Project** created in Firebase Console
3. **Blaze Plan** enabled (required for Cloud Functions)
4. **API Keys** obtained:
   - Claude API key from [Anthropic Console](https://console.anthropic.com/)
   - Stripe keys from [Stripe Dashboard](https://dashboard.stripe.com/)

## Configuration

### 1. Environment Files

Update `src/environments/environment.prod.ts` with your Firebase config:

```typescript
export const environment = {
  production: true,
  firebase: {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT_ID.appspot.com',
    messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
    appId: 'YOUR_APP_ID'
  },
  stripe: {
    publishableKey: 'pk_live_YOUR_STRIPE_KEY'
  }
};
```

### 2. Firebase Project

Update `.firebaserc` with your project ID:

```json
{
  "projects": {
    "default": "your-project-id"
  }
}
```

### 3. Cloud Functions Secrets

Set the required secrets:

```bash
firebase functions:secrets:set CLAUDE_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
```

## Build & Deploy

### Full Deployment

```bash
# Install dependencies
npm install
npm install --prefix functions

# Build Angular production bundle
ng build --configuration production

# Build Cloud Functions
npm run build --prefix functions

# Deploy everything
firebase deploy
```

### Partial Deployment

```bash
# Frontend only
firebase deploy --only hosting

# Cloud Functions only
firebase deploy --only functions

# Security rules only
firebase deploy --only firestore
firebase deploy --only storage
```

## Verify Deployment

### 1. Firebase Console Checks

- **Hosting**: Verify deployment timestamp and live URL
- **Functions**: All 7 functions should be deployed:
  - `generateExercises`
  - `createCheckoutSession`
  - `stripeWebhook`
  - `manageSubscription`
  - `resetMonthlyFicheCounters`
  - `seedThemes`
  - `helloWorld`
- **Firestore**: Security rules published
- **Storage**: Storage rules published

### 2. Production URL Tests

Visit `https://YOUR_PROJECT_ID.web.app` and verify:

- [ ] Landing page loads with hero section
- [ ] Login/Register forms work
- [ ] Dashboard loads after authentication
- [ ] Exercise generator form is functional
- [ ] PDF generation works
- [ ] Stripe checkout redirects properly

## Stripe Webhook Configuration

After deployment, configure the Stripe webhook:

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://europe-west1-YOUR_PROJECT_ID.cloudfunctions.net/stripeWebhook`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.deleted`
   - `customer.subscription.updated`
   - `invoice.payment_failed`
4. Copy the webhook signing secret to Firebase secrets

## Troubleshooting

### Build Errors

```bash
# Clear Angular cache
rm -rf .angular/cache

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Functions Deployment Errors

```bash
# Check function logs
firebase functions:log

# Verify Node.js version (should be 20)
node --version
```

### Authentication Issues

1. Enable Email/Password and Google providers in Firebase Console
2. Add authorized domains in Firebase Console > Authentication > Settings

## Production Checklist

- [ ] Environment variables configured
- [ ] Firebase secrets set
- [ ] Stripe products/prices created
- [ ] Stripe webhook configured
- [ ] Email templates customized (if using Firebase Auth emails)
- [ ] Custom domain configured (optional)
- [ ] Analytics enabled (optional)
