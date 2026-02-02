/**
 * US-045 -- AI Review Pipeline Cloud Function
 *
 * Orchestrates a full AI-powered contract review:
 *   1. Validates caller authentication and role
 *   2. Checks organisation AI review quota
 *   3. Downloads the contract file from Firebase Storage
 *   4. Parses the document to plain text
 *   5. Creates / reuses a Vertex AI context cache
 *   6. Optionally loads organisation playbook rules
 *   7. Sends the contract to Gemini 2.5 Pro for analysis
 *   8. Validates the structured response with Zod
 *   9. Persists the review results and updates the contract risk score
 *  10. Increments the organisation's AI review usage counter
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import { ResponseSchema } from "@google-cloud/vertexai";

import { GeminiClient } from "./gemini.client.js";
import { getOrCreateCache } from "./context-cache.js";
import {
  ReviewResultSchema,
  ReviewResultJsonSchema,
} from "./schemas/review-result.schema.js";
import { getReviewPrompt } from "./prompts/review.prompt.js";
import { parseDocument } from "../documents/parser.js";

// ── Constants ──────────────────────────────────────────────────────

/** Roles authorised to trigger an AI review. */
const ALLOWED_ROLES = ["legal", "admin", "owner"] as const;

/** Gemini 2.5 Pro pricing (USD per token). */
const PRO_INPUT_COST_PER_TOKEN = 1.25 / 1_000_000;
const PRO_OUTPUT_COST_PER_TOKEN = 10.0 / 1_000_000;

// ── Request / Response types ───────────────────────────────────────

interface ReviewContractRequest {
  contractId: string;
  projectId: string;
  orgId: string;
  versionId: string;
  playbookId?: string;
}

interface ReviewContractResponse {
  reviewId: string;
}

// ── Cloud Function ─────────────────────────────────────────────────

/**
 * `reviewContract` -- callable 2nd-gen Cloud Function.
 *
 * Accepts a contract reference, runs it through the Gemini 2.5 Pro
 * review pipeline, and persists the structured results in Firestore.
 */
export const reviewContract = onCall<
  ReviewContractRequest,
  Promise<ReviewContractResponse>
