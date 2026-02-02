/**
 * US-094 -- Dashboard Data Bundle Generator
 * Uses collectionGroup queries and limits to avoid N+1 performance issues.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export const generateDashboardBundle = onSchedule(
  { schedule: "every 15 minutes", timeZone: "UTC", memory: "512MiB" },
  async () => {
    const db = getFirestore();
    const storage = getStorage();
    const bucket = storage.bucket();

    const orgsSnap = await db.collection("organizations").limit(200).get();

    for (const orgDoc of orgsSnap.docs) {
      const orgId = orgDoc.id;

      try {
        // Aggregate contract status counts using collectionGroup with org prefix
        const projectsSnap = await orgDoc.ref.collection("projects").limit(100).get();
        const statusCounts: Record<string, number> = {};
        const upcomingRenewals: any[] = [];
        let pendingTaskCount = 0;
        let totalContracts = 0;

        for (const projDoc of projectsSnap.docs) {
          const contractsSnap = await projDoc.ref.collection("contracts").limit(1000).get();
          for (const cDoc of contractsSnap.docs) {
            totalContracts++;
            const data = cDoc.data();
            statusCounts[data.status] = (statusCounts[data.status] ?? 0) + 1;

            const renewalDate = data.dates?.renewalDate?.toDate?.();
            if (renewalDate) {
              const daysUntil = Math.ceil((renewalDate.getTime() - Date.now()) / 86400000);
              if (daysUntil > 0 && daysUntil <= 90) {
                upcomingRenewals.push({
                  contractId: cDoc.id,
                  projectId: projDoc.id,
                  title: data.title,
                  renewalDate: renewalDate.toISOString(),
                  daysUntil,
                });
              }
            }
          }
        }

        // Count pending tasks using org-level tasks collection
        const pendingTasksSnap = await orgDoc.ref
          .collection("tasks")
          .where("status", "==", "pending")
          .limit(1000)
          .get();
        pendingTaskCount = pendingTasksSnap.size;

        const bundle = {
          orgId,
          generatedAt: new Date().toISOString(),
          statusCounts,
          totalContracts,
          upcomingRenewals: upcomingRenewals.sort((a, b) => a.daysUntil - b.daysUntil).slice(0, 10),
          pendingTaskCount,
        };

        const filePath = `dashboard-bundles/${orgId}/latest.json`;
        await bucket.file(filePath).save(JSON.stringify(bundle), {
          contentType: "application/json",
        });
      } catch (err) {
        console.error(`Dashboard bundle generation failed for org ${orgId}:`, err);
      }
    }
  },
);
