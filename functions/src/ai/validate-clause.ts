/**
 * US-056 -- Validate Clause (Perplexity-powered legal research)
 *
 * 2nd-gen onCall Cloud Function that checks the enforceability of a
 * contract clause in a given jurisdiction by querying Perplexity
 * Sonar Pro.  Results are cached in a Firestore `research_cache`
 * collection for 24 hours to avoid redundant API calls.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import * as crypto from "crypto";
import {
  queryPerplexity,
  PERPLEXITY_API_KEY,
  PerplexityCitation,
} from "./perplexity.client.js";

// ── Constants ────────────────────────────────────────────────────

/** Research cache entries older than this are considered stale. */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// ── Request / Response types ─────────────────────────────────────

interface ValidateClauseRequest {
  clauseText: string;
  jurisdiction: string;
  contractType: string;
  orgId: string;
}

interface ValidateClauseResponse {
  finding: string;
  citations: PerplexityCitation[];
  riskAssessment: string;
}

// ── Cloud Function ───────────────────────────────────────────────

export const validateClause = onCall<
  ValidateClauseRequest,
  Promise<ValidateClauseResponse>
>(
  {
    secrets: [PERPLEXITY_API_KEY],
    memory: "512MiB",
    timeoutSeconds: 60,
    region: "us-central1",
  },
  async (request) => {
    // ── Auth guard ────────────────────────────────────────────
    const auth = request.auth;
    if (!auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }

    // ── Input validation ─────────────────────────────────────
    const { clauseText, jurisdiction, contractType, orgId } = request.data;

    if (!clauseText || typeof clauseText !== "string") {
      throw new HttpsError("invalid-argument", "clauseText is required.");
    }
    if (!jurisdiction || typeof jurisdiction !== "string") {
      throw new HttpsError("invalid-argument", "jurisdiction is required.");
    }
    if (!contractType || typeof contractType !== "string") {
      throw new HttpsError("invalid-argument", "contractType is required.");
    }
    if (!orgId || typeof orgId !== "string") {
      throw new HttpsError("invalid-argument", "orgId is required.");
    }

    const db = admin.firestore();

    // ── Check org research credit quota ──────────────────────
    await assertResearchQuota(db, orgId);

    // ── Generate cache key ───────────────────────────────────
    const cacheKey = crypto
      .createHash("sha256")
      .update(clauseText + jurisdiction)
      .digest("hex");

    try {
      // ── Check research cache ─────────────────────────────────
      const cacheRef = db.collection("research_cache").doc(cacheKey);
      const cacheSnap = await cacheRef.get();

      if (cacheSnap.exists) {
        const cached = cacheSnap.data()!;
        const createdAt =
          cached.createdAt instanceof admin.firestore.Timestamp
            ? cached.createdAt.toMillis()
            : (cached.createdAt as number);

        if (Date.now() - createdAt < CACHE_TTL_MS) {
          return {
            finding: cached.finding as string,
            citations: cached.citations as PerplexityCitation[],
            riskAssessment: cached.riskAssessment as string,
          };
        }
      }

      // ── Query Perplexity Sonar Pro ───────────────────────────
      const systemPrompt = buildSystemPrompt();
      const userPrompt = buildUserPrompt(clauseText, jurisdiction, contractType);

      const perplexityResult = await queryPerplexity(userPrompt, systemPrompt);

      // ── Parse response ───────────────────────────────────────
      const parsed = parseResearchResponse(
        perplexityResult.content,
        perplexityResult.citations,
      );

      // ── Cache result ─────────────────────────────────────────
      await cacheRef.set({
        finding: parsed.finding,
        citations: parsed.citations.map((c) => ({
          title: c.title,
          url: c.url,
        })),
        riskAssessment: parsed.riskAssessment,
        clauseText,
        jurisdiction,
        contractType,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // ── Decrement org quota ──────────────────────────────────
      await db
        .collection("organizations")
        .doc(orgId)
        .update({
          researchCreditsUsed: admin.firestore.FieldValue.increment(1),
        });

      return parsed;
    } catch (err: unknown) {
      if (err instanceof HttpsError) {
        throw err;
      }

      console.error("validateClause failed:", err);
      throw new HttpsError(
        "internal",
        "An unexpected error occurred during clause validation.",
      );
    }
  },
);

// ── Private helpers ──────────────────────────────────────────────

/**
 * Verify the organisation has remaining research credits.
 */
async function assertResearchQuota(
  db: admin.firestore.Firestore,
  orgId: string,
): Promise<void> {
  const orgSnap = await db.collection("organizations").doc(orgId).get();

  if (!orgSnap.exists) {
    throw new HttpsError("not-found", "Organization not found.");
  }

  const orgData = orgSnap.data()!;
  const creditsUsed = (orgData.researchCreditsUsed as number) ?? 0;
  const creditsLimit = (orgData.researchCreditsLimit as number) ?? 100;

  if (creditsUsed >= creditsLimit) {
    throw new HttpsError(
      "resource-exhausted",
      "Organization has reached its research credit quota.",
    );
  }
}

/**
 * Build the system prompt for clause enforceability research.
 */
function buildSystemPrompt(): string {
  return `You are a legal research assistant specializing in contract law.
When analyzing a contract clause, you must:
1. Assess its enforceability in the specified jurisdiction.
2. Cite relevant statutes, case law, or regulatory guidance.
3. Identify potential risks or ambiguities.
4. Provide a concise risk assessment (Low, Medium, or High).

Structure your response in three clearly labeled sections:
**Finding:** (your enforceability analysis)
**Risk Assessment:** (Low, Medium, or High with a brief justification)
**Key Considerations:** (bullet points of notable risks or caveats)`;
}

/**
 * Build the user prompt that includes the clause, jurisdiction, and
 * contract type for context.
 */
function buildUserPrompt(
  clauseText: string,
  jurisdiction: string,
  contractType: string,
): string {
  return `Analyze the following contract clause for enforceability.

Jurisdiction: ${jurisdiction}
Contract Type: ${contractType}

Clause:
"""
${clauseText}
"""

Is this clause enforceable in ${jurisdiction}? What are the key legal considerations and risks?`;
}

/**
 * Parse the free-text Perplexity response into structured fields.
 */
function parseResearchResponse(
  content: string,
  citations: PerplexityCitation[],
): ValidateClauseResponse {
  // Extract the Finding section.
  const findingMatch = content.match(
    /\*\*Finding:\*\*\s*([\s\S]*?)(?=\*\*Risk Assessment:\*\*|$)/i,
  );
  const finding = findingMatch?.[1]?.trim() ?? content.trim();

  // Extract the Risk Assessment section.
  const riskMatch = content.match(
    /\*\*Risk Assessment:\*\*\s*([\s\S]*?)(?=\*\*Key Considerations:\*\*|$)/i,
  );
  const riskAssessment = riskMatch?.[1]?.trim() ?? "Unable to determine";

  return {
    finding,
    citations,
    riskAssessment,
  };
}
