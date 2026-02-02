/**
 * US-077 -- Renewal Reminder Scheduled Function
 * Uses collectionGroup query to avoid N+1 nested loops.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore } from "firebase-admin/firestore";

export const sendRenewalReminders = onSchedule(
  { schedule: "every day 08:00", timeZone: "UTC" },
  async () => {
    const db = getFirestore();
    const now = new Date();

    // Use collectionGroup to query all contracts across all orgs/projects at once
    const contractsSnap = await db
      .collectionGroup("contracts")
      .where("status", "==", "active")
      .where("renewal.autoRenew", "==", true)
      .where("renewal.reminderSent", "==", false)
      .limit(500)
      .get();

    const batch = db.batch();
    let batchCount = 0;

    for (const contractDoc of contractsSnap.docs) {
      const data = contractDoc.data();
      const renewalDate = data.dates?.renewalDate?.toDate?.();
      if (!renewalDate) continue;

      const noticeDays = data.renewal?.noticePeriodDays ?? 30;
      const reminderDate = new Date(renewalDate);
      reminderDate.setDate(reminderDate.getDate() - noticeDays);

      if (now >= reminderDate) {
        // Extract orgId from document path: organizations/{orgId}/projects/{projectId}/contracts/{contractId}
        const pathParts = contractDoc.ref.path.split("/");
        const orgId = pathParts[1];
        const projectId = pathParts[3];

        // Create notification for the org (targeted to admins via Firestore rules)
        const notifRef = db
          .collection("organizations").doc(orgId)
          .collection("notifications").doc();
        batch.create(notifRef, {
          type: "renewal_reminder",
          title: `Contract "${data.title}" renewal approaching`,
          message: `Renewal date: ${renewalDate.toLocaleDateString()}. Notice period: ${noticeDays} days.`,
          contractId: contractDoc.id,
          projectId,
          read: false,
          createdAt: new Date(),
        });
        batchCount++;

        batch.update(contractDoc.ref, { "renewal.reminderSent": true });
        batchCount++;

        // Firestore batch limit is 500 operations
        if (batchCount >= 498) {
          await batch.commit();
          console.log(`Committed batch of ${batchCount} operations`);
          return; // Will pick up remaining on next run
        }

        console.log(`Renewal reminder queued for contract ${contractDoc.id}`);
      }
    }

    if (batchCount > 0) {
      await batch.commit();
      console.log(`Committed final batch of ${batchCount} operations`);
    }
  },
);
