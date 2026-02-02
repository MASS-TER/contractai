/**
 * US-091 -- Audit Log Archive (monthly)
 * Archives audit logs older than 12 months to Cloud Storage.
 * Handles Firestore batch limit of 500 operations.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const BATCH_LIMIT = 499;

export const archiveAuditLogs = onSchedule(
  { schedule: "1 of month 02:00", timeZone: "UTC", memory: "512MiB" },
  async () => {
    const db = getFirestore();
    const storage = getStorage();
    const bucket = storage.bucket();

    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 12);

    const orgsSnap = await db.collection("organizations").limit(200).get();

    for (const orgDoc of orgsSnap.docs) {
      try {
        const logsSnap = await orgDoc.ref
          .collection("auditLog")
          .where("createdAt", "<", cutoff)
          .limit(5000)
          .get();

        if (logsSnap.empty) continue;

        const logs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const archiveName = `audit-archives/${orgDoc.id}/${cutoff.toISOString().slice(0, 7)}.json`;

        // Save archive to Cloud Storage first
        const file = bucket.file(archiveName);
        await file.save(JSON.stringify(logs, null, 2), {
          contentType: "application/json",
          metadata: { orgId: orgDoc.id, logCount: String(logs.length) },
        });

        // Delete archived logs in batches of BATCH_LIMIT
        for (let i = 0; i < logsSnap.docs.length; i += BATCH_LIMIT) {
          const batch = db.batch();
          const chunk = logsSnap.docs.slice(i, i + BATCH_LIMIT);
          for (const logDoc of chunk) {
            batch.delete(logDoc.ref);
          }
          await batch.commit();
        }

        console.log(`Archived ${logs.length} audit logs for org ${orgDoc.id}`);
      } catch (err) {
        console.error(`Audit archive failed for org ${orgDoc.id}:`, err);
      }
    }
  },
);
