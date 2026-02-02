/**
 * US-091 -- Audit Log Trigger
 * Excludes auditLog collection from tracking to prevent infinite loops.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { getFirestore } from "firebase-admin/firestore";

const TRACKED_COLLECTIONS = [
  "contracts",
  "reviews",
  "templates",
  "workflows",
  "members",
];

// Collections that should NEVER trigger audit logging (prevents infinite loops)
const EXCLUDED_COLLECTIONS = [
  "auditLog",
  "notifications",
  "rateLimits",
];

export const auditLogger = onDocumentWritten(
  "organizations/{orgId}/{collectionType}/{docId}",
  async (event) => {
    const { orgId, collectionType, docId } = event.params;

    // Prevent infinite loops: skip if this is an audit log or excluded collection write
    if (EXCLUDED_COLLECTIONS.includes(collectionType)) return;
    if (!TRACKED_COLLECTIONS.includes(collectionType)) return;

    const before = event.data?.before?.data();
    const after = event.data?.after?.data();

    let action: string;
    if (!before && after) {
      action = `${collectionType.replace(/s$/, "")}.created`;
    } else if (before && !after) {
      action = `${collectionType.replace(/s$/, "")}.deleted`;
    } else {
      action = `${collectionType.replace(/s$/, "")}.updated`;
    }

    // Compute changed fields with safe serialization
    const details: Record<string, { from: any; to: any }> = {};
    if (before && after) {
      for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
        try {
          const beforeStr = JSON.stringify(before[key] ?? null);
          const afterStr = JSON.stringify(after[key] ?? null);
          if (beforeStr !== afterStr) {
            details[key] = { from: before[key] ?? null, to: after[key] ?? null };
          }
        } catch {
          // Skip fields that can't be serialized (circular references, etc.)
          details[key] = { from: "[unserializable]", to: "[unserializable]" };
        }
      }
    }

    const db = getFirestore();
    await db
      .collection("organizations").doc(orgId)
      .collection("auditLog")
      .add({
        action,
        entityType: collectionType,
        entityId: docId,
        userId: after?.updatedBy ?? after?.createdBy ?? before?.createdBy ?? "system",
        userEmail: "",
        details,
        createdAt: new Date(),
      });
  },
);
