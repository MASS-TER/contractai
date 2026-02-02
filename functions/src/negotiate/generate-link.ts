import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import * as admin from "firebase-admin";
import * as crypto from "crypto";
import sgMail from "@sendgrid/mail";

const sendgridApiKey = defineSecret("SENDGRID_API_KEY");

/** Roles allowed to generate a negotiation link. */
const ALLOWED_ROLES = ["legal", "admin", "owner"] as const;

interface GenerateLinkRequest {
  contractId: string;
  projectId: string;
  orgId: string;
  guestEmail: string;
  permissions: string[];
  expiryHours: number;
}

interface GenerateLinkResponse {
  token: string;
}

/**
 * US-024 / US-025 -- Generate a magic-link token for guest negotiation
 * and deliver it to the guest via SendGrid email.
 *
 * Caller must be authenticated with a custom-claim role of
 * 'legal', 'admin', or 'owner'.
 */
export const generateNegotiationLink = onCall<
  GenerateLinkRequest,
  Promise<GenerateLinkResponse>
>(
  { secrets: [sendgridApiKey] },
  async (request) => {
    // ── Auth guard ──────────────────────────────────────────────
    const auth = request.auth;
    if (!auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }

    const role = (auth.token?.role as string) ?? "";
    if (!ALLOWED_ROLES.includes(role as typeof ALLOWED_ROLES[number])) {
      throw new HttpsError(
        "permission-denied",
        "Caller must have role: legal, admin, or owner."
      );
    }

    // ── Input validation ────────────────────────────────────────
    const {
      contractId,
      projectId,
      orgId,
      guestEmail,
      permissions,
      expiryHours,
    } = request.data;

    if (!contractId || typeof contractId !== "string") {
      throw new HttpsError("invalid-argument", "contractId is required.");
    }
    if (!projectId || typeof projectId !== "string") {
      throw new HttpsError("invalid-argument", "projectId is required.");
    }
    if (!orgId || typeof orgId !== "string") {
      throw new HttpsError("invalid-argument", "orgId is required.");
    }
    if (!guestEmail || typeof guestEmail !== "string") {
      throw new HttpsError("invalid-argument", "guestEmail is required.");
    }
    if (!Array.isArray(permissions) || permissions.length === 0) {
      throw new HttpsError(
        "invalid-argument",
        "permissions must be a non-empty array."
      );
    }
    if (typeof expiryHours !== "number" || expiryHours <= 0) {
      throw new HttpsError(
        "invalid-argument",
        "expiryHours must be a positive number."
      );
    }

    // ── Token generation ────────────────────────────────────────
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiryMs = Date.now() + expiryHours * 3600 * 1000;

    // ── Store hashed token in Firestore ─────────────────────────
    await admin
      .firestore()
      .collection("negotiation_tokens")
      .doc(tokenHash)
      .set({
        contractId,
        orgId,
        projectId,
        guestEmail,
        permissions,
        expiry: expiryMs,
        createdBy: auth.uid,
        revoked: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // ── Send email via SendGrid (fire-and-forget) ───────────────
    const senderName =
      auth.token?.name ?? auth.token?.email ?? "A team member";
    const magicLink = `https://app.pactly.io/negotiate?token=${rawToken}`;

    sendEmail(senderName, guestEmail, magicLink).catch((err) => {
      console.error("SendGrid email delivery failed:", err);
    });

    return { token: rawToken };
  }
);

// ── Private helper ──────────────────────────────────────────────
async function sendEmail(
  senderName: string,
  recipientEmail: string,
  magicLink: string
): Promise<void> {
  sgMail.setApiKey(sendgridApiKey.value());

  const msg: sgMail.MailDataRequired = {
    to: recipientEmail,
    from: {
      email: "no-reply@pactly.io",
      name: "Pactly CLM",
    },
    subject: `${senderName} invited you to negotiate a contract`,
    html: buildEmailHtml(senderName, magicLink),
  };

  await sgMail.send(msg);
}

function buildEmailHtml(senderName: string, magicLink: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Contract Negotiation Invitation</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:40px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background-color:#1a73e8;padding:28px 40px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:600;">Pactly CLM</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 40px 20px;">
              <p style="margin:0 0 16px;color:#333333;font-size:16px;line-height:1.6;">
                Hello,
              </p>
              <p style="margin:0 0 16px;color:#333333;font-size:16px;line-height:1.6;">
                <strong>${senderName}</strong> has invited you to review and negotiate a contract on Pactly. Click the button below to open the contract securely.
              </p>
            </td>
          </tr>
          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding:8px 40px 36px;">
              <a href="${magicLink}" target="_blank" rel="noopener noreferrer"
                 style="display:inline-block;background-color:#1a73e8;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:14px 36px;border-radius:6px;">
                Open Contract
              </a>
            </td>
          </tr>
          <!-- Footer note -->
          <tr>
            <td style="padding:0 40px 36px;">
              <p style="margin:0;color:#888888;font-size:13px;line-height:1.5;">
                If the button does not work, copy and paste this link into your browser:<br/>
                <a href="${magicLink}" style="color:#1a73e8;word-break:break-all;">${magicLink}</a>
              </p>
            </td>
          </tr>
          <!-- Divider + legal -->
          <tr>
            <td style="padding:0 40px 24px;">
              <hr style="border:none;border-top:1px solid #e8e8e8;margin:0 0 16px;" />
              <p style="margin:0;color:#aaaaaa;font-size:12px;line-height:1.5;">
                This link is unique to you. Do not share it with others.
                If you did not expect this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}
