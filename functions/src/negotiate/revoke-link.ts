import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

/** Roles allowed to revoke a negotiation link. */
const ALLOWED_ROLES = ["legal", "admin", "owner"] as const;

interface RevokeLinkRequest {
  tokenHash: string;
}

interface RevokeLinkResponse {
  success: boolean;
}

/**
 * US-027 -- Revoke a previously issued negotiation magic-link token.
 *
 * Caller must be authenticated with a custom-claim role of
 * 'legal', 'admin', or 'owner'.  The token hash (document ID) is
 * provided directly by the caller.
 */
export const revokeNegotiationLink = onCall<
  RevokeLinkRequest,
  Promise<RevokeLinkResponse>
>(async (request) => {
  // ── Auth guard ──────────────────────────────────────────────
  const auth = request.auth;
  if (!auth) {
    throw new HttpsError("unauthenticated", "Authentication required.");
  }

  const role = (auth.token?.role as string) ?? "";
  if (!ALLOWED_ROLES.includes(role as typeof ALLOWED_ROLES[number])) {
    throw new HttpsError(
      "permission-denied",
      "Caller must have role: legal, admin, or owner."
    );
  }

  // ── Input validation ──────────────────────────────────────────
  const { tokenHash } = request.data;

  if (!tokenHash || typeof tokenHash !== "string") {
    throw new HttpsError("invalid-argument", "tokenHash is required.");
  }

  // ── Look up and revoke ────────────────────────────────────────
  const docRef = admin
    .firestore()
    .collection("negotiation_tokens")
    .doc(tokenHash);

  const snapshot = await docRef.get();

  if (!snapshot.exists) {
    throw new HttpsError("not-found", "Token document not found.");
  }

  await docRef.update({ revoked: true });

  return { success: true };
});
