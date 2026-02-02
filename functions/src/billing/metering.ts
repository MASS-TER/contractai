/**
 * US-086 -- Stripe Usage Metering
 */

import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import Stripe from "stripe";

const stripeKey = defineSecret("STRIPE_SECRET_KEY");

export async function reportUsageEvent(
  orgId: string,
  eventType: "ai_review" | "e_signature",
): Promise<void> {
  const db = getFirestore();
  const orgDoc = await db.collection("organizations").doc(orgId).get();
  const orgData = orgDoc.data();

  if (!orgData?.stripeSubscriptionId) return;

  try {
    const stripe = new Stripe(stripeKey.value(), { apiVersion: "2026-01-28.clover" });

    const subscription = await stripe.subscriptions.retrieve(orgData.stripeSubscriptionId);
    const meteredItem = subscription.items.data.find(
      (item: Stripe.SubscriptionItem) => item.price.recurring?.usage_type === "metered",
    );

    if (meteredItem) {
      await stripe.billing.meterEvents.create({
        event_name: eventType,
        payload: {
          stripe_customer_id: orgData.stripeCustomerId ?? "",
          value: "1",
        },
      });
    }
  } catch (err) {
    console.error(`Metering failed for org ${orgId}:`, err);
  }
}
