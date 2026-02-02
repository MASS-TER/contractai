/**
 * US-085 -- Stripe Checkout & Customer Portal
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import Stripe from "stripe";

const stripeKey = defineSecret("STRIPE_SECRET_KEY");

const PLAN_PRICES: Record<string, string> = {
  essentials: "price_essentials",
  growth: "price_growth",
  ultimate: "price_ultimate",
};

export const createCheckoutSession = onCall(
  { secrets: [stripeKey] },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Must be logged in.");

    const { orgId, plan, seats, successUrl, cancelUrl } = request.data;
    if (!orgId || !plan || !PLAN_PRICES[plan]) {
      throw new HttpsError("invalid-argument", "Invalid plan or orgId.");
    }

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

    const stripe = new Stripe(stripeKey.value(), { apiVersion: "2026-01-28.clover" });
    const orgDoc = await db.collection("organizations").doc(orgId).get();
    const orgData = orgDoc.data();

    let customerId = orgData?.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        metadata: { orgId, createdBy: uid },
      });
      customerId = customer.id;
      await orgDoc.ref.update({ stripeCustomerId: customerId });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [
        {
          price: PLAN_PRICES[plan],
          quantity: seats ?? 1,
        },
      ],
      success_url: successUrl ?? `${request.rawRequest?.headers?.origin}/settings?billing=success`,
      cancel_url: cancelUrl ?? `${request.rawRequest?.headers?.origin}/settings?billing=cancel`,
      metadata: { orgId, plan },
    });

    return { sessionId: session.id, url: session.url };
  },
);
