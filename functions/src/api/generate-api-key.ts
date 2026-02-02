/**
 * US-082 -- Server-side API Key Generation
 * Generates API keys securely on the server to prevent client-side tampering.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import { randomBytes, createHash } from "crypto";

const VALID_PERMISSIONS = [
  "read_contracts",
  "write_contracts",
  "read_templates",
  "write_templates",
  "read_projects",
  "write_projects",
];

export const generateApiKey = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Must be logged in.");

  const { orgId, name, permissions } = request.data;
  if (!orgId || !name || typeof name !== "string" || name.length > 100) {
    throw new HttpsError("invalid-argument", "Valid orgId and name required.");
  }

  // Validate permissions array
  const perms = Array.isArray(permissions) ? permissions : [];
  const validPerms = perms.filter((p: string) => VALID_PERMISSIONS.includes(p));

  const db = getFirestore();

  // Verify caller is an admin member of the org
  const memberDoc = await db
    .collection("organizations").doc(orgId)
    .collection("members").doc(uid)
    .get();
  const memberData = memberDoc.data();
  if (!memberDoc.exists || !memberData || memberData.role !== "admin") {
    throw new HttpsError("permission-denied", "Only org admins can create API keys.");
  }

  // Generate key server-side
  const rawKey = "pk_" + randomBytes(24).toString("hex");
  const prefix = rawKey.substring(0, 8);
  const hashedKey = createHash("sha256").update(rawKey).digest("hex");

  await db
    .collection("organizations").doc(orgId)
    .collection("apiKeys")
    .add({
      name: name.trim(),
      prefix,
      hashedKey,
      permissions: validPerms,
      createdBy: uid,
      createdAt: new Date(),
      lastUsedAt: null,
      expiresAt: null,
    });

  return { key: rawKey, prefix };
});
