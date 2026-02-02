import { onRequest } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

admin.initializeApp();

/**
 * Placeholder Cloud Function - health check endpoint.
 * Returns a simple JSON response confirming the API is running.
 */
export const helloWorld = onRequest((req, res) => {
  res.json({
    status: "ok",
    message: "PactlyCLM Cloud Functions are running.",
  });
});

export { onMemberCreated } from "./auth/on-create";

// ── Negotiation magic-link functions (US-024, US-025, US-027) ───
export { generateNegotiationLink } from "./negotiate/generate-link";
export { validateNegotiationToken } from "./negotiate/validate-token";
export { revokeNegotiationLink } from "./negotiate/revoke-link";

// ── AI review pipeline (US-045) ──────────────────────────────────
export { reviewContract } from "./ai/review-contract";

// ── AI chat & research functions (US-054, US-056) ────────────────
export { chatWithContract } from "./ai/chat-with-contract";
export { validateClause } from "./ai/validate-clause";

// ── AI-powered task extraction on upload (US-051) ────────────────
export { extractTasks } from "./ai/task-extract";

// ── MSA vs SOW conflict detection (US-059) ───────────────────────
export { detectConflicts } from "./ai/detect-conflicts";

// ── Scheduled functions (US-058, US-077) ──────────────────────────
export { resetMonthlyUsage } from "./scheduled/usage-reset";
export { sendRenewalReminders } from "./scheduled/renewal-reminders";

// ── Workflow triggers (US-067) ────────────────────────────────────
export { onContractStatusChange } from "./workflows/triggers";

// ── Public REST API (US-081, US-082, US-083) ─────────────────────
import { app as apiApp } from "./api/app";
export const api = onRequest(apiApp);
export { generateApiKey } from "./api/generate-api-key";

// ── DocuSign webhook handler (US-074) ─────────────────────────────
export { docusignWebhook } from "./integrations/docusign/webhooks";

// ── Billing (US-085, US-086) ──────────────────────────────────────
export { createCheckoutSession } from "./billing/checkout";
export { createPortalSession } from "./billing/portal";
export { stripeWebhook } from "./billing/webhooks";

// ── SSO configuration (US-090) ────────────────────────────────────
export { configureSsoProvider } from "./auth/sso-setup";

// ── Audit log (US-091) ────────────────────────────────────────────
export { auditLogger } from "./audit/logger";
export { archiveAuditLogs } from "./scheduled/audit-archive";

// ── Dashboard data bundles (US-094) ───────────────────────────────
export { generateDashboardBundle } from "./scheduled/dashboard-bundle";
