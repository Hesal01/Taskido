/**
 * Generate Exercises Cloud Function
 *
 * This function generates personalized exercises using Claude API.
 * It validates authentication, checks fiche limits for free users,
 * calls Claude API, stores the result in Firestore, and returns the generated fiche.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import Anthropic from '@anthropic-ai/sdk';
import { buildPrompt, type Level, type Subject, type ExerciseType } from './prompts/exercisePrompts';
import {
  parseExercises,
  type ExerciseContent,
  type AnswerContent,
} from './utils/parseExercises';

// Define secret for Claude API key
const claudeApiKey = defineSecret('CLAUDE_API_KEY');

// Type definitions for request/response
interface GenerateExercisesRequest {
  childName: string;
  level: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
  subject: 'maths' | 'francais';
  exerciseType: string;
  theme: string;
}

interface GeneratedFiche {
  ficheId: string;
  userId: string;
  childName: string;
  level: string;
  subject: string;
  exerciseType: string;
  theme: string;
  content: ExerciseContent;
  answers: AnswerContent;
  createdAt: admin.firestore.Timestamp;
}

// Constants for fiche limits
const FREE_MONTHLY_LIMIT = 5;

/**
 * Checks if the counter should be reset based on the last reset date
 * Returns true if we're in a different month than the last reset
 */
function shouldResetCounter(lastResetDate: admin.firestore.Timestamp | Date | undefined): boolean {
  if (!lastResetDate) {
    // No reset date means counter was never reset, don't auto-reset
    return false;
  }

  const now = new Date();
  const lastReset = lastResetDate instanceof Date
    ? lastResetDate
    : lastResetDate.toDate();

  // Check if we're in a different month or year
  return now.getMonth() !== lastReset.getMonth() ||
         now.getFullYear() !== lastReset.getFullYear();
}

/**
 * Generate Exercises - Main Cloud Function
 *
 * Generates personalized exercises using Claude API for Belgian primary school levels.
 * Validates user authentication, enforces freemium limits, and stores results.
 */
