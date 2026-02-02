/**
 * US-058 -- Monthly Usage Reset Scheduled Function
 *
 * Runs on the 1st of each month to reset AI review, e-signature,
 * and research credit usage counters for all organisations.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

export const resetMonthlyUsage = onSchedule(
  {
    schedule: "0 0 1 * *", // 1st of every month at midnight
    region: "us-central1",
    timeZone: "UTC",
  },
  async () => {
    const db = getFirestore();
    const orgsSnap = await db.collection("organizations").get();

    const batch = db.batch();
    let count = 0;

    for (const orgDoc of orgsSnap.docs) {
      batch.update(orgDoc.ref, {
        "usage.aiReviewsUsed": 0,
        "usage.eSignUsed": 0,
        "usage.researchCreditsUsed": 0,
        "usage.currentPeriodStart": FieldValue.serverTimestamp(),
      });
      count++;

      // Firestore batches are limited to 500 operations
      if (count % 400 === 0) {
        await batch.commit();
      }
    }

    await batch.commit();
    console.log(`Usage reset for ${count} organizations.`);
  },
);
