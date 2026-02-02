/**
 * US-075 -- Central Notification Service
 *
 * Dispatches notifications via email (SendGrid), in-app (Firestore),
 * and optionally Slack/Teams when integrations are active.
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import sgMail from "@sendgrid/mail";

export type NotificationType =
  | "approval_requested"
  | "contract_signed"
  | "task_assigned"
  | "review_completed"
  | "renewal_reminder"
  | "magic_link_sent";

interface NotificationPayload {
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  link: string;
}

/**
 * Send a notification across all configured channels.
 */
export async function sendNotification(
  type: NotificationType,
  orgId: string,
  recipientIds: string[],
  payload: NotificationPayload,
): Promise<void> {
  const db = getFirestore();

  // 1. In-app notifications
  for (const userId of recipientIds) {
    await db
      .collection("organizations").doc(orgId)
      .collection("members").doc(userId)
      .collection("notifications")
      .add({
        type,
        ...payload,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
  }

  // 2. Email via SendGrid
  const apiKey = process.env.SENDGRID_API_KEY;
  if (apiKey) {
    sgMail.setApiKey(apiKey);
    // Look up recipient emails
    for (const userId of recipientIds) {
      const memberSnap = await db
        .collection("organizations").doc(orgId)
        .collection("members").doc(userId)
        .get();
      const email = memberSnap.data()?.email;
      if (email) {
        await sgMail.send({
          to: email,
          from: "notifications@pactly.app",
          subject: payload.title,
          html: `<p>${payload.message}</p><p><a href="${payload.link}">View in Pactly</a></p>`,
        }).catch((err) => console.error("SendGrid error:", err));
      }
    }
  }

  // 3. Slack (if connected)
  await dispatchToSlack(db, orgId, payload);

  // 4. Teams (if connected)
  await dispatchToTeams(db, orgId, payload);
}

async function dispatchToSlack(
  db: FirebaseFirestore.Firestore,
  orgId: string,
  payload: NotificationPayload,
): Promise<void> {
  const integrationSnap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("slack")
    .get();
  if (!integrationSnap.exists || integrationSnap.data()?.status !== "active") return;

  const webhookUrl = integrationSnap.data()?.config?.webhookUrl;
  if (!webhookUrl) return;

  await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      blocks: [
        { type: "header", text: { type: "plain_text", text: payload.title } },
        { type: "section", text: { type: "mrkdwn", text: payload.message } },
        {
          type: "actions",
          elements: [{
            type: "button",
            text: { type: "plain_text", text: "View in Pactly" },
            url: payload.link,
          }],
        },
      ],
    }),
  }).catch((err) => console.error("Slack webhook error:", err));
}

async function dispatchToTeams(
  db: FirebaseFirestore.Firestore,
  orgId: string,
  payload: NotificationPayload,
): Promise<void> {
  const integrationSnap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("teams")
    .get();
  if (!integrationSnap.exists || integrationSnap.data()?.status !== "active") return;

  const webhookUrl = integrationSnap.data()?.config?.webhookUrl;
  if (!webhookUrl) return;

  await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "message",
      attachments: [{
        contentType: "application/vnd.microsoft.card.adaptive",
        content: {
          $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
          type: "AdaptiveCard",
          version: "1.4",
          body: [
            { type: "TextBlock", text: payload.title, weight: "Bolder", size: "Medium" },
            { type: "TextBlock", text: payload.message, wrap: true },
          ],
          actions: [{
            type: "Action.OpenUrl",
            title: "View in Pactly",
            url: payload.link,
          }],
        },
      }],
    }),
  }).catch((err) => console.error("Teams webhook error:", err));
}