export const generateExercises = onCall(
  {
    secrets: [claudeApiKey],
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 60,
  },
  async (request): Promise<GeneratedFiche> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour générer des exercices.'
      );
    }

    const userId = request.auth.uid;
    const db = admin.firestore();

    // Validate request data
    const data = request.data as GenerateExercisesRequest;
    validateRequestData(data);

    // Get user document to check plan and fiche count
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Profil utilisateur non trouvé. Veuillez vous reconnecter.'
      );
    }

    const userData = userDoc.data()!;
    const userPlan = userData.plan || 'free';
    let ficheCount = userData.ficheCount || 0;
    const lastResetDate = userData.lastResetDate;

    // Check if monthly reset is needed (handles edge case when user generates
    // before the scheduled monthly reset runs)
    if (userPlan === 'free' && shouldResetCounter(lastResetDate)) {
      // Reset counter for this user - will be persisted in the transaction below
      ficheCount = 0;
    }

    // Check fiche limit for free users
    if (userPlan === 'free' && ficheCount >= FREE_MONTHLY_LIMIT) {
      throw new HttpsError(
        'resource-exhausted',
        `Vous avez atteint la limite de ${FREE_MONTHLY_LIMIT} fiches par mois. ` +
          'Passez à Premium pour générer des fiches illimitées !'
      );
    }

    // Build prompt for Claude (exerciseType is validated above)
    const prompt = buildPrompt(
      data.level as Level,
      data.subject as Subject,
      data.exerciseType as ExerciseType,
      data.theme,
      data.childName
    );

    // Initialize Anthropic client
    const anthropic = new Anthropic({
      apiKey: claudeApiKey.value(),
    });

    try {
      // Call Claude API
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      // Parse and validate Claude's response
      const parsedContent = parseExercises(response.content);

      // Create fiche document
      const ficheRef = db.collection('fiches').doc();
      const ficheData: Omit<GeneratedFiche, 'id'> = {
        userId,
        childName: data.childName,
        level: data.level,
        subject: data.subject,
        exerciseType: data.exerciseType,
        theme: data.theme,
        content: parsedContent.content,
        answers: parsedContent.answers,
        createdAt: admin.firestore.Timestamp.now(),
      };

      // Use a transaction to ensure atomic update
      await db.runTransaction(async (transaction) => {
        // Re-read user document in transaction
        const userDocTx = await transaction.get(userRef);
        const txUserData = userDocTx.data();
        const currentFicheCount = txUserData?.ficheCount || 0;
        const txLastResetDate = txUserData?.lastResetDate;

        // Check if monthly reset is needed in transaction context
        const needsReset = userPlan === 'free' && shouldResetCounter(txLastResetDate);
        const effectiveCount = needsReset ? 0 : currentFicheCount;

        // Double-check limit in transaction for race condition safety
        if (userPlan === 'free' && effectiveCount >= FREE_MONTHLY_LIMIT) {
          throw new HttpsError(
            'resource-exhausted',
            `Limite de ${FREE_MONTHLY_LIMIT} fiches atteinte.`
          );
        }

        // Build update object
        const userUpdate: Record<string, unknown> = {};

        if (needsReset) {
          // Reset counter and update lastResetDate
          userUpdate.ficheCount = 1; // Start fresh with this fiche
          userUpdate.lastResetDate = admin.firestore.Timestamp.now();
        } else {
          // Just increment the counter
          userUpdate.ficheCount = admin.firestore.FieldValue.increment(1);
        }

        // Save fiche and update user
        transaction.set(ficheRef, ficheData);
        transaction.update(userRef, userUpdate);
      });

      // Return the generated fiche
      return {
        ficheId: ficheRef.id,
        ...ficheData,
      };
    } catch (err) {
      // Handle Anthropic-specific errors
      if (err instanceof Anthropic.APIError) {
        console.error('Claude API Error:', err.status, err.message);

        if (err.status === 429) {
          throw new HttpsError(
            'resource-exhausted',
            'Le service de génération est temporairement surchargé. ' +
              'Veuillez réessayer dans quelques instants.'
          );
        }

        if (err.status === 401 || err.status === 403) {
          console.error('Claude API authentication failed');
          throw new HttpsError(
            'internal',
            'Erreur de configuration du service. Contactez le support.'
          );
        }

        throw new HttpsError(
          'unavailable',
          'Le service de génération est temporairement indisponible. ' +
            'Veuillez réessayer plus tard.'
        );
      }

      // Re-throw HttpsErrors as-is
      if (err instanceof HttpsError) {
        throw err;
      }

      // Log unexpected errors
      console.error('Unexpected error in generateExercises:', err);
      throw new HttpsError(
        'internal',
        'Une erreur inattendue est survenue. Veuillez réessayer.'
      );
    }
  }
);

/**
 * Validates the request data for exercise generation
 */
function validateRequestData(data: GenerateExercisesRequest): void {
  if (!data) {
    throw new HttpsError('invalid-argument', 'Données de requête manquantes.');
  }

  const { childName, level, subject, exerciseType, theme } = data;

  if (!childName || typeof childName !== 'string' || childName.trim().length < 2) {
    throw new HttpsError(
      'invalid-argument',
      'Le prénom de l\'enfant est requis (minimum 2 caractères).'
    );
  }

  const validLevels = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
  if (!level || !validLevels.includes(level)) {
    throw new HttpsError(
      'invalid-argument',
      `Niveau scolaire invalide. Valeurs acceptées : ${validLevels.join(', ')}`
    );
  }

  const validSubjects = ['maths', 'francais'];
  if (!subject || !validSubjects.includes(subject)) {
    throw new HttpsError(
      'invalid-argument',
      `Matière invalide. Valeurs acceptées : ${validSubjects.join(', ')}`
    );
  }

  const mathsTypes = ['calculs', 'problemes', 'geometrie'];
  const francaisTypes = ['conjugaison', 'orthographe', 'comprehension'];
  const validTypes = subject === 'maths' ? mathsTypes : francaisTypes;

  if (!exerciseType || !validTypes.includes(exerciseType)) {
    throw new HttpsError(
      'invalid-argument',
      `Type d'exercice invalide pour ${subject}. ` +
        `Valeurs acceptées : ${validTypes.join(', ')}`
    );
  }

  if (!theme || typeof theme !== 'string' || theme.trim().length < 2) {
    throw new HttpsError(
      'invalid-argument',
      'Le thème est requis (minimum 2 caractères).'
    );
  }
}

// Note: buildPrompt is imported from './prompts/exercisePrompts'
// Note: parseExercises is imported from './utils/parseExercises'
