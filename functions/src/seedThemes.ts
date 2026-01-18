/**
 * Seed Themes Cloud Function
 *
 * This function seeds the Firestore themes collection with predefined themes.
 * It can be called once during initial setup or to reset themes to defaults.
 * Only admin users should be able to run this function.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

/**
 * Theme availability based on user plan
 */
type ThemeAvailability = 'free' | 'premium';

/**
 * Theme categories for organization
 */
type ThemeCategory =
  | 'animaux'
  | 'nature'
  | 'science'
  | 'sports'
  | 'aventure'
  | 'quotidien';

/**
 * Theme data structure for Firestore
 */
interface ThemeData {
  name: string;
  displayName: string;
  images: string[];
  keywords: string[];
  availability: ThemeAvailability;
  category: ThemeCategory;
  isActive: boolean;
  sortOrder: number;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

/**
 * Predefined themes for Taskido MVP
 *
 * Includes both free themes (available to all users) and premium themes
 * (only for premium subscribers).
 *
 * Themes are designed for Belgian primary school children (P1-P6)
 * and cover popular interests across different age groups.
 */
const PREDEFINED_THEMES: Omit<ThemeData, 'createdAt' | 'updatedAt'>[] = [
  // Free themes - available to all users
  {
    name: 'dinosaures',
    displayName: 'Dinosaures',
    images: [],
    keywords: [
      'dinosaure',
      'tyrannosaure',
      'velociraptor',
      'triceratops',
      'stegosaure',
      'pterodactyle',
      'prehistoire',
      'fossile',
      'jurassique',
      'oeuf de dinosaure',
    ],
    availability: 'free',
    category: 'animaux',
    isActive: true,
    sortOrder: 1,
  },
  {
    name: 'espace',
    displayName: 'Espace',
    images: [],
    keywords: [
      'planete',
      'etoile',
      'fusee',
      'astronaute',
      'lune',
      'soleil',
      'galaxie',
      'satellite',
      'mars',
      'systeme solaire',
    ],
    availability: 'free',
    category: 'science',
    isActive: true,
    sortOrder: 2,
  },
  {
    name: 'animaux',
    displayName: 'Animaux',
    images: [],
    keywords: [
      'chien',
      'chat',
      'lion',
      'elephant',
      'oiseau',
      'zoo',
      'girafe',
      'singe',
      'poisson',
      'lapin',
    ],
    availability: 'free',
    category: 'animaux',
    isActive: true,
    sortOrder: 3,
  },
  {
    name: 'sport',
    displayName: 'Sport',
    images: [],
    keywords: [
      'football',
      'basket',
      'tennis',
      'natation',
      'velo',
      'course',
      'gymnaste',
      'equipe',
      'medaille',
      'champion',
    ],
    availability: 'free',
    category: 'sports',
    isActive: true,
    sortOrder: 4,
  },
  {
    name: 'nature',
    displayName: 'Nature',
    images: [],
    keywords: [
      'arbre',
      'fleur',
      'foret',
      'jardin',
      'papillon',
      'abeille',
      'riviere',
      'montagne',
      'saison',
      'plante',
    ],
    availability: 'free',
    category: 'nature',
    isActive: true,
    sortOrder: 5,
  },

  // Premium themes - for premium subscribers only
  {
    name: 'pirates',
    displayName: 'Pirates',
    images: [],
    keywords: [
      'pirate',
      'tresor',
      'bateau',
      'ile',
      'carte',
      'ocean',
      'perroquet',
      'coffre',
      'capitaine',
      'epee',
    ],
    availability: 'premium',
    category: 'aventure',
    isActive: true,
    sortOrder: 6,
  },
  {
    name: 'princesses',
    displayName: 'Princesses et Châteaux',
    images: [],
    keywords: [
      'princesse',
      'prince',
      'chateau',
      'roi',
      'reine',
      'couronne',
      'dragon',
      'chevalier',
      'fee',
      'magie',
    ],
    availability: 'premium',
    category: 'aventure',
    isActive: true,
    sortOrder: 7,
  },
  {
    name: 'voitures',
    displayName: 'Voitures et Véhicules',
    images: [],
    keywords: [
      'voiture',
      'camion',
      'moto',
      'bus',
      'train',
      'avion',
      'helicoptere',
      'course',
      'route',
      'garage',
    ],
    availability: 'premium',
    category: 'quotidien',
    isActive: true,
    sortOrder: 8,
  },
  {
    name: 'superheros',
    displayName: 'Super-héros',
    images: [],
    keywords: [
      'superhero',
      'pouvoir',
      'cape',
      'mission',
      'sauver',
      'masque',
      'force',
      'voler',
      'mechant',
      'ville',
    ],
    availability: 'premium',
    category: 'aventure',
    isActive: true,
    sortOrder: 9,
  },
  {
    name: 'cuisine',
    displayName: 'Cuisine et Pâtisserie',
    images: [],
    keywords: [
      'gateau',
      'cuisinier',
      'recette',
      'ingredient',
      'four',
      'pizza',
      'chocolat',
      'fruit',
      'legume',
      'restaurant',
    ],
    availability: 'premium',
    category: 'quotidien',
    isActive: true,
    sortOrder: 10,
  },
  {
    name: 'musique',
    displayName: 'Musique',
    images: [],
    keywords: [
      'musique',
      'instrument',
      'piano',
      'guitare',
      'tambour',
      'chanter',
      'concert',
      'note',
      'orchestre',
      'danse',
    ],
    availability: 'premium',
    category: 'quotidien',
    isActive: true,
    sortOrder: 11,
  },
  {
    name: 'ocean',
    displayName: 'Océan et Vie Marine',
    images: [],
    keywords: [
      'poisson',
      'requin',
      'baleine',
      'dauphin',
      'corail',
      'plongeur',
      'coquillage',
      'crabe',
      'etoile de mer',
      'ocean',
    ],
    availability: 'premium',
    category: 'nature',
    isActive: true,
    sortOrder: 12,
  },
  {
    name: 'ferme',
    displayName: 'La Ferme',
    images: [],
    keywords: [
      'ferme',
      'vache',
      'cochon',
      'poule',
      'mouton',
      'tracteur',
      'fermier',
      'grange',
      'recolte',
      'champ',
    ],
    availability: 'premium',
    category: 'animaux',
    isActive: true,
    sortOrder: 13,
  },
];

/**
 * Response type for seed operation
 */
interface SeedThemesResponse {
  success: boolean;
  message: string;
  themesCount: number;
  themes: string[];
}

/**
 * Seed Themes - Cloud Function
 *
 * Seeds the Firestore themes collection with predefined themes.
 * Requires admin authentication to run.
 *
 * Options:
 * - force: boolean - If true, deletes existing themes before seeding (default: false)
 */
export const seedThemes = onCall(
  {
    region: 'europe-west1',
    maxInstances: 1,
    timeoutSeconds: 30,
  },
  async (request): Promise<SeedThemesResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError(
        'unauthenticated',
        'Vous devez être connecté pour exécuter cette opération.'
      );
    }

