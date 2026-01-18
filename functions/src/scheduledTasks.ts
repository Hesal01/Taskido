/**
 * Scheduled Tasks - Cloud Functions
 *
 * This file contains scheduled Cloud Functions that run automatically
 * at specified intervals for maintenance and data management tasks.
 *
 * Available scheduled functions:
 * - resetMonthlyFicheCounter: Resets fiche counter for free users on 1st of each month
 */

import { onSchedule, ScheduledEvent } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';

/**
 * Reset Monthly Fiche Counter
 *
 * Scheduled function that runs on the 1st of each month at 00:05 (Europe/Brussels timezone).
 * Resets the ficheCount to 0 for all free plan users.
 *
 * Schedule: "5 0 1 * *" = At 00:05 on day 1 of every month
 * Timezone: Europe/Brussels (Belgian timezone for Belgian primary school target)
 */
export const resetMonthlyFicheCounter = onSchedule(
  {
    schedule: '5 0 1 * *',
    timeZone: 'Europe/Brussels',
    region: 'europe-west1',
    retryCount: 3,
    maxBackoffSeconds: 300,
  },
  async (_event: ScheduledEvent): Promise<void> => {
    const db = admin.firestore();
    const usersRef = db.collection('users');

    // Query all free plan users
    const freeUsersSnapshot = await usersRef
      .where('plan', '==', 'free')
      .get();

    if (freeUsersSnapshot.empty) {
      console.log('No free users found, nothing to reset.');
      return;
    }

    const now = admin.firestore.Timestamp.now();
    const batch = db.batch();
    let resetCount = 0;

    // Reset ficheCount for each free user
    freeUsersSnapshot.docs.forEach((doc) => {
      batch.update(doc.ref, {
        ficheCount: 0,
        lastResetDate: now,
      });
      resetCount++;

      // Firestore batches are limited to 500 operations
      // For larger user bases, we'd need to commit in chunks
    });

    // If we have more than 500 users, we need to handle batching
    if (resetCount > 0) {
      // For now, simple batch commit (handles up to 500 users)
      // TODO: For production scale, implement chunked batch commits
      if (resetCount <= 500) {
        await batch.commit();
        console.log(`Successfully reset fiche counter for ${resetCount} free users.`);
      } else {
        // Handle large user base with chunked commits
        await commitInChunks(freeUsersSnapshot.docs, now);
      }
    }

    console.log(`Monthly fiche counter reset completed. Reset ${resetCount} users.`);
  }
);

/**
 * Commits batch updates in chunks of 500 for large user bases
 */
async function commitInChunks(
  docs: FirebaseFirestore.QueryDocumentSnapshot[],
  timestamp: admin.firestore.Timestamp
): Promise<void> {
  const db = admin.firestore();
  const chunkSize = 500;
  let totalReset = 0;

  for (let i = 0; i < docs.length; i += chunkSize) {
    const chunk = docs.slice(i, i + chunkSize);
    const batch = db.batch();

    chunk.forEach((doc) => {
      batch.update(doc.ref, {
        ficheCount: 0,
        lastResetDate: timestamp,
      });
    });

    await batch.commit();
    totalReset += chunk.length;
    console.log(`Committed batch ${Math.floor(i / chunkSize) + 1}: ${chunk.length} users reset.`);
  }

  console.log(`Total users reset in chunks: ${totalReset}`);
}
