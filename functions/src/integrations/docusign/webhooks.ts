/**
 * US-074 -- DocuSign Connect Webhook Handler
 */

import { onRequest } from "firebase-functions/v2/https";
import { getFirestore } from "firebase-admin/firestore";
import { createHmac } from "crypto";
import { defineSecret } from "firebase-functions/params";

const DOCUSIGN_HMAC_KEY = defineSecret("DOCUSIGN_HMAC_KEY");

export const docusignWebhook = onRequest(
  { region: "us-central1", secrets: [DOCUSIGN_HMAC_KEY] },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    // Verify HMAC signature — MANDATORY
    const signature = req.headers["x-docusign-signature-1"] as string;
    if (!signature) {
      res.status(401).send("Missing signature header");
      return;
    }
    const hmac = createHmac("sha256", DOCUSIGN_HMAC_KEY.value());
    hmac.update(JSON.stringify(req.body));
    const expected = hmac.digest("base64");
    if (signature !== expected) {
      res.status(401).send("Invalid signature");
      return;
    }

    const db = getFirestore();
    const event = req.body;
    const envelopeId = event?.data?.envelopeId ?? event?.envelopeId;
    const eventType = event?.event ?? event?.status;

    if (!envelopeId) {
      res.status(400).send("Missing envelopeId");
      return;
    }

    // Find signature document by external ID
    const signaturesSnap = await db
      .collectionGroup("signatures")
      .where("externalId", "==", envelopeId)
      .where("provider", "==", "docusign")
      .limit(1)
      .get();

    if (signaturesSnap.empty) {
      res.status(404).send("Signature not found");
      return;
    }

    const sigDoc = signaturesSnap.docs[0];
    const sigData = sigDoc.data();

    // Map DocuSign event to our status
    const statusMap: Record<string, string> = {
      "envelope-sent": "sent",
      "envelope-delivered": "viewed",
      "envelope-completed": "signed",
      "envelope-declined": "declined",
      "envelope-voided": "voided",
      sent: "sent",
      delivered: "viewed",
      completed: "signed",
      declined: "declined",
      voided: "voided",
    };

    const newStatus = statusMap[eventType] ?? sigData.status;

    // Update individual signer statuses if available
    const updatedSigners = [...(sigData.signers ?? [])];
    const recipients = event?.data?.envelopeSummary?.recipients?.signers ?? [];
    for (const recipient of recipients) {
      const idx = updatedSigners.findIndex(
        (s: any) => s.email === recipient.email,
      );
      if (idx >= 0) {
        updatedSigners[idx] = {
          ...updatedSigners[idx],
          status: statusMap[recipient.status?.toLowerCase()] ?? updatedSigners[idx].status,
          signedAt: recipient.signedDateTime ? new Date(recipient.signedDateTime) : updatedSigners[idx].signedAt,
        };
      }
    }

    await sigDoc.ref.update({
      status: newStatus,
      signers: updatedSigners,
    });

    // If all signed, update contract status
    if (newStatus === "signed") {
      const contractId = sigData.contractId;
      // Find and update the contract
      const contractsSnap = await db
        .collectionGroup("contracts")
        .where("__name__", ">=", contractId)
        .limit(1)
        .get();

      if (!contractsSnap.empty) {
        const contractDoc = contractsSnap.docs[0];
        await contractDoc.ref.update({
          status: "active",
          "dates.signedDate": new Date(),
          updatedAt: new Date(),
        });
      }
    }

    res.status(200).json({ received: true });
  },
);
