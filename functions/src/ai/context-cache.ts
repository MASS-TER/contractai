/**
 * US-044 -- Vertex AI Context Caching
 *
 * Manages explicit context caches for contract documents using the
 * Vertex AI CachedContent API. Caching large contract text avoids
 * re-tokenising the same content on every request, which reduces
 * latency and cost for multi-turn interactions (e.g., chat, follow-up
 * analysis).
 *
 * Cache IDs are persisted on the Firestore contract document so that
 * subsequent Cloud Function invocations can reuse the same cache.
 */

import { VertexAI, CachedContent } from "@google-cloud/vertexai";
import * as admin from "firebase-admin";

// ── Constants ──────────────────────────────────────────────────────

/** Default TTL for cached content (in seconds). */
const DEFAULT_TTL_SECONDS = 3600;

/** Default model used when creating a cache (must match the model used at inference time). */
const DEFAULT_MODEL = "gemini-2.5-pro";

// ── Lazy singleton VertexAI instance ──────────────────────────────

let vertexInstance: VertexAI | null = null;

function getVertexAI(): VertexAI {
  if (!vertexInstance) {
    const project = process.env.GCLOUD_PROJECT ?? "pactly-clm";
    const location = process.env.VERTEX_LOCATION ?? "us-central1";
    vertexInstance = new VertexAI({ project, location });
  }
  return vertexInstance;
}

// ── Public API ────────────────────────────────────────────────────

/**
 * Creates an explicit Vertex AI context cache containing the supplied
 * contract text.
 *
 * @param contractText - The full text of the contract to cache.
 * @param model        - Gemini model name the cache will be used with.
 *                       Defaults to {@link DEFAULT_MODEL}.
 * @param ttlSeconds   - Time-to-live in seconds. Defaults to
 *                       {@link DEFAULT_TTL_SECONDS} (1 hour).
 * @returns The server-generated cache resource name (used as the
 *          `cachedContent` parameter in subsequent generation calls).
 */
export async function createContractCache(
  contractText: string,
  model: string = DEFAULT_MODEL,
  ttlSeconds: number = DEFAULT_TTL_SECONDS,
): Promise<string> {
  const vertex = getVertexAI();

  const cachedContent: CachedContent = {
    model,
    displayName: `contract-cache-${Date.now()}`,
    systemInstruction: {
      role: "user",
      parts: [
        {
          text: "You are a legal AI assistant. The following is the full text of a contract. Use it as context for all subsequent requests.",
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: contractText }],
      },
    ],
    ttl: `${ttlSeconds}s`,
  };

  const created = await vertex.preview.cachedContents.create(cachedContent);

  if (!created.name) {
    throw new Error("Vertex AI did not return a cache resource name.");
  }

  return created.name;
}

/**
 * Returns an existing Vertex AI cache for the given contract, or creates
 * a new one if no valid cache is found.
 *
 * The cache resource name is stored on the Firestore contract document
 * (`geminiCacheId` field) so it can be reused across invocations.
 *
 * @param contractId   - Firestore document ID of the contract.
 * @param contractText - The full text of the contract (used if a new
 *                       cache must be created).
 * @returns The cache resource name.
 */
export async function getOrCreateCache(
  contractId: string,
  contractText: string,
  orgId?: string,
  projectId?: string,
): Promise<string> {
  const db = admin.firestore();
  const contractRef = orgId && projectId
    ? db.collection("organizations").doc(orgId)
        .collection("projects").doc(projectId)
        .collection("contracts").doc(contractId)
    : db.collection("contracts").doc(contractId);
  const snap = await contractRef.get();

  const existingCacheId: string | undefined = snap.data()?.geminiCacheId;

  // If the document already has a cache ID, validate that the cache still
  // exists on the Vertex AI side. If validation fails, fall through and
  // create a new cache.
  if (existingCacheId) {
    try {
      const cached = await getVertexAI().preview.cachedContents.get(
        existingCacheId,
      );

      // Check that the cache hasn't expired.
      if (cached.expireTime) {
        const expiry = new Date(cached.expireTime).getTime();
        if (expiry > Date.now()) {
          return existingCacheId;
        }
      }
    } catch {
      // Cache no longer exists or is invalid -- will create a new one.
      console.warn(
        `Existing cache ${existingCacheId} for contract ${contractId} is invalid or expired. Creating a new one.`,
      );
    }
  }

  // Create a fresh cache and persist the ID.
  const newCacheId = await createContractCache(contractText);
  await contractRef.set({ geminiCacheId: newCacheId }, { merge: true });

  return newCacheId;
}

/**
 * Extends the TTL of an existing cached content resource.
 *
 * @param cacheName - The full resource name of the cached content.
 * @param newTtl    - New TTL in seconds. Defaults to
 *                    {@link DEFAULT_TTL_SECONDS}.
 */
export async function extendCacheTtl(
  cacheName: string,
  newTtl: number = DEFAULT_TTL_SECONDS,
): Promise<void> {
  const vertex = getVertexAI();

  await vertex.preview.cachedContents.update(
    {
      name: cacheName,
      ttl: `${newTtl}s`,
    },
    ["ttl"],
  );
}

/**
 * Deletes a cached content resource from Vertex AI.
 *
 * @param cacheName - The full resource name of the cached content to
 *                    delete.
 */
export async function deleteCache(cacheName: string): Promise<void> {
  const vertex = getVertexAI();
  await vertex.preview.cachedContents.delete(cacheName);
}
