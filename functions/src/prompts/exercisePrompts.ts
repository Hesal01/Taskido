/**
 * Exercise Prompts - Prompt Engineering for Claude API
 *
 * This module contains all prompt templates and building logic for generating
 * personalized exercises using Claude API. Prompts are optimized for Belgian
 * primary school curriculum (P1-P6).
 */

// Type definitions for prompt parameters
export type Level = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
export type Subject = 'maths' | 'francais';
export type MathsExerciseType = 'calculs' | 'problemes' | 'geometrie';
export type FrancaisExerciseType = 'conjugaison' | 'orthographe' | 'comprehension';
export type ExerciseType = MathsExerciseType | FrancaisExerciseType;

/**
 * Level descriptions with age ranges for Belgian primary school
 */
const LEVEL_DESCRIPTIONS: Record<Level, string> = {
  P1: '1ère primaire (6-7 ans)',
  P2: '2ème primaire (7-8 ans)',
  P3: '3ème primaire (8-9 ans)',
  P4: '4ème primaire (9-10 ans)',
  P5: '5ème primaire (10-11 ans)',
  P6: '6ème primaire (11-12 ans)',
};

/**
 * Subject display names in French
 */
const SUBJECT_NAMES: Record<Subject, string> = {
  maths: 'Mathématiques',
  francais: 'Français',
};

/**
 * Detailed exercise type descriptions
 */
const EXERCISE_TYPE_DESCRIPTIONS: Record<ExerciseType, string> = {
  // Maths
  calculs: 'des calculs (additions, soustractions, multiplications, divisions)',
  problemes: 'des problèmes de mathématiques avec mise en situation',
  geometrie: 'des exercices de géométrie (formes, mesures, symétrie)',
  // Français
  conjugaison: 'des exercices de conjugaison',
  orthographe: "des exercices d'orthographe",
  comprehension: 'des exercices de compréhension de lecture',
};

/**
 * Curriculum guidelines per level for Maths
 * Based on Belgian primary school curriculum
 */
const MATHS_CURRICULUM: Record<Level, Record<MathsExerciseType, string>> = {
  P1: {
    calculs:
      'Additions et soustractions simples (résultats ≤ 20). Utiliser des objets concrets (doigts, jetons).',
    problemes:
      'Problèmes très simples avec une seule opération. Contextes familiers (jouets, bonbons).',
    geometrie:
      'Reconnaissance des formes de base (carré, cercle, triangle, rectangle). Notions de gauche/droite.',
  },
  P2: {
    calculs:
      'Additions et soustractions (résultats ≤ 100). Tables de 2, 5 et 10.',
    problemes:
      'Problèmes simples à une étape. Introduction aux problèmes de comparaison.',
    geometrie:
      'Formes géométriques planes. Introduction à la symétrie avec miroir.',
  },
  P3: {
    calculs:
      'Tables de multiplication (jusqu\'à 10). Additions et soustractions avec retenue (≤ 1000).',
    problemes:
      'Problèmes à une ou deux étapes. Choix de l\'opération appropriée.',
    geometrie:
      'Périmètre de figures simples. Axes de symétrie. Angles droits.',
  },
  P4: {
    calculs:
      'Multiplication de nombres à deux chiffres. Division avec reste. Fractions simples.',
    problemes:
      'Problèmes multi-étapes. Introduction aux fractions et pourcentages.',
    geometrie:
      'Aire et périmètre. Classification des triangles et quadrilatères.',
  },
  P5: {
    calculs:
      'Nombres décimaux. Fractions équivalentes. Multiplication et division de décimaux.',
    problemes:
      'Problèmes complexes avec décimaux et fractions. Proportionnalité.',
    geometrie:
      'Volumes de solides simples. Constructions à la règle et au compas.',
  },
  P6: {
    calculs:
      'Opérations sur fractions et décimaux. Nombres négatifs. Puissances.',
    problemes:
      'Problèmes de synthèse. Pourcentages et proportionnalité avancée.',
    geometrie:
      'Transformations géométriques. Théorème de Pythagore (introduction).',
  },
};

/**
 * Curriculum guidelines per level for French
 * Based on Belgian primary school curriculum
 */