>(
  {
    timeoutSeconds: 540,   // 9 minutes -- large contracts may take a while
    memory: "1GiB",
  },
  async (request) => {
    // ── Auth guard ──────────────────────────────────────────────
    const auth = request.auth;
    if (!auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }

    const role = (auth.token?.role as string) ?? "";
    if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
      throw new HttpsError(
        "permission-denied",
        "Caller must have role: legal, admin, or owner.",
      );
    }

    // ── Input validation ────────────────────────────────────────
    const { contractId, projectId, orgId, versionId, playbookId } =
      request.data;

    if (!contractId || typeof contractId !== "string") {
      throw new HttpsError("invalid-argument", "contractId is required.");
    }
    if (!projectId || typeof projectId !== "string") {
      throw new HttpsError("invalid-argument", "projectId is required.");
    }
    if (!orgId || typeof orgId !== "string") {
      throw new HttpsError("invalid-argument", "orgId is required.");
    }
    if (!versionId || typeof versionId !== "string") {
      throw new HttpsError("invalid-argument", "versionId is required.");
    }
    if (playbookId !== undefined && typeof playbookId !== "string") {
      throw new HttpsError("invalid-argument", "playbookId must be a string.");
    }

    // ── Firestore / Storage references ──────────────────────────
    const db = admin.firestore();
    const storage = admin.storage();

    const orgRef = db.collection("organizations").doc(orgId);
    const reviewsCol = db.collection(
      `organizations/${orgId}/projects/${projectId}/contracts/${contractId}/reviews`,
    );
    const contractRef = db.doc(
      `organizations/${orgId}/projects/${projectId}/contracts/${contractId}`,
    );

    // ── Step (a): Check org AI review quota ─────────────────────
    const orgSnap = await orgRef.get();
    if (!orgSnap.exists) {
      throw new HttpsError("not-found", "Organisation not found.");
    }

    const orgData = orgSnap.data()!;
    const aiReviewsUsed: number = orgData.usage?.aiReviewsUsed ?? 0;
    const aiReviewsPerMonth: number = orgData.limits?.aiReviewsPerMonth ?? 0;

    if (aiReviewsUsed >= aiReviewsPerMonth) {
      throw new HttpsError(
        "resource-exhausted",
        "Organisation has reached its monthly AI review quota.",
      );
    }

    // ── Step (b): Create review document with status: processing ─
    const reviewRef = reviewsCol.doc();
    const reviewId = reviewRef.id;

    await reviewRef.set({
      status: "processing",
      contractId,
      projectId,
      orgId,
      versionId,
      playbookId: playbookId ?? null,
      createdBy: auth.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    try {
      // ── Step (c): Download file from Storage ──────────────────
      const filePath = `contracts/${contractId}/versions/${versionId}`;
      const bucket = storage.bucket();
      const file = bucket.file(filePath);

      const [fileBuffer] = await file.download();

      // Determine file type from metadata or file name
      const [metadata] = await file.getMetadata();
      const contentType: string =
        (metadata.contentType as string) ?? "";
      const fileType = resolveFileType(contentType, filePath);

      // ── Step (d): Parse document to text ──────────────────────
      const parsed = await parseDocument(fileBuffer, fileType);

      // ── Step (e): Get or create context cache ─────────────────
      const cachedContent = await getOrCreateCache(contractId, parsed.text);

      // ── Step (f): Load playbook rules if requested ────────────
      let playbookRules: string | undefined;
      if (playbookId) {
        const playbookSnap = await db
          .doc(`organizations/${orgId}/playbooks/${playbookId}`)
          .get();

        if (playbookSnap.exists) {
          playbookRules = playbookSnap.data()?.rules as string | undefined;
        }
      }

      // ── Step (g): Send to Gemini 2.5 Pro ──────────────────────
      const systemInstruction = getReviewPrompt(playbookRules);
      const userPrompt =
        `Review the following contract text and return your analysis as JSON:\n\n${parsed.text}`;

      const gemini = new GeminiClient();
      const result = await gemini.generateWithPro(userPrompt, systemInstruction, {
        jsonSchema: ReviewResultJsonSchema as unknown as ResponseSchema,
        cachedContent,
      });

      // ── Step (h): Validate response with Zod ─────────────────
      const parsedResponse = JSON.parse(result.text) as unknown;
      const reviewResult = ReviewResultSchema.parse(parsedResponse);

      // ── Cost calculation ──────────────────────────────────────
      const inputCost = result.usage.inputTokens * PRO_INPUT_COST_PER_TOKEN;
      const outputCost = result.usage.outputTokens * PRO_OUTPUT_COST_PER_TOKEN;
      const costUsd = Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000;

      // ── Step (i): Update review document with results ─────────
      await reviewRef.update({
        status: "completed",
        result: reviewResult,
        tokenUsage: {
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          cachedTokens: result.usage.cachedTokens,
        },
        costUsd,
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // ── Step (j): Update contract riskScore ───────────────────
      await contractRef.update({
        riskScore: reviewResult.riskScore,
        lastReviewId: reviewId,
        lastReviewedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // ── Step (k): Increment org AI usage ──────────────────────
      await orgRef.update({
        "usage.aiReviewsUsed": admin.firestore.FieldValue.increment(1),
      });

      return { reviewId };
    } catch (error: unknown) {
      // ── Error handling: mark review as failed ─────────────────
      const message =
        error instanceof Error ? error.message : String(error);

      await reviewRef.update({
        status: "failed",
        error: message,
        failedAt: admin.firestore.FieldValue.serverTimestamp(),
      }).catch((updateErr) => {
        console.error("Failed to update review status to 'failed':", updateErr);
      });

      // Re-throw HttpsErrors as-is so the client gets a meaningful code.
      if (error instanceof HttpsError) {
        throw error;
      }

      throw new HttpsError(
        "internal",
        `AI review pipeline failed: ${message}`,
      );
    }
  },
);

// ── Helpers ──────────────────────────────────────────────────────────

/**
 * Resolve the document file type from the content-type header or file
 * path extension. Throws if the type is unsupported.
 */
function resolveFileType(
  contentType: string,
  filePath: string,
): "pdf" | "docx" {
  if (
    contentType === "application/pdf" ||
    filePath.toLowerCase().endsWith(".pdf")
  ) {
    return "pdf";
  }

  if (
    contentType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    filePath.toLowerCase().endsWith(".docx")
  ) {
    return "docx";
  }

  throw new HttpsError(
    "invalid-argument",
    `Unsupported file type. Expected PDF or DOCX but got content-type: "${contentType}".`,
  );
}
