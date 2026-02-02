/**
 * US-086 -- Stripe Webhook Handler
 */

import { onRequest } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import Stripe from "stripe";

const stripeKey = defineSecret("STRIPE_SECRET_KEY");
const webhookSecret = defineSecret("STRIPE_WEBHOOK_SECRET");

const PLAN_LIMITS: Record<string, { aiReviews: number; eSignatures: number; members: number }> = {
  essentials: { aiReviews: 50, eSignatures: 20, members: 5 },
  growth: { aiReviews: 200, eSignatures: 100, members: 25 },
  ultimate: { aiReviews: -1, eSignatures: -1, members: -1 },
};

export const stripeWebhook = onRequest(
  { secrets: [stripeKey, webhookSecret] },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const stripe = new Stripe(stripeKey.value(), { apiVersion: "2026-01-28.clover" });
    const sig = req.headers["stripe-signature"] as string;

    if (!sig) {
      res.status(400).send("Missing stripe-signature header");
      return;
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, sig, webhookSecret.value());
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      res.status(400).send("Webhook Error");
      return;
    }

    const db = getFirestore();

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.metadata?.orgId;
        const plan = session.metadata?.plan;
        // Validate orgId format and plan is a known value
        if (orgId && plan && PLAN_LIMITS[plan] && /^[a-zA-Z0-9_-]+$/.test(orgId)) {
          const orgRef = db.collection("organizations").doc(orgId);
          const orgDoc = await orgRef.get();
          if (orgDoc.exists) {
            await orgRef.update({
              plan,
              stripeSubscriptionId: session.subscription as string,
              stripeCustomerId: session.customer as string,
              limits: PLAN_LIMITS[plan],
              billingStatus: "active",
            });
          }
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const sub = (invoice as any).subscription as string;
        if (sub) {
          const orgsSnap = await db
            .collection("organizations")
            .where("stripeSubscriptionId", "==", sub)
            .limit(1)
            .get();
          if (!orgsSnap.empty) {
            await orgsSnap.docs[0].ref.update({ billingStatus: "active" });
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const orgsSnap = await db
          .collection("organizations")
          .where("stripeSubscriptionId", "==", subscription.id)
          .limit(1)
          .get();
        if (!orgsSnap.empty) {
          const status = subscription.status === "active" ? "active" : "past_due";
          await orgsSnap.docs[0].ref.update({ billingStatus: status });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const orgsSnap = await db
          .collection("organizations")
          .where("stripeSubscriptionId", "==", subscription.id)
          .limit(1)
          .get();
        if (!orgsSnap.empty) {
          await orgsSnap.docs[0].ref.update({
            plan: "free",
            billingStatus: "canceled",
            limits: { aiReviews: 5, eSignatures: 2, members: 2 },
          });
        }
        break;
      }
    }

    res.json({ received: true });
  },
);