    const userId = request.auth.uid;
    const db = admin.firestore();

    // Check if user is admin
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      throw new HttpsError(
        'not-found',
        'Utilisateur non trouvé.'
      );
    }

    const userData = userDoc.data();
    if (!userData?.isAdmin) {
      throw new HttpsError(
        'permission-denied',
        'Seuls les administrateurs peuvent exécuter cette opération.'
      );
    }

    const force = request.data?.force === true;
    const themesRef = db.collection('themes');
    const now = admin.firestore.Timestamp.now();

    try {
      // If force mode, delete existing themes
      if (force) {
        const existingThemes = await themesRef.get();
        const batch = db.batch();

        existingThemes.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });

        if (existingThemes.size > 0) {
          await batch.commit();
        }
      }

      // Check existing themes (for non-force mode)
      const existingCheck = await themesRef.limit(1).get();
      if (!force && !existingCheck.empty) {
        throw new HttpsError(
          'already-exists',
          'Des thèmes existent déjà. Utilisez force: true pour les remplacer.'
        );
      }

      // Create batch for efficient writes
      const batch = db.batch();
      const seededThemes: string[] = [];

      for (const theme of PREDEFINED_THEMES) {
        const docRef = themesRef.doc(theme.name);
        const themeData: ThemeData = {
          ...theme,
          createdAt: now,
          updatedAt: now,
        };

        batch.set(docRef, themeData);
        seededThemes.push(theme.displayName);
      }

      // Commit all themes at once
      await batch.commit();

      return {
        success: true,
        message: `${seededThemes.length} thèmes ont été créés avec succès.`,
        themesCount: seededThemes.length,
        themes: seededThemes,
      };
    } catch (err) {
      // Re-throw HttpsErrors as-is
      if (err instanceof HttpsError) {
        throw err;
      }

      console.error('Error seeding themes:', err);
      throw new HttpsError(
        'internal',
        'Une erreur est survenue lors de la création des thèmes.'
      );
    }
  }
);

/**
 * Get All Themes - Cloud Function
 *
 * Returns all active themes from the Firestore themes collection.
 * Public function - no authentication required.
 */
export const getThemes = onCall(
  {
    region: 'europe-west1',
    maxInstances: 10,
    timeoutSeconds: 10,
  },
  async (): Promise<{ themes: ThemeData[] }> => {
    const db = admin.firestore();
    const themesRef = db.collection('themes');

    try {
      const snapshot = await themesRef
        .where('isActive', '==', true)
        .orderBy('sortOrder', 'asc')
        .get();

      const themes: ThemeData[] = [];

      snapshot.docs.forEach((doc) => {
        themes.push({
          ...doc.data() as ThemeData,
        });
      });

      return { themes };
    } catch (err) {
      console.error('Error fetching themes:', err);
      throw new HttpsError(
        'internal',
        'Une erreur est survenue lors de la récupération des thèmes.'
      );
    }
  }
);
