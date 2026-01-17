/**
 * Theme availability based on user plan
 */
export type ThemeAvailability = 'free' | 'premium';

/**
 * Theme model matching Firestore themes/{themeId} document
 */
export interface Theme {
  /** Firestore document ID */
  id?: string;

  /** Theme name (e.g., "Dinosaures", "Espace") */
  name: string;

  /** Theme display name (localized) */
  displayName: string;

  /** Image URLs associated with this theme */
  images: string[];

  /** Keywords for search and AI prompt context */
  keywords: string[];

  /** Theme availability (free or premium only) */
  availability: ThemeAvailability;

  /** Theme category for grouping */
  category?: ThemeCategory;

  /** Whether theme is active/visible */
  isActive: boolean;

  /** Display order in lists */
  sortOrder?: number;
}

/**
 * Theme categories for organization
 */
export type ThemeCategory =
  | 'animaux'      // Animals
  | 'nature'       // Nature & environment
  | 'science'      // Science & space
  | 'sports'       // Sports
  | 'aventure'     // Adventure & fantasy
  | 'quotidien';   // Daily life

/**
 * Theme category display labels (French)
 */
export const THEME_CATEGORY_LABELS: Record<ThemeCategory, string> = {
  animaux: 'Animaux',
  nature: 'Nature',
  science: 'Sciences',
  sports: 'Sports',
  aventure: 'Aventure',
  quotidien: 'Vie quotidienne'
};

/**
 * Theme creation data
 */
export interface CreateThemeData {
  name: string;
  displayName: string;
  images?: string[];
  keywords: string[];
  availability: ThemeAvailability;
  category?: ThemeCategory;
}

/**
 * Theme update data (partial)
 */
export type UpdateThemeData = Partial<Omit<Theme, 'id'>>;

/**
 * Default themes for MVP (basic free themes)
 */
export const DEFAULT_THEMES: Omit<Theme, 'id'>[] = [
  {
    name: 'dinosaures',
    displayName: 'Dinosaures',
    images: [],
    keywords: ['dinosaure', 'tyrannosaure', 'velociraptor', 'prehistoire', 'fossile'],
    availability: 'free',
    category: 'animaux',
    isActive: true,
    sortOrder: 1
  },
  {
    name: 'espace',
    displayName: 'Espace',
    images: [],
    keywords: ['planete', 'etoile', 'fusee', 'astronaute', 'lune', 'soleil'],
    availability: 'free',
    category: 'science',
    isActive: true,
    sortOrder: 2
  },
  {
    name: 'animaux',
    displayName: 'Animaux',
    images: [],
    keywords: ['chien', 'chat', 'lion', 'elephant', 'oiseau', 'zoo'],
    availability: 'free',
    category: 'animaux',
    isActive: true,
    sortOrder: 3
  },
  {
    name: 'pirates',
    displayName: 'Pirates',
    images: [],
    keywords: ['pirate', 'tresor', 'bateau', 'ile', 'carte', 'ocean'],
    availability: 'premium',
    category: 'aventure',
    isActive: true,
    sortOrder: 4
  },
  {
    name: 'superheros',
    displayName: 'Super-héros',
    images: [],
    keywords: ['superhero', 'pouvoir', 'cape', 'mission', 'sauver'],
    availability: 'premium',
    category: 'aventure',
    isActive: true,
    sortOrder: 5
  }
];
