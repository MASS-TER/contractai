/**
 * US-072 -- DocuSign OAuth 2.0 JWT Grant Authentication
 */

import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";

export const DOCUSIGN_INTEGRATION_KEY: ReturnType<typeof defineSecret> = defineSecret("DOCUSIGN_INTEGRATION_KEY");
export const DOCUSIGN_SECRET_KEY: ReturnType<typeof defineSecret> = defineSecret("DOCUSIGN_SECRET_KEY");

const DOCUSIGN_AUTH_URL = "https://account-d.docusign.com/oauth/token";

interface DocuSignTokens {
  accessToken: string;
  expiresAt: number;
}

/**
 * Get a valid DocuSign access token for the given organization.
 * Refreshes the token if expired.
 */
export async function getDocuSignToken(orgId: string): Promise<string> {
  const db = getFirestore();
  const integrationRef = db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("docusign");

  const snap = await integrationRef.get();
  if (!snap.exists) {
    throw new Error("DocuSign integration not configured.");
  }

  const config = snap.data()!.config as Record<string, any>;
  const storedTokens = config.tokens as DocuSignTokens | undefined;

  // Return existing token if still valid
  if (storedTokens && storedTokens.expiresAt > Date.now() + 60000) {
    return storedTokens.accessToken;
  }

  // Refresh using JWT grant
  const refreshToken = config.refreshToken as string;
  const response = await fetch(DOCUSIGN_AUTH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: DOCUSIGN_INTEGRATION_KEY.value(),
      client_secret: DOCUSIGN_SECRET_KEY.value(),
    }),
  });

  if (!response.ok) {
    throw new Error(`DocuSign token refresh failed: ${response.statusText}`);
  }

  const data = await response.json() as Record<string, any>;
  const newTokens: DocuSignTokens = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in as number) * 1000,
  };

  await integrationRef.update({
    "config.tokens": newTokens,
    ...(data.refresh_token ? { "config.refreshToken": data.refresh_token } : {}),
  });

  return newTokens.accessToken;
}
