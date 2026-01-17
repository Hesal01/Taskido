import { inject, Injectable, signal, computed } from '@angular/core';
import {
  Auth,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  User as FirebaseUser,
  UserCredential
} from '@angular/fire/auth';
import { Observable, from, map } from 'rxjs';

/**
 * Authentication service for Firebase Auth integration
 * Provides methods for user authentication (login, register, logout, password reset)
 * Uses signals for reactive state management
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private googleProvider = new GoogleAuthProvider();

  /** Current authenticated Firebase user (signal) */
  private currentUserSignal = signal<FirebaseUser | null>(null);

  /** Loading state for auth operations */
  private loadingSignal = signal<boolean>(true);

  /** Error message from last auth operation */
  private errorSignal = signal<string | null>(null);

  /** Public computed signals */
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);
  readonly userId = computed(() => this.currentUserSignal()?.uid ?? null);
  readonly userEmail = computed(() => this.currentUserSignal()?.email ?? null);
  readonly userDisplayName = computed(() => this.currentUserSignal()?.displayName ?? null);

  /** Observable for auth state changes (RxJS interop) */
  readonly authState$: Observable<FirebaseUser | null> = authState(this.auth);

  constructor() {
    // Subscribe to auth state changes and update signal
    this.authState$.subscribe({
      next: (user) => {
        this.currentUserSignal.set(user);
        this.loadingSignal.set(false);
      },
      error: (err) => {
        this.errorSignal.set(this.getErrorMessage(err));
        this.loadingSignal.set(false);
      }
    });
  }

  /**
   * Sign in with email and password
   * @param email User email address
   * @param password User password
   * @returns Promise with UserCredential
   */
  async signInWithEmailAndPassword(email: string, password: string): Promise<UserCredential> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const credential = await signInWithEmailAndPassword(this.auth, email, password);
      return credential;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Create a new user account with email and password
   * @param email User email address
   * @param password User password
   * @param displayName Optional display name for the user
   * @returns Promise with UserCredential
   */
  async createUserWithEmailAndPassword(
    email: string,
    password: string,
    displayName?: string
  ): Promise<UserCredential> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const credential = await createUserWithEmailAndPassword(this.auth, email, password);

      // Update profile with display name if provided
      if (displayName && credential.user) {
        await updateProfile(credential.user, { displayName });
        // Refresh the user signal to reflect the updated profile
        this.currentUserSignal.set({ ...credential.user });
      }

      return credential;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Sign in with Google OAuth provider
   * @returns Promise with UserCredential
   */
  async signInWithGoogle(): Promise<UserCredential> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const credential = await signInWithPopup(this.auth, this.googleProvider);
      return credential;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Sign out the current user
   */
  async signOut(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await signOut(this.auth);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Send password reset email
   * @param email User email address
   */
  async sendPasswordResetEmail(email: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Update the current user's profile
   * @param profile Profile data to update
   */
  async updateUserProfile(profile: { displayName?: string; photoURL?: string }): Promise<void> {
    const user = this.currentUserSignal();
    if (!user) {
      throw new Error('No authenticated user');
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      await updateProfile(user, profile);
      // Refresh the user signal to reflect the updated profile
      this.currentUserSignal.set({ ...user });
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
   * Get the current user's ID token for API calls
   * @returns Promise with ID token string or null
   */
  async getIdToken(): Promise<string | null> {
    const user = this.currentUserSignal();
    if (!user) {
      return null;
    }
    return user.getIdToken();
  }

  /**
   * Convert Firebase auth errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = (error as { code: string }).code;
      switch (code) {
        case 'auth/email-already-in-use':
          return 'Cette adresse email est déjà utilisée.';
        case 'auth/invalid-email':
          return 'Adresse email invalide.';
        case 'auth/operation-not-allowed':
          return 'Opération non autorisée.';
        case 'auth/weak-password':
          return 'Le mot de passe doit contenir au moins 6 caractères.';
        case 'auth/user-disabled':
          return 'Ce compte a été désactivé.';
        case 'auth/user-not-found':
          return 'Aucun compte trouvé avec cette adresse email.';
        case 'auth/wrong-password':
          return 'Mot de passe incorrect.';
        case 'auth/invalid-credential':
          return 'Email ou mot de passe incorrect.';
        case 'auth/too-many-requests':
          return 'Trop de tentatives. Veuillez réessayer plus tard.';
        case 'auth/popup-closed-by-user':
          return 'Connexion annulée.';
        case 'auth/network-request-failed':
          return 'Erreur de connexion. Vérifiez votre connexion internet.';
        default:
          return 'Une erreur est survenue. Veuillez réessayer.';
      }
    }
    return 'Une erreur inattendue est survenue.';
  }
}
