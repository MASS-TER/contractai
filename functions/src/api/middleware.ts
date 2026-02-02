/**
 * US-081 -- Public REST API Middleware
 */

import { Request, Response, NextFunction } from "express";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "crypto";

export interface ApiRequest extends Request {
  orgId?: string;
  apiKeyPermissions?: string[];
}

const RATE_LIMIT = 100; // requests per minute

/**
 * API Key authentication middleware.
 * Reads x-api-key header, hashes it, looks up in Firestore.
 */
export async function apiKeyAuth(
  req: ApiRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const apiKey = req.headers["x-api-key"] as string;
  if (!apiKey) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Missing x-api-key header." } });
    return;
  }

  const hashedKey = createHash("sha256").update(apiKey).digest("hex");
  const db = getFirestore();

  // Look up API key across all organizations
  const keysSnap = await db
    .collectionGroup("apiKeys")
    .where("hashedKey", "==", hashedKey)
    .limit(1)
    .get();

  if (keysSnap.empty) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Invalid API key." } });
    return;
  }

  const keyDoc = keysSnap.docs[0];
  const keyData = keyDoc.data();

  // Check expiry
  if (keyData.expiresAt && keyData.expiresAt.toDate() < new Date()) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "API key expired." } });
    return;
  }

  // Extract orgId from document path: organizations/{orgId}/apiKeys/{keyId}
  const pathParts = keyDoc.ref.path.split("/");
  req.orgId = pathParts[1];
  req.apiKeyPermissions = keyData.permissions ?? [];

  // Update last used
  await keyDoc.ref.update({ lastUsedAt: new Date() });

  next();
}

/**
 * Rate limiting middleware.
 * Uses Firestore atomic counters for distributed rate limiting across function instances.
 */
export async function rateLimiter(
  req: ApiRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const orgId = req.orgId ?? "anonymous";
  const now = new Date();
  const minuteBucket = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${now.getUTCHours()}-${now.getUTCMinutes()}`;
  const db = getFirestore();
  const counterRef = db.collection("rateLimits").doc(`${orgId}_${minuteBucket}`);

  try {
    const result = await db.runTransaction(async (tx) => {
      const counterDoc = await tx.get(counterRef);
      const count = counterDoc.exists ? (counterDoc.data()?.count ?? 0) : 0;

      if (count >= RATE_LIMIT) {
        return { limited: true, count };
      }

      tx.set(counterRef, { count: count + 1, orgId, expiresAt: new Date(now.getTime() + 120_000) }, { merge: true });
      return { limited: false, count: count + 1 };
    });

    res.set("X-RateLimit-Limit", String(RATE_LIMIT));
    res.set("X-RateLimit-Remaining", String(Math.max(0, RATE_LIMIT - result.count)));

    if (result.limited) {
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: `Rate limit exceeded. Max ${RATE_LIMIT} requests per minute.`,
        },
      });
      return;
    }

    next();
  } catch (err) {
    // If rate limiting fails, allow the request but log the error
    console.error("Rate limiting error:", err);
    next();
  }
}
