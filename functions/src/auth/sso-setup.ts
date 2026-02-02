/**
 * US-090 -- SSO/SAML Provider Configuration
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import * as admin from "firebase-admin";

export const configureSsoProvider = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Must be logged in.");

  const { orgId, providerType, entityId, ssoUrl, certificate } = request.data;
  if (!orgId || !providerType || !entityId || !ssoUrl) {
    throw new HttpsError("invalid-argument", "Missing required SSO fields.");
  }

  // Validate providerType
  if (!["saml", "oidc"].includes(providerType)) {
    throw new HttpsError("invalid-argument", "providerType must be 'saml' or 'oidc'.");
  }

  const db = getFirestore();

  // Verify caller is an admin member of the org
  const memberDoc = await db
    .collection("organizations").doc(orgId)
    .collection("members").doc(uid)
    .get();
  const memberData = memberDoc.data();
  if (!memberDoc.exists || !memberData || memberData.role !== "admin") {
    throw new HttpsError("permission-denied", "Only org admins can configure SSO.");
  }

  // Check plan allows SSO
  const orgDoc = await db.collection("organizations").doc(orgId).get();
  const plan = orgDoc.data()?.plan;
  if (!["ultimate", "enterprise"].includes(plan)) {
    throw new HttpsError("permission-denied", "SSO requires Ultimate or Enterprise plan.");
  }

  const providerId = `saml.org-${orgId}`;

  try {
    if (providerType === "saml") {
      const config = {
        displayName: `SSO for ${orgId}`,
        enabled: true,
        idpEntityId: entityId,
        ssoURL: ssoUrl,
        x509Certificates: certificate ? [certificate] : [],
        rpEntityId: `pactly-${orgId}`,
        callbackURL: `https://pactly.app/__/auth/handler`,
      };

      try {
        await admin.auth().getProviderConfig(providerId);
        await admin.auth().updateProviderConfig(providerId, config);
      } catch {
        await admin.auth().createProviderConfig({
          providerId,
          ...config,
        } as admin.auth.AuthProviderConfig);
      }
    }

    // Save config to Firestore
    await db.collection("organizations").doc(orgId).update({
      "settings.sso": {
        enabled: true,
        providerType,
        providerId,
        entityId,
        ssoUrl,
        updatedAt: new Date(),
      },
    });

    return { providerId };
  } catch (err: any) {
    console.error(`SSO configuration failed for org ${orgId}:`, err);
    throw new HttpsError("internal", "Failed to configure SSO provider.");
  }
});
