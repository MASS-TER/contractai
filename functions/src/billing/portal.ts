/**
 * US-085 -- Stripe Customer Portal
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import Stripe from "stripe";

const stripeKey = defineSecret("STRIPE_SECRET_KEY");

export const createPortalSession = onCall(
  { secrets: [stripeKey] },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Must be logged in.");

    const { orgId, returnUrl } = request.data;
    if (!orgId) throw new HttpsError("invalid-argument", "orgId required.");

    const db = getFirestore();

    // Verify caller is an admin member of the org
    const memberDoc = await db
      .collection("organizations").doc(orgId)
      .collection("members").doc(uid)
      .get();
    const memberData = memberDoc.data();
    if (!memberDoc.exists || !memberData || memberData.role !== "admin") {
      throw new HttpsError("permission-denied", "Only org admins can manage billing.");
    }

    const orgDoc = await db.collection("organizations").doc(orgId).get();
    const customerId = orgDoc.data()?.stripeCustomerId;

    if (!customerId) {
      throw new HttpsError("failed-precondition", "No Stripe customer found. Subscribe to a plan first.");
    }

    const stripe = new Stripe(stripeKey.value(), { apiVersion: "2026-01-28.clover" });

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl ?? `${request.rawRequest?.headers?.origin}/settings`,
    });

    return { url: session.url };
  },
);
