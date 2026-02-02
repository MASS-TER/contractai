/**
 * US-084 -- Outgoing Webhook Dispatch
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createHmac } from "crypto";

interface WebhookEvent {
  type: string;
  data: Record<string, any>;
  timestamp: string;
}

/**
 * Validate webhook URL to prevent SSRF attacks.
 * Only allows HTTPS URLs to public endpoints.
 */
function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    // Block internal/private IPs and localhost
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("172.") ||
      hostname.endsWith(".internal") ||
      hostname === "metadata.google.internal" ||
      hostname === "169.254.169.254"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Dispatch an event to all active webhooks registered for the given event type.
 */
export async function dispatchWebhookEvent(
  orgId: string,
  eventType: string,
  data: Record<string, any>,
): Promise<void> {
  const db = getFirestore();

  const webhooksSnap = await db
    .collection("organizations").doc(orgId)
    .collection("webhooks")
    .where("isActive", "==", true)
    .get();

  for (const webhookDoc of webhooksSnap.docs) {
    const webhook = webhookDoc.data();
    const registeredEvents = webhook.events as string[];

    // Validate URL to prevent SSRF
    if (!isValidWebhookUrl(webhook.url)) {
      console.warn(`Skipping webhook ${webhookDoc.id}: invalid URL ${webhook.url}`);
      continue;
    }

    if (!registeredEvents.includes(eventType) && !registeredEvents.includes("*")) {
      continue;
    }

    const payload: WebhookEvent = {
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
    };

    await deliverWithRetry(
      webhook.url,
      webhook.secret,
      payload,
      webhookDoc.ref,
    );
  }
}

async function deliverWithRetry(
  url: string,
  secret: string,
  payload: WebhookEvent,
  webhookRef: FirebaseFirestore.DocumentReference,
  maxRetries = 3,
): Promise<void> {
  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Signature": signature,
          "X-Webhook-Event": payload.type,
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });

      await webhookRef.update({
        lastDelivery: {
          status: response.ok ? "success" : "failed",
          statusCode: response.status,
          timestamp: new Date(),
          attempt,
        },
      });

      if (response.ok) return;
    } catch (err) {
      await webhookRef.update({
        lastDelivery: {
          status: "failed",
          statusCode: 0,
          timestamp: new Date(),
          attempt,
          error: err instanceof Error ? err.message : "Unknown error",
        },
      });
    }

    // Exponential backoff
    if (attempt < maxRetries) {
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1000));
    }
  }
}
