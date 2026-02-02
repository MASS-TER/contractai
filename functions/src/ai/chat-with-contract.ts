/**
 * US-054 -- Chat with Contract
 *
 * 2nd-gen onCall Cloud Function that lets authenticated users ask
 * questions about a specific contract. Uses Gemini 2.5 Pro with
 * Vertex AI context caching so the full contract text is tokenised
 * only once and reused across follow-up messages.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import { GeminiClient } from "./gemini.client.js";
import { getOrCreateCache, extendCacheTtl } from "./context-cache.js";
import { getChatPrompt } from "./prompts/chat.prompt.js";

// ── Request / Response types ─────────────────────────────────────

interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatWithContractRequest {
  contractId: string;
  orgId: string;
  projectId: string;
  userMessage: string;
  conversationHistory: ConversationMessage[];
}

interface ChatWithContractResponse {
  answer: string;
  citations: string[];
  tokenUsage: {
    input: number;
    output: number;
    cached: number;
  };
}

// ── Cloud Function ───────────────────────────────────────────────

export const chatWithContract = onCall<
  ChatWithContractRequest,
  Promise<ChatWithContractResponse>
>(
  {
    memory: "1GiB",
    timeoutSeconds: 120,
    region: "us-central1",
  },
  async (request) => {
    // ── Auth guard ────────────────────────────────────────────
    const auth = request.auth;
    if (!auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }

    // ── Input validation ─────────────────────────────────────
    const { contractId, orgId, projectId, userMessage, conversationHistory } =
      request.data;

    if (!contractId || typeof contractId !== "string") {
      throw new HttpsError("invalid-argument", "contractId is required.");
    }
    if (!orgId || typeof orgId !== "string") {
      throw new HttpsError("invalid-argument", "orgId is required.");
    }
    if (!projectId || typeof projectId !== "string") {
      throw new HttpsError("invalid-argument", "projectId is required.");
    }
    if (!userMessage || typeof userMessage !== "string") {
      throw new HttpsError("invalid-argument", "userMessage is required.");
    }
    if (!Array.isArray(conversationHistory)) {
      throw new HttpsError(
        "invalid-argument",
        "conversationHistory must be an array.",
      );
    }

    const db = admin.firestore();

    try {
      // ── Resolve or create context cache ──────────────────────
      const contractRef = db
        .collection("organizations").doc(orgId)
        .collection("projects").doc(projectId)
        .collection("contracts").doc(contractId);
      const contractSnap = await contractRef.get();

      if (!contractSnap.exists) {
        throw new HttpsError("not-found", "Contract not found.");
      }

      const contractData = contractSnap.data()!;
      let cacheId: string = contractData.geminiCacheId ?? "";

      if (!cacheId) {
        // No cache yet -- load the contract text from the latest version.
        const contractText = await loadContractText(db, orgId, projectId, contractId);
        cacheId = await getOrCreateCache(contractId, contractText, orgId, projectId);
      }

      // ── Build the prompt ───────────────────────────────────────
      const systemPrompt = getChatPrompt();
      const prompt = buildConversationPrompt(conversationHistory, userMessage);

      // ── Call Gemini 2.5 Pro ────────────────────────────────────
      const gemini = new GeminiClient();
      const result = await gemini.generateWithPro(prompt, systemPrompt, {
        cachedContent: cacheId,
      });

      // ── Extend cache TTL to keep it alive for follow-ups ───────
      await extendCacheTtl(cacheId).catch((err) => {
        console.warn("Failed to extend cache TTL:", err);
      });

      // ── Extract inline citations from the response ─────────────
      const citations = extractCitations(result.text);

      return {
        answer: result.text,
        citations,
        tokenUsage: {
          input: result.usage.inputTokens,
          output: result.usage.outputTokens,
          cached: result.usage.cachedTokens,
        },
      };
    } catch (err: unknown) {
      // Re-throw HttpsErrors as-is so the client receives the correct code.
      if (err instanceof HttpsError) {
        throw err;
      }

      console.error("chatWithContract failed:", err);
      throw new HttpsError(
        "internal",
        "An unexpected error occurred while processing your question.",
      );
    }
  },
);

// ── Private helpers ──────────────────────────────────────────────

/**
 * Load the contract's plain text from the latest version subcollection
 * document. Falls back to the `text` field on the contract document itself.
 */
async function loadContractText(
  db: admin.firestore.Firestore,
  orgId: string,
  projectId: string,
  contractId: string,
): Promise<string> {
  const contractPath = db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts").doc(contractId);

  // Try the versions subcollection first (ordered by createdAt desc).
  const versionsSnap = await contractPath
    .collection("versions")
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();

  if (!versionsSnap.empty) {
    const latestVersion = versionsSnap.docs[0].data();
    if (latestVersion.text && typeof latestVersion.text === "string") {
      return latestVersion.text;
    }
  }

  // Fall back to the root contract document.
  const contractSnap = await contractPath.get();
  const text = contractSnap.data()?.text;

  if (!text || typeof text !== "string") {
    throw new HttpsError(
      "failed-precondition",
      "Contract text is not available. Please upload or parse the document first.",
    );
  }

  return text;
}

/**
 * Assemble the full user prompt by replaying conversation history
 * followed by the new user message.
 */
function buildConversationPrompt(
  history: ConversationMessage[],
  newMessage: string,
): string {
  const parts: string[] = [];

  for (const msg of history) {
    const label = msg.role === "user" ? "User" : "Assistant";
    parts.push(`${label}: ${msg.content}`);
  }

  parts.push(`User: ${newMessage}`);

  return parts.join("\n\n");
}

/**
 * Extract section/clause references from the AI response text.
 * Matches patterns like "Section 4.2", "Clause 7", "Article III", etc.
 */
function extractCitations(text: string): string[] {
  const pattern =
    /(?:Section|Clause|Article|Paragraph|Schedule|Exhibit|Appendix|Annex)\s+[\dA-Z][.\w]*/gi;
  const matches = text.match(pattern) ?? [];

  // De-duplicate while preserving order.
  return [...new Set(matches)];
}
