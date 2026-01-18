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

interface ExerciseItem {
  number: number;
  question: string;
  imageUrl?: string;
  answerSpace?: 'small' | 'medium' | 'large';
}

interface ExerciseContent {
  title: string;
  instructions: string;
  items: ExerciseItem[];
}

interface Answer {
  number: number;
  answer: string;
  explanation?: string;
}

interface AnswerContent {
  answers: Answer[];
}

interface GeneratedFiche {
  id: string;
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
    const ficheCount = userData.ficheCount || 0;

    // Check fiche limit for free users
    if (userPlan === 'free' && ficheCount >= FREE_MONTHLY_LIMIT) {
      throw new HttpsError(
        'resource-exhausted',
        `Vous avez atteint la limite de ${FREE_MONTHLY_LIMIT} fiches par mois. ` +
          'Passez à Premium pour générer des fiches illimitées !'
      );
    }

    // Build prompt for Claude
    const prompt = buildPrompt(
      data.level,
      data.subject,
      data.exerciseType,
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

      // Parse Claude's response
      const parsedContent = parseExerciseResponse(response.content);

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
        const currentFicheCount = userDocTx.data()?.ficheCount || 0;

        // Double-check limit in transaction for race condition safety
        if (userPlan === 'free' && currentFicheCount >= FREE_MONTHLY_LIMIT) {
          throw new HttpsError(
            'resource-exhausted',
            `Limite de ${FREE_MONTHLY_LIMIT} fiches atteinte.`
          );
        }

        // Save fiche and increment counter
        transaction.set(ficheRef, ficheData);
        transaction.update(userRef, {
          ficheCount: admin.firestore.FieldValue.increment(1),
        });
      });

      // Return the generated fiche
      return {
        id: ficheRef.id,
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

/**
 * Builds the prompt for Claude API to generate exercises
 */
function buildPrompt(
  level: string,
  subject: string,
  exerciseType: string,
  theme: string,
  childName: string
): string {
  const levelDescriptions: Record<string, string> = {
    P1: '1ère primaire (6-7 ans)',
    P2: '2ème primaire (7-8 ans)',
    P3: '3ème primaire (8-9 ans)',
    P4: '4ème primaire (9-10 ans)',
    P5: '5ème primaire (10-11 ans)',
    P6: '6ème primaire (11-12 ans)',
  };

  const subjectNames: Record<string, string> = {
    maths: 'Mathématiques',
    francais: 'Français',
  };

  const exerciseTypeDescriptions: Record<string, string> = {
    // Maths
    calculs: 'des calculs (additions, soustractions, multiplications, divisions)',
    problemes: 'des problèmes de mathématiques avec mise en situation',
    geometrie: 'des exercices de géométrie (formes, mesures, symétrie)',
    // Français
    conjugaison: 'des exercices de conjugaison',
    orthographe: 'des exercices d\'orthographe',
    comprehension: 'des exercices de compréhension de lecture',
  };

  return `Tu es un enseignant belge créatif spécialisé dans l'éducation primaire.

Génère une fiche d'exercices pour un enfant nommé ${childName}.

## Paramètres
- **Niveau scolaire** : ${levelDescriptions[level] || level} (système belge)
- **Matière** : ${subjectNames[subject] || subject}
- **Type d'exercice** : ${exerciseTypeDescriptions[exerciseType] || exerciseType}
- **Thème de personnalisation** : ${theme}

## Instructions
1. Crée 6 à 8 exercices adaptés au niveau ${level}
2. Intègre le thème "${theme}" de manière ludique dans les énoncés
3. Utilise le prénom "${childName}" dans certains exercices pour personnaliser
4. Adapte la difficulté au niveau scolaire belge
5. Les exercices doivent être clairs et bien structurés

## Format de réponse
Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ou après, au format suivant :

\`\`\`json
{
  "content": {
    "title": "Titre de la fiche",
    "instructions": "Instructions générales pour l'élève",
    "items": [
      {
        "number": 1,
        "question": "Texte de l'exercice 1",
        "answerSpace": "small|medium|large"
      }
    ]
  },
  "answers": {
    "answers": [
      {
        "number": 1,
        "answer": "Réponse correcte",
        "explanation": "Explication optionnelle"
      }
    ]
  }
}
\`\`\`

## Critères de qualité
- Exercices variés et progressifs en difficulté
- Vocabulaire adapté à l'âge
- Consignes claires et précises
- Thème intégré de manière naturelle et amusante
- Pour les problèmes : contextes réalistes et situations de la vie quotidienne

Génère maintenant la fiche d'exercices.`;
}

/**
 * Parses the response from Claude API
 */
function parseExerciseResponse(
  content: Anthropic.ContentBlock[]
): { content: ExerciseContent; answers: AnswerContent } {
  // Extract text content from response
  let textContent = '';
  for (const block of content) {
    if (block.type === 'text') {
      textContent += block.text;
    }
  }

  if (!textContent) {
    throw new HttpsError(
      'internal',
      'La réponse du service de génération est vide.'
    );
  }

  try {
    // Try to extract JSON from the response
    // Claude might wrap it in markdown code blocks
    let jsonStr = textContent;

    // Remove markdown code block if present
    const jsonMatch = textContent.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    // Parse JSON
    const parsed = JSON.parse(jsonStr);

    // Validate structure
    if (!parsed.content || !parsed.answers) {
      throw new Error('Structure JSON invalide');
    }

    if (!parsed.content.title || !parsed.content.items || !Array.isArray(parsed.content.items)) {
      throw new Error('Structure du contenu invalide');
    }

    if (!parsed.answers.answers || !Array.isArray(parsed.answers.answers)) {
      throw new Error('Structure des réponses invalide');
    }

    // Validate and normalize items
    const items: ExerciseItem[] = parsed.content.items.map(
      (item: Record<string, unknown>, index: number) => ({
        number: item.number ?? index + 1,
        question: String(item.question || ''),
        imageUrl: item.imageUrl ? String(item.imageUrl) : undefined,
        answerSpace: validateAnswerSpace(item.answerSpace),
      })
    );

    // Validate and normalize answers
    const answers: Answer[] = parsed.answers.answers.map(
      (ans: Record<string, unknown>, index: number) => ({
        number: ans.number ?? index + 1,
        answer: String(ans.answer || ''),
        explanation: ans.explanation ? String(ans.explanation) : undefined,
      })
    );

    return {
      content: {
        title: String(parsed.content.title),
        instructions: String(parsed.content.instructions || ''),
        items,
      },
      answers: {
        answers,
      },
    };
  } catch (parseError) {
    console.error('Failed to parse Claude response:', parseError);
    console.error('Raw response:', textContent.substring(0, 500));

    throw new HttpsError(
      'internal',
      'Impossible de traiter la réponse du service de génération. ' +
        'Veuillez réessayer.'
    );
  }
}

/**
 * Validates and normalizes answer space value
 */
function validateAnswerSpace(
  value: unknown
): 'small' | 'medium' | 'large' | undefined {
  if (value === 'small' || value === 'medium' || value === 'large') {
    return value;
  }
  return 'medium'; // Default
}
