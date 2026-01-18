/**
 * Parse Exercises Utility
 *
 * This module handles parsing and validation of Claude API responses
 * for exercise generation. It extracts JSON from potentially markdown-wrapped
 * responses and validates the structure matches the expected schema.
 */

import { HttpsError } from 'firebase-functions/v2/https';

// Type definitions for exercise content
export interface ExerciseItem {
  number: number;
  question: string;
  imageUrl?: string;
  answerSpace?: 'small' | 'medium' | 'large';
}

export interface ExerciseContent {
  title: string;
  instructions: string;
  items: ExerciseItem[];
}

export interface Answer {
  number: number;
  answer: string;
  explanation?: string;
}

export interface AnswerContent {
  answers: Answer[];
}

export interface ParsedExerciseResponse {
  content: ExerciseContent;
  answers: AnswerContent;
}

// Raw types for initial JSON parsing (before validation)
interface RawExerciseItem {
  number?: unknown;
  question?: unknown;
  imageUrl?: unknown;
  answerSpace?: unknown;
}

interface RawAnswer {
  number?: unknown;
  answer?: unknown;
  explanation?: unknown;
}

interface RawParsedResponse {
  content?: {
    title?: unknown;
    instructions?: unknown;
    items?: unknown[];
  };
  answers?: {
    answers?: unknown[];
  };
}

/**
 * Validation error class for detailed error reporting
 */
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Extracts JSON content from Claude's response
 *
 * Claude may wrap JSON in markdown code blocks, so we need to handle:
 * - Plain JSON response
 * - JSON wrapped in ```json ... ```
 * - JSON wrapped in ``` ... ```
 *
 * @param text - Raw text content from Claude
 * @returns Extracted JSON string
 */
function extractJsonFromResponse(text: string): string {
  // Try to extract from markdown code block (with or without language specifier)
  const codeBlockPatterns = [
    /```json\s*([\s\S]*?)```/,
    /```\s*([\s\S]*?)```/,
  ];

  for (const pattern of codeBlockPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const extracted = match[1].trim();
      // Verify it looks like JSON
      if (extracted.startsWith('{') || extracted.startsWith('[')) {
        return extracted;
      }
    }
  }

  // If no code block found, try to find JSON object directly
  // Look for the outermost { } pair
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');

  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    return text.substring(jsonStart, jsonEnd + 1);
  }

  // Return original text if no extraction possible
  return text.trim();
}

/**
 * Validates and normalizes an answer space value
 *
 * @param value - Raw value from parsed JSON
 * @returns Validated answer space or default 'medium'
 */
function validateAnswerSpace(
  value: unknown
): 'small' | 'medium' | 'large' {
  if (value === 'small' || value === 'medium' || value === 'large') {
    return value;
  }
  // Default to medium for unspecified or invalid values
  return 'medium';
}

/**
 * Validates a single exercise item
 *
 * @param item - Raw item from parsed JSON
 * @param index - Item index for error reporting
 * @returns Validated ExerciseItem
 */
function validateExerciseItem(
  item: RawExerciseItem,
  index: number
): ExerciseItem {
  // Question is required
  if (!item.question || typeof item.question !== 'string') {
    throw new ValidationError(
      `Exercice ${index + 1}: la question est manquante ou invalide`
    );
  }

  const question = String(item.question).trim();
  if (question.length === 0) {
    throw new ValidationError(
      `Exercice ${index + 1}: la question ne peut pas être vide`
    );
  }

  // Number defaults to index + 1 if not provided
  const number =
    typeof item.number === 'number' && !isNaN(item.number)
      ? item.number
      : index + 1;

  const validated: ExerciseItem = {
    number,
    question,
    answerSpace: validateAnswerSpace(item.answerSpace),
  };

  // Optional imageUrl
  if (item.imageUrl && typeof item.imageUrl === 'string') {
    const imageUrl = item.imageUrl.trim();
    if (imageUrl.length > 0) {
      validated.imageUrl = imageUrl;
    }
  }

  return validated;
}

/**
 * Validates a single answer
 *
 * @param ans - Raw answer from parsed JSON
 * @param index - Answer index for error reporting
 * @returns Validated Answer
 */
function validateAnswer(ans: RawAnswer, index: number): Answer {
  // Answer text is required
  if (ans.answer === undefined || ans.answer === null) {
    throw new ValidationError(
      `Réponse ${index + 1}: la réponse est manquante`
    );
  }

  const answer = String(ans.answer).trim();
  if (answer.length === 0) {
    throw new ValidationError(
      `Réponse ${index + 1}: la réponse ne peut pas être vide`
    );
  }

  // Number defaults to index + 1 if not provided
  const number =
    typeof ans.number === 'number' && !isNaN(ans.number)
      ? ans.number
      : index + 1;

  const validated: Answer = {
    number,
    answer,
  };

  // Optional explanation
  if (ans.explanation && typeof ans.explanation === 'string') {
    const explanation = ans.explanation.trim();
    if (explanation.length > 0) {
      validated.explanation = explanation;
    }
  }

  return validated;
}

/**
 * Validates that items and answers are properly paired by number
 *
 * @param items - Validated exercise items
 * @param answers - Validated answers
 */
function validateItemAnswerPairing(
  items: ExerciseItem[],
  answers: Answer[]
): void {
  const itemNumbers = new Set(items.map((i) => i.number));
  const answerNumbers = new Set(answers.map((a) => a.number));

  // Check for missing answers
  for (const itemNum of itemNumbers) {
    if (!answerNumbers.has(itemNum)) {
      throw new ValidationError(
        `Réponse manquante pour l'exercice ${itemNum}`
      );
    }
  }

  // Warn about extra answers (but don't fail - be lenient)
  // This is handled silently to not break the generation
}

