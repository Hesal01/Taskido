import { inject, Injectable, signal, computed } from '@angular/core';
import {
  Firestore,
  doc,
  docData,
  collection,
  collectionData,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  Timestamp,
  query,
  orderBy
} from '@angular/fire/firestore';
import { Observable, of, switchMap, map, catchError } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from './auth.service';
import {
  User,
  CreateUserData,
  UpdateUserData,
  Child,
  CreateChildData,
  UpdateChildData
} from '@core/models';

/** Maximum fiches per month for free plan users */
const FREE_PLAN_FICHE_LIMIT = 5;

/**
 * User service for Firestore user data management
 * Handles user profiles, children subcollection, and fiche limits
 * Uses signals for reactive state management
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  /** Loading state for user operations */
  private loadingSignal = signal<boolean>(true);

  /** Error message from last user operation */
  private errorSignal = signal<string | null>(null);

  /** Public computed signals */
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  /** Observable for current user document */
  readonly userData$: Observable<User | null> = this.authService.authState$.pipe(
    switchMap((firebaseUser) => {
      if (!firebaseUser) {
        this.loadingSignal.set(false);
        return of(null);
      }

      const userDocRef = doc(this.firestore, `users/${firebaseUser.uid}`);
      return docData(userDocRef, { idField: 'id' }).pipe(
        map((data) => {
          this.loadingSignal.set(false);
          if (!data) {
            return null;
          }
          return this.convertTimestamps(data) as User;
        }),
        catchError((err) => {
          this.errorSignal.set(this.getErrorMessage(err));
          this.loadingSignal.set(false);
          return of(null);
        })
      );
    })
  );

  /** Current user data as signal */
  readonly currentUserData = toSignal(this.userData$, { initialValue: null });

  /** User's children list as observable */
  readonly children$: Observable<Child[]> = this.authService.authState$.pipe(
    switchMap((firebaseUser) => {
      if (!firebaseUser) {
        return of([]);
      }

      const childrenRef = collection(this.firestore, `users/${firebaseUser.uid}/children`);
      const childrenQuery = query(childrenRef, orderBy('createdAt', 'desc'));

      return collectionData(childrenQuery, { idField: 'id' }).pipe(
        map((children) =>
          children.map((child) => this.convertTimestamps(child) as Child)
        ),
        catchError((err) => {
          this.errorSignal.set(this.getErrorMessage(err));
          return of([]);
        })
      );
    })
  );

  /** User's children as signal */
  readonly children = toSignal(this.children$, { initialValue: [] });

  /** Current user plan */
  readonly userPlan = computed(() => this.currentUserData()?.plan ?? 'free');

  /** Current fiche count this month */
  readonly ficheCount = computed(() => this.currentUserData()?.ficheCount ?? 0);

  /** Remaining fiches for free plan users */
  readonly remainingFiches = computed(() => {
    const user = this.currentUserData();
    if (!user) return 0;
    if (user.plan !== 'free') return Infinity;
    return Math.max(0, FREE_PLAN_FICHE_LIMIT - user.ficheCount);
  });

  /** Whether user can generate more fiches */
  readonly canGenerateFiche = computed(() => {
    const user = this.currentUserData();
    if (!user) return false;
    if (user.plan !== 'free') return true;
    return user.ficheCount < FREE_PLAN_FICHE_LIMIT;
  });

  /** Whether user is on premium plan */
  readonly isPremium = computed(() => {
    const plan = this.userPlan();
    return plan === 'premium' || plan === 'education' || plan === 'school';
  });

  /**
   * Create a new user document in Firestore
   * Called after Firebase Auth registration
   * Only creates if document doesn't already exist (safe for Google OAuth)
   * @param userId Firebase Auth UID
   * @param userData User creation data
   */
  async createUserDocument(userId: string, userData: CreateUserData): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const userDocRef = doc(this.firestore, `users/${userId}`);

      // Check if document already exists (for returning Google users)
      const existingDoc = await getDoc(userDocRef);
      if (existingDoc.exists()) {
        // Document already exists, don't overwrite
        return;
      }

      const userDocument: Omit<User, 'id'> = {
        email: userData.email,
        displayName: userData.displayName,
        plan: userData.plan ?? 'free',
        ficheCount: 0,
        createdAt: new Date(),
        lastResetDate: new Date()
      };

      await setDoc(userDocRef, {
        ...userDocument,
        createdAt: serverTimestamp(),
        lastResetDate: serverTimestamp()
      });
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Update the current user's Firestore document
   * @param userData Partial user data to update
   */
  async updateUserData(userData: UpdateUserData): Promise<void> {
    const userId = this.authService.userId();
    if (!userId) {
      throw new Error('Utilisateur non connecté');
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const userDocRef = doc(this.firestore, `users/${userId}`);
      await updateDoc(userDocRef, userData as Record<string, unknown>);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Increment the user's fiche count after generating a fiche
   */
  async incrementFicheCount(): Promise<void> {
    const currentUser = this.currentUserData();
    if (!currentUser) {
      throw new Error('Utilisateur non connecté');
    }

    await this.updateUserData({
      ficheCount: currentUser.ficheCount + 1
    });
  }

  /**
   * Reset the user's fiche count (typically done monthly)
   */
  async resetFicheCount(): Promise<void> {
    await this.updateUserData({
      ficheCount: 0,
      lastResetDate: new Date()
    });
  }

  // ==================== Child Management ====================

  /**
   * Add a new child to the current user's children subcollection
   * @param childData Child creation data
   * @returns The created child's document ID
   */
  async addChild(childData: CreateChildData): Promise<string> {
    const userId = this.authService.userId();
    if (!userId) {
      throw new Error('Utilisateur non connecté');
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const childrenRef = collection(this.firestore, `users/${userId}/children`);
      const childDocument = {
        name: childData.name,
        level: childData.level,
        themes: childData.themes ?? [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(childrenRef, childDocument);
      return docRef.id;
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Update a child document
   * @param childId Child document ID
   * @param childData Partial child data to update
   */
  async updateChild(childId: string, childData: UpdateChildData): Promise<void> {
    const userId = this.authService.userId();
    if (!userId) {
      throw new Error('Utilisateur non connecté');
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const childDocRef = doc(this.firestore, `users/${userId}/children/${childId}`);
      await updateDoc(childDocRef, {
        ...childData,
        updatedAt: serverTimestamp()
      } as Record<string, unknown>);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Delete a child document
   * @param childId Child document ID
   */
  async deleteChild(childId: string): Promise<void> {
    const userId = this.authService.userId();
    if (!userId) {
      throw new Error('Utilisateur non connecté');
    }

    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const childDocRef = doc(this.firestore, `users/${userId}/children/${childId}`);
      await deleteDoc(childDocRef);
    } catch (error) {
      const message = this.getErrorMessage(error);
      this.errorSignal.set(message);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Get a specific child by ID
   * @param childId Child document ID
   * @returns Observable of child data or null
   */
  getChild(childId: string): Observable<Child | null> {
    const userId = this.authService.userId();
    if (!userId) {
      return of(null);
    }

    const childDocRef = doc(this.firestore, `users/${userId}/children/${childId}`);
    return docData(childDocRef, { idField: 'id' }).pipe(
      map((data) => (data ? (this.convertTimestamps(data) as Child) : null)),
      catchError(() => of(null))
    );
  }

  /**
   * Clear any existing error
   */
  clearError(): void {
    this.errorSignal.set(null);
  }

  /**
   * Convert Firestore Timestamps to JavaScript Date objects
   */
  private convertTimestamps(data: Record<string, unknown>): Record<string, unknown> {
    const result = { ...data };

    for (const key in result) {
      const value = result[key];
      if (value instanceof Timestamp) {
        result[key] = value.toDate();
      }
    }

    return result;
  }

  /**
   * Convert Firestore errors to user-friendly messages (French)
   */
  private getErrorMessage(error: unknown): string {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = (error as { code: string }).code;
      switch (code) {
        case 'permission-denied':
          return 'Accès refusé. Veuillez vous reconnecter.';
        case 'not-found':
          return 'Document non trouvé.';
        case 'already-exists':
          return 'Ce document existe déjà.';
        case 'resource-exhausted':
          return 'Trop de requêtes. Veuillez réessayer plus tard.';
        case 'unavailable':
          return 'Service temporairement indisponible. Veuillez réessayer.';
        case 'unauthenticated':
          return 'Session expirée. Veuillez vous reconnecter.';
        default:
          return 'Une erreur est survenue. Veuillez réessayer.';
      }
    }
    return 'Une erreur inattendue est survenue.';
  }
}