const FRANCAIS_CURRICULUM: Record<Level, Record<FrancaisExerciseType, string>> =
  {
    P1: {
      conjugaison:
        'Présent des verbes être et avoir. Reconnaissance des pronoms personnels.',
      orthographe:
        "Sons simples et lettres. Mots très courants. Écriture phonétique acceptable.",
      comprehension:
        'Phrases courtes avec images. Questions simples de compréhension directe.',
    },
    P2: {
      conjugaison:
        'Présent des verbes du 1er groupe (-er). Introduction du futur proche.',
      orthographe:
        'Accord sujet-verbe simple. Pluriel des noms réguliers. Sons complexes (ou, on, an).',
      comprehension:
        'Textes courts (3-5 phrases). Questions explicites et inférences simples.',
    },
    P3: {
      conjugaison:
        'Présent de tous les groupes. Imparfait. Conjugaison des verbes fréquents.',
      orthographe:
        'Homophones simples (a/à, et/est, son/sont). Accord dans le groupe nominal.',
      comprehension:
        'Textes de 10-15 lignes. Identification des personnages et de l\'action.',
    },
    P4: {
      conjugaison:
        'Passé composé avec avoir et être. Accord du participe passé simple.',
      orthographe:
        'Homophones grammaticaux (ces/ses, ou/où). Accord des adjectifs.',
      comprehension:
        'Textes narratifs et documentaires. Inférences et vocabulaire contextuel.',
    },
    P5: {
      conjugaison:
        'Plus-que-parfait. Futur simple. Conditionnel présent.',
      orthographe:
        "Participes passés complexes. Homophones avancés. Règles d'accord.",
      comprehension:
        'Textes variés (récits, articles, poésie). Analyse de structure et intention.',
    },
    P6: {
      conjugaison:
        'Subjonctif présent. Concordance des temps. Voix passive.',
      orthographe:
        'Dictée préparée. Révision des règles principales. Exceptions courantes.',
      comprehension:
        'Textes argumentatifs et littéraires. Analyse critique et synthèse.',
    },
  };

/**
 * JSON output format template for the AI response
 */
const JSON_OUTPUT_FORMAT = `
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
\`\`\``;

/**
 * Get the appropriate curriculum guidelines for a given level, subject, and exercise type
 */
function getCurriculumGuidelines(
  level: Level,
  subject: Subject,
  exerciseType: ExerciseType
): string {
  if (subject === 'maths') {
    return MATHS_CURRICULUM[level][exerciseType as MathsExerciseType];
  }
  return FRANCAIS_CURRICULUM[level][exerciseType as FrancaisExerciseType];
}

/**
 * Get exercise count recommendation based on exercise type and level
 */
function getExerciseCount(level: Level, exerciseType: ExerciseType): string {
  // Younger levels get fewer but simpler exercises
  const levelNumber = parseInt(level.charAt(1));

  if (exerciseType === 'problemes' || exerciseType === 'comprehension') {
    // Complex exercises: fewer items
    return levelNumber <= 2 ? '4 à 5' : '5 à 6';
  }

  // Regular exercises
  return levelNumber <= 2 ? '6 à 8' : '8 à 10';
}

/**
 * Get answer space recommendation based on exercise type
 */
function getAnswerSpaceGuideline(exerciseType: ExerciseType): string {
  switch (exerciseType) {
    case 'calculs':
      return 'small (espace pour un nombre)';
    case 'problemes':
      return 'medium ou large (espace pour le calcul et la réponse)';
    case 'geometrie':
      return 'large (espace pour dessiner ou construire)';
    case 'conjugaison':
      return 'small (espace pour un mot)';
    case 'orthographe':
      return 'small à medium (selon le type d\'exercice)';
    case 'comprehension':
      return 'medium à large (espace pour des phrases)';
    default:
      return 'medium';
  }
}

/**
 * Build the complete prompt for Claude API to generate exercises
 *
 * @param level - School level (P1-P6)
 * @param subject - Subject (maths or francais)
 * @param exerciseType - Type of exercise
 * @param theme - Personalization theme chosen by user
 * @param childName - Child's first name for personalization
 * @returns Complete prompt string for Claude API
 */
