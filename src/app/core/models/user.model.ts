/**
 * User plan types for Taskido
 * - free: 5 fiches/month, basic themes, watermark
 * - premium: unlimited, all themes, no watermark
 * - education: teacher pricing
 * - school: establishment license
 */
export type UserPlan = 'free' | 'premium' | 'education' | 'school';

/**
 * User model matching Firestore users/{userId} document
 */
export interface User {
  /** Firebase Auth UID */
  id?: string;

  /** User email address */
  email: string;

  /** User display name */
  displayName: string;

  /** Current subscription plan */
  plan: UserPlan;

  /** Number of fiches generated this month */
  ficheCount: number;

  /** Account creation timestamp */
  createdAt: Date;

  /** Stripe customer ID for payment management */
  stripeCustomerId?: string;

  /** Last monthly fiche counter reset date (for automatic monthly reset) */
  lastResetDate?: Date;
}

/**
 * User creation data (without server-generated fields)
 */
export interface CreateUserData {
  email: string;
  displayName: string;
  plan?: UserPlan;
}

/**
 * User update data (partial)
 */
export type UpdateUserData = Partial<Omit<User, 'id' | 'createdAt'>>;
