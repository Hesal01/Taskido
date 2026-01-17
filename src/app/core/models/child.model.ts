/**
 * Belgian primary school levels (équivalent CP-CM2 en France)
 */
export type SchoolLevel = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';

/**
 * Child model matching Firestore users/{userId}/children/{childId} subcollection
 */
export interface Child {
  /** Firestore document ID */
  id?: string;

  /** Child's first name */
  name: string;

  /** School level (P1-P6 Belgian system) */
  level: SchoolLevel;

  /** Preferred themes for exercise generation */
  themes: string[];

  /** Creation timestamp */
  createdAt?: Date;

  /** Last update timestamp */
  updatedAt?: Date;
}

/**
 * Child creation data (without server-generated fields)
 */
export interface CreateChildData {
  name: string;
  level: SchoolLevel;
  themes?: string[];
}

/**
 * Child update data (partial)
 */
export type UpdateChildData = Partial<Omit<Child, 'id' | 'createdAt'>>;

/**
 * School level display labels (French)
 */
export const SCHOOL_LEVEL_LABELS: Record<SchoolLevel, string> = {
  P1: '1ère primaire',
  P2: '2ème primaire',
  P3: '3ème primaire',
  P4: '4ème primaire',
  P5: '5ème primaire',
  P6: '6ème primaire'
};
