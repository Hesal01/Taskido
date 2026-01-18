import { inject, Injectable, signal } from '@angular/core';
import { Functions, httpsCallable, HttpsCallableResult } from '@angular/fire/functions';
import {
  GenerateFicheRequest,
  Fiche,
  ExerciseContent,
  AnswerContent
} from '@core/models';

/**
 * Response from the generateExercises Cloud Function
 */
export interface GenerateExercisesResponse {
  /** Generated exercise content */
  content: ExerciseContent;

  /** Generated answers */
  answers: AnswerContent;

  /** Created fiche document ID */
  ficheId: string;
}

/**
 * Generic Cloud Function error response
 */
export interface CloudFunctionError {
  code: string;
  message: string;
  details?: unknown;
}

/**
 * API service for Cloud Functions calls
 * Provides type-safe methods to call Firebase Cloud Functions
 * Uses signals for reactive state management
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private functions = inject(Functions);

  /** Loading state for API operations */
  private loadingSignal = signal<boolean>(false);

  /** Error message from last API operation */
  private errorSignal = signal<string | null>(null);

  /** Public readonly signals */
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  /**
   * Generate exercises using Claude AI via Cloud Function
   * @param request Exercise generation request parameters
   * @returns Promise with generated content and fiche ID
   */
  async generateExercises(request: GenerateFicheRequest): Promise<GenerateExercisesResponse> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const generateExercisesCallable = httpsCallable<GenerateFicheRequest, GenerateExercisesResponse>(
        this.functions,
        'generateExercises'
      );

      const result: HttpsCallableResult<GenerateExercisesResponse> = await generateExercisesCallable(request);
      return result.data;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Create a Stripe checkout session for premium subscription
   * @param priceId Stripe price ID for the subscription
   * @returns Promise with checkout session ID
   */
  async createCheckoutSession(priceId: string): Promise<{ sessionId: string }> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const createCheckoutSessionCallable = httpsCallable<{ priceId: string }, { sessionId: string }>(
        this.functions,
        'createCheckoutSession'
      );

      const result = await createCheckoutSessionCallable({ priceId });
      return result.data;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Create a Stripe customer portal session for subscription management
   * @returns Promise with portal session URL
   */
  async createPortalSession(): Promise<{ url: string }> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const createPortalSessionCallable = httpsCallable<void, { url: string }>(
        this.functions,
        'createPortalSession'
      );

      const result = await createPortalSessionCallable();
      return result.data;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Generic method to call any Cloud Function
   * Use this for functions not yet wrapped with specific methods
   * @param functionName Name of the Cloud Function to call
   * @param data Optional data to send to the function
   * @returns Promise with the function response
   */
  async callFunction<TRequest, TResponse>(
    functionName: string,
    data?: TRequest
  ): Promise<TResponse> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const callable = httpsCallable<TRequest, TResponse>(
        this.functions,
        functionName
      );

      const result = await callable(data as TRequest);
      return result.data;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Clear any existing error
   */
  clearError(): void {
    this.errorSignal.set(null);
  }

  /**
   * Convert Firebase Functions errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object') {
      // Firebase Functions error structure
      if ('code' in error) {
        const code = (error as { code: string }).code;

        // Extract the error code without the 'functions/' prefix
        const errorCode = code.replace('functions/', '');

        switch (errorCode) {
          case 'unauthenticated':
            return 'Vous devez être connecté pour effectuer cette action.';
          case 'permission-denied':
            return 'Vous n\'avez pas la permission d\'effectuer cette action.';
          case 'not-found':
            return 'La ressource demandée n\'a pas été trouvée.';
          case 'already-exists':
            return 'Cette ressource existe déjà.';
          case 'resource-exhausted':
            return 'Vous avez atteint la limite de fiches pour ce mois. Passez à Premium pour un accès illimité.';
          case 'failed-precondition':
            return 'Action non autorisée dans l\'état actuel.';
          case 'aborted':
            return 'L\'opération a été annulée.';
          case 'out-of-range':
            return 'Les paramètres sont hors limites.';
          case 'unimplemented':
            return 'Cette fonctionnalité n\'est pas encore disponible.';
          case 'internal':
            return 'Une erreur interne est survenue. Veuillez réessayer.';
          case 'unavailable':
            return 'Le service est temporairement indisponible. Veuillez réessayer.';
          case 'data-loss':
            return 'Une erreur de données est survenue.';
          case 'invalid-argument':
            return 'Les paramètres fournis sont invalides.';
          case 'deadline-exceeded':
            return 'La requête a pris trop de temps. Veuillez réessayer.';
          case 'cancelled':
            return 'L\'opération a été annulée.';
          default:
            // Check for custom error message
            if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
              return (error as { message: string }).message;
            }
            return 'Une erreur est survenue. Veuillez réessayer.';
        }
      }

      // Check for error message property
      if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
        const message = (error as { message: string }).message;
        // Return the message if it's user-friendly (not technical)
        if (!message.includes('Error:') && !message.includes('Exception')) {
          return message;
        }
      }
    }

    return 'Une erreur inattendue est survenue.';
  }
}