/**
 * Validates the overall structure of the parsed response
 *
 * @param parsed - Raw parsed JSON object
 * @throws ValidationError if structure is invalid
 */
function validateStructure(parsed: RawParsedResponse): void {
  if (!parsed || typeof parsed !== 'object') {
    throw new ValidationError('La réponse doit être un objet JSON valide');
  }

  if (!parsed.content) {
    throw new ValidationError('La structure "content" est manquante');
  }

  if (!parsed.answers) {
    throw new ValidationError('La structure "answers" est manquante');
  }

  if (!parsed.content.title || typeof parsed.content.title !== 'string') {
    throw new ValidationError('Le titre de la fiche est manquant ou invalide');
  }

  if (!Array.isArray(parsed.content.items)) {
    throw new ValidationError(
      'La liste des exercices (items) est manquante ou invalide'
    );
  }

  if (parsed.content.items.length === 0) {
    throw new ValidationError('La fiche doit contenir au moins un exercice');
  }

  if (!Array.isArray(parsed.answers.answers)) {
    throw new ValidationError(
      'La liste des réponses est manquante ou invalide'
    );
  }

  if (parsed.answers.answers.length === 0) {
    throw new ValidationError(
      'La fiche doit contenir au moins une réponse'
    );
  }
}

/**
 * Parses and validates the response from Claude API
 *
 * This function extracts the JSON content from Claude's response,
 * validates the structure, and normalizes all fields.
 *
 * @param responseContent - Array of content blocks from Claude API
 * @returns Validated and normalized exercise content with answers
 * @throws HttpsError if parsing or validation fails
 */
export function parseExercises(
  responseContent: Array<{ type: string; text?: string }>
): ParsedExerciseResponse {
  // Extract text content from response blocks
  let textContent = '';
  for (const block of responseContent) {
    if (block.type === 'text' && block.text) {
      textContent += block.text;
    }
  }

  if (!textContent || textContent.trim().length === 0) {
    throw new HttpsError(
      'internal',
      'La réponse du service de génération est vide.'
    );
  }

  try {
    // Extract JSON from potential markdown wrapper
    const jsonStr = extractJsonFromResponse(textContent);

    // Parse JSON
    let parsed: RawParsedResponse;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (jsonError) {
      throw new ValidationError(
        'Le format JSON de la réponse est invalide'
      );
    }

    // Validate overall structure
    validateStructure(parsed);

    // Validate and normalize items
    const items: ExerciseItem[] = (parsed.content!.items as RawExerciseItem[]).map(
      (item, index) => validateExerciseItem(item as RawExerciseItem, index)
    );

    // Validate and normalize answers
    const answers: Answer[] = (parsed.answers!.answers as RawAnswer[]).map(
      (ans, index) => validateAnswer(ans as RawAnswer, index)
    );

    // Validate pairing between items and answers
    validateItemAnswerPairing(items, answers);

    // Build validated response
    return {
      content: {
        title: String(parsed.content!.title).trim(),
        instructions: parsed.content!.instructions
          ? String(parsed.content!.instructions).trim()
          : '',
        items,
      },
      answers: {
        answers,
      },
    };
  } catch (error) {
    // Handle validation errors with helpful messages
    if (error instanceof ValidationError) {
      throw new HttpsError(
        'internal',
        `Erreur de validation de la réponse: ${error.message}. ` +
          'Veuillez réessayer.'
      );
    }

    // Log unexpected errors for debugging
    if (error instanceof Error) {
      throw new HttpsError(
        'internal',
        'Impossible de traiter la réponse du service de génération. ' +
          'Veuillez réessayer.'
      );
    }

    throw new HttpsError(
      'internal',
      'Une erreur inattendue est survenue lors du traitement. ' +
        'Veuillez réessayer.'
    );
  }
}

/**
 * Validates exercise content structure without full parsing
 * Useful for checking cached or pre-generated content
 *
 * @param content - Exercise content to validate
 * @returns true if valid, false otherwise
 */
export function isValidExerciseContent(content: unknown): content is ExerciseContent {
  if (!content || typeof content !== 'object') {
    return false;
  }

  const c = content as Record<string, unknown>;

  if (typeof c.title !== 'string' || c.title.length === 0) {
    return false;
  }

  if (!Array.isArray(c.items) || c.items.length === 0) {
    return false;
  }

  // Validate each item has required fields
  for (const item of c.items) {
    if (!item || typeof item !== 'object') {
      return false;
    }
    const i = item as Record<string, unknown>;
    if (typeof i.question !== 'string' || typeof i.number !== 'number') {
      return false;
    }
  }

  return true;
}

/**
 * Validates answer content structure without full parsing
 *
 * @param answers - Answer content to validate
 * @returns true if valid, false otherwise
 */
export function isValidAnswerContent(answers: unknown): answers is AnswerContent {
  if (!answers || typeof answers !== 'object') {
    return false;
  }

  const a = answers as Record<string, unknown>;

  if (!Array.isArray(a.answers) || a.answers.length === 0) {
    return false;
  }

  // Validate each answer has required fields
  for (const ans of a.answers) {
    if (!ans || typeof ans !== 'object') {
      return false;
    }
    const answer = ans as Record<string, unknown>;
    if (typeof answer.answer !== 'string' || typeof answer.number !== 'number') {
      return false;
    }
  }

  return true;
}
