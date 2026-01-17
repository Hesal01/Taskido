import { SchoolLevel } from './child.model';

/**
 * Available subjects for exercise generation
 */
export type Subject = 'maths' | 'francais';

/**
 * Exercise types for Mathematics
 */
export type MathsExerciseType = 'calculs' | 'problemes' | 'geometrie';

/**
 * Exercise types for French
 */
export type FrancaisExerciseType = 'conjugaison' | 'orthographe' | 'comprehension';

/**
 * All exercise types union
 */
export type ExerciseType = MathsExerciseType | FrancaisExerciseType;

/**
 * Exercise content structure returned by Claude API
 */
export interface ExerciseContent {
  /** Exercise title */
  title: string;

  /** Exercise instructions */
  instructions: string;

  /** List of exercise items/questions */
  items: ExerciseItem[];
}

/**
 * Individual exercise item
 */
export interface ExerciseItem {
  /** Question number */
  number: number;

  /** Question text */
  question: string;

  /** Optional image URL */
  imageUrl?: string;

  /** Space for answer (for layout purposes) */
  answerSpace?: 'small' | 'medium' | 'large';
}

/**
 * Answer content structure
 */
export interface AnswerContent {
  /** List of answers corresponding to exercise items */
  answers: Answer[];
}

/**
 * Individual answer
 */
export interface Answer {
  /** Question number (matches ExerciseItem.number) */
  number: number;

  /** Correct answer */
  answer: string;

  /** Optional explanation */
  explanation?: string;
}

/**
 * Fiche model matching Firestore fiches/{ficheId} document
 */
export interface Fiche {
  /** Firestore document ID */
  id?: string;

  /** User ID who created the fiche */
  userId: string;

  /** Child name for personalization */
  childName: string;

  /** School level */
  level: SchoolLevel;

  /** Subject (maths or francais) */
  subject: Subject;

  /** Exercise type */
  exerciseType: ExerciseType;

  /** Theme for personalization (e.g., dinosaures, espace) */
  theme: string;

  /** Generated exercise content */
  content: ExerciseContent;

  /** Generated answers */
  answers: AnswerContent;

  /** Creation timestamp */
  createdAt: Date;

  /** PDF storage URL (if generated) */
  pdfUrl?: string;

  /** Answer PDF storage URL (if generated) */
  answerPdfUrl?: string;
}

/**
 * Fiche generation request data
 */
export interface GenerateFicheRequest {
  childName: string;
  level: SchoolLevel;
  subject: Subject;
  exerciseType: ExerciseType;
  theme: string;
}

/**
 * Fiche list item (summary view)
 */
export interface FicheListItem {
  id: string;
  childName: string;
  level: SchoolLevel;
  subject: Subject;
  exerciseType: ExerciseType;
  theme: string;
  createdAt: Date;
}

/**
 * Subject display labels (French)
 */
export const SUBJECT_LABELS: Record<Subject, string> = {
  maths: 'Mathématiques',
  francais: 'Français'
};

/**
 * Exercise type display labels (French)
 */
export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  calculs: 'Calculs',
  problemes: 'Problèmes',
  geometrie: 'Géométrie',
  conjugaison: 'Conjugaison',
  orthographe: 'Orthographe',
  comprehension: 'Compréhension'
};

/**
 * Get available exercise types for a given subject
 */
export function getExerciseTypesForSubject(subject: Subject): ExerciseType[] {
  if (subject === 'maths') {
    return ['calculs', 'problemes', 'geometrie'];
  }
  return ['conjugaison', 'orthographe', 'comprehension'];
}
