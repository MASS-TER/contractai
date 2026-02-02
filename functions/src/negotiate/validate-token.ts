import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import * as crypto from "crypto";

interface ValidateTokenRequest {
  token: string;
}

interface ValidateTokenResponse {
  customToken: string;
}

/**
 * US-024 -- Validate a magic-link token and return a Firebase Custom
 * Auth Token scoped to the guest's negotiation session.
 *
 * The incoming raw token is SHA-256-hashed and looked up in the
 * negotiation_tokens collection.  If the token is valid (exists,
 * not expired, not revoked) a Firebase Custom Token is minted for a
 * deterministic guest UID.
 */
export const validateNegotiationToken = onCall<
  ValidateTokenRequest,
  Promise<ValidateTokenResponse>
>(async (request) => {
  const { token } = request.data;

  // ── Input validation ──────────────────────────────────────────
  if (!token || typeof token !== "string") {
    throw new HttpsError("invalid-argument", "token is required.");
  }

  // ── Hash and look up ──────────────────────────────────────────
  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const docRef = admin
    .firestore()
    .collection("negotiation_tokens")
    .doc(tokenHash);

  const snapshot = await docRef.get();

  if (!snapshot.exists) {
    throw new HttpsError("not-found", "Invalid or unknown token.");
  }

  const data = snapshot.data()!;

  // ── Expiry check ──────────────────────────────────────────────
  if (typeof data.expiry === "number" && Date.now() > data.expiry) {
    throw new HttpsError("deadline-exceeded", "Token has expired.");
  }

  // ── Revocation check ─────────────────────────────────────────
  if (data.revoked === true) {
    throw new HttpsError("permission-denied", "Token has been revoked.");
  }

  // ── Deterministic guest UID ───────────────────────────────────
  const guestEmail: string = data.guestEmail;
  const emailHash = crypto
    .createHash("sha256")
    .update(guestEmail)
    .digest("hex");
  const guestUid = `guest_${emailHash.substring(0, 20)}`;

  // ── Mint Firebase Custom Token ────────────────────────────────
  const customToken = await admin.auth().createCustomToken(guestUid, {
    role: "guest",
    orgId: data.orgId,
    allowedContractId: data.contractId,
    permissions: data.permissions,
    email: guestEmail,
  });

  return { customToken };
});