export function buildPrompt(
  level: Level,
  subject: Subject,
  exerciseType: ExerciseType,
  theme: string,
  childName: string
): string {
  const levelDescription = LEVEL_DESCRIPTIONS[level];
  const subjectName = SUBJECT_NAMES[subject];
  const exerciseTypeDescription = EXERCISE_TYPE_DESCRIPTIONS[exerciseType];
  const curriculumGuidelines = getCurriculumGuidelines(
    level,
    subject,
    exerciseType
  );
  const exerciseCount = getExerciseCount(level, exerciseType);
  const answerSpaceGuideline = getAnswerSpaceGuideline(exerciseType);

  return `Tu es un enseignant belge créatif et expérimenté, spécialisé dans l'éducation primaire.
Tu dois créer une fiche d'exercices personnalisée, ludique et pédagogiquement adaptée.

## Informations sur l'élève
- **Prénom** : ${childName}
- **Niveau scolaire** : ${levelDescription} (système éducatif belge)
- **Thème de personnalisation** : ${theme}

## Paramètres de la fiche
- **Matière** : ${subjectName}
- **Type d'exercice** : ${exerciseTypeDescription}
- **Nombre d'exercices** : ${exerciseCount}

## Directives pédagogiques (CURRICULUM BELGE)
${curriculumGuidelines}

## Instructions de création

### Structure des exercices
1. Commence par des exercices simples pour mettre l'élève en confiance
2. Augmente progressivement la difficulté
3. Termine par 1-2 exercices plus stimulants (défi optionnel)
4. Intègre le thème "${theme}" de manière naturelle et amusante
5. Utilise le prénom "${childName}" dans au moins 2-3 exercices

### Qualité pédagogique
- Vocabulaire adapté à l'âge (${levelDescription})
- Consignes claires, courtes et précises
- Contextes réalistes et motivants
- Exercices variés dans leur formulation
- Progression logique de la difficulté

### Intégration du thème
- Le thème "${theme}" doit être présent dans les énoncés de manière ludique
- Évite les références trop répétitives (varie les contextes)
- Reste pédagogiquement pertinent (le thème ne doit pas distraire)

### Format des réponses
- Pour answerSpace, utilise : ${answerSpaceGuideline}
- Fournis des explications courtes mais utiles pour les parents qui corrigent
- Les réponses doivent être non ambiguës

## Format de réponse OBLIGATOIRE
Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ou après.
${JSON_OUTPUT_FORMAT}

## Critères de validation
- Le JSON doit être valide et parseable
- Tous les exercices doivent avoir un numéro, une question, et un answerSpace
- Toutes les réponses doivent correspondre aux exercices par leur numéro
- Le titre doit être attractif et mentionner le thème
- Les instructions doivent encourager l'élève

Génère maintenant la fiche d'exercices pour ${childName}.`;
}

/**
 * Build a system prompt for Claude to set the context
 * This can be used as a system message if the API supports it
 *
 * @returns System prompt string
 */
export function buildSystemPrompt(): string {
  return `Tu es un assistant pédagogique expert en création de fiches d'exercices pour l'école primaire belge.
Tu génères des exercices personnalisés, adaptés au niveau scolaire et enrichis par des thèmes ludiques.
Tu réponds toujours en JSON valide, sans texte supplémentaire.
Tu suis strictement le curriculum belge pour chaque niveau (P1 à P6).`;
}

/**
 * Validate that the exercise type is valid for the given subject
 *
 * @param subject - Subject (maths or francais)
 * @param exerciseType - Type of exercise to validate
 * @returns true if valid, false otherwise
 */
export function isValidExerciseType(
  subject: Subject,
  exerciseType: string
): exerciseType is ExerciseType {
  const mathsTypes: MathsExerciseType[] = ['calculs', 'problemes', 'geometrie'];
  const francaisTypes: FrancaisExerciseType[] = [
    'conjugaison',
    'orthographe',
    'comprehension',
  ];

  if (subject === 'maths') {
    return mathsTypes.includes(exerciseType as MathsExerciseType);
  }
  return francaisTypes.includes(exerciseType as FrancaisExerciseType);
}

/**
 * Get all valid exercise types for a given subject
 *
 * @param subject - Subject (maths or francais)
 * @returns Array of valid exercise types
 */
export function getValidExerciseTypes(subject: Subject): ExerciseType[] {
  if (subject === 'maths') {
    return ['calculs', 'problemes', 'geometrie'];
  }
  return ['conjugaison', 'orthographe', 'comprehension'];
}
