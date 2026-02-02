/**
 * US-059 -- MSA vs SOW Conflict Detection Cloud Function
 *
 * Compares two contracts from the same project using Gemini 2.5 Pro
 * to identify conflicts, inconsistencies, and gaps.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { GeminiClient } from "./gemini.client";
import { getConflictDetectPrompt } from "./prompts/conflict-detect.prompt";
import { parseDocument } from "../documents/parser";
import { getOrCreateCache } from "./context-cache";

interface ConflictResult {
  clause: string;
  conflictsWith: string;
  details: string;
}

interface DetectConflictsRequest {
  projectId: string;
  contractIdA: string;
  contractIdB: string;
}

interface DetectConflictsResponse {
  conflicts: ConflictResult[];
  summary: string;
  conflictCount: number;
}

export const detectConflicts = onCall<DetectConflictsRequest>(
  { region: "us-central1", memory: "1GiB", timeoutSeconds: 300 },
  async (request) => {
    // Auth check
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Must be authenticated.");
    }
    const orgId = request.auth.token["orgId"] as string;
    const role = request.auth.token["role"] as string;
    if (!orgId || !["legal", "admin", "owner"].includes(role)) {
      throw new HttpsError("permission-denied", "Insufficient permissions.");
    }

    const { projectId, contractIdA, contractIdB } = request.data;
    if (!projectId || !contractIdA || !contractIdB) {
      throw new HttpsError("invalid-argument", "projectId, contractIdA, and contractIdB are required.");
    }

    const db = getFirestore();
    const storage = getStorage();

    // Load both contracts' latest versions
    const textA = await loadContractText(db, storage, orgId, projectId, contractIdA);
    const textB = await loadContractText(db, storage, orgId, projectId, contractIdB);

    // Call Gemini 2.5 Pro with conflict detection prompt
    const gemini = new GeminiClient();
    const prompt = `## Document A\n\n${textA}\n\n## Document B\n\n${textB}`;

    const result = await gemini.generateWithPro(
      prompt,
      getConflictDetectPrompt(),
    );

    // Parse response
    let parsed: any;
    try {
      parsed = JSON.parse(result.text);
    } catch {
      throw new HttpsError("internal", "Failed to parse AI response.");
    }

    // Map to Review.results.conflicts schema
    const conflicts: ConflictResult[] = (parsed.conflicts ?? []).map((c: any) => ({
      clause: c.documentA?.clauseRef ?? c.id ?? "Unknown",
      conflictsWith: c.documentB?.clauseRef ?? "Unknown",
      details: c.description ?? "",
    }));

    // Also include gaps as conflicts for the unified view
    for (const gap of parsed.gaps ?? []) {
      conflicts.push({
        clause: gap.clauseRef ?? gap.id ?? "Gap",
        conflictsWith: `Missing from ${gap.missingFrom ?? "other document"}`,
        details: gap.description ?? "",
      });
    }

    // Store results on the primary contract's review subcollection
    const reviewRef = await db
      .collection("organizations").doc(orgId)
      .collection("projects").doc(projectId)
      .collection("contracts").doc(contractIdA)
      .collection("reviews")
      .add({
        versionId: "conflict-detection",
        aiModel: "gemini-2.5-pro",
        status: "completed",
        playbookId: null,
        results: {
          overallRisk: parsed.conflicts?.some((c: any) => c.severity === "critical")
            ? "critical"
            : parsed.conflicts?.some((c: any) => c.severity === "high")
              ? "high"
              : "medium",
          riskScore: Math.min(100, (conflicts.length ?? 0) * 12),
          clauses: [],
          summary: parsed.summary ?? "",
          keyTerms: [],
          missingClauses: [],
          conflicts,
        },
        tokenUsage: {
          input: result.usage.inputTokens,
          output: result.usage.outputTokens,
          cached: result.usage.cachedTokens,
        },
        costUsd:
          (result.usage.inputTokens * 1.25 +
            result.usage.outputTokens * 10 -
            result.usage.cachedTokens * 1.25 * 0.9) /
          1_000_000,
        requestedBy: request.auth.uid,
        createdAt: FieldValue.serverTimestamp(),
      });

    return {
      conflicts,
      summary: parsed.summary ?? "",
      conflictCount: conflicts.length,
    } satisfies DetectConflictsResponse;
  },
);

// ── Helpers ────────────────────────────────────────────────────

async function loadContractText(
  db: FirebaseFirestore.Firestore,
  storage: ReturnType<typeof getStorage>,
  orgId: string,
  projectId: string,
  contractId: string,
): Promise<string> {
  const contractRef = db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts").doc(contractId);

  const contractSnap = await contractRef.get();
  if (!contractSnap.exists) {
    throw new HttpsError("not-found", `Contract ${contractId} not found.`);
  }

  const contractData = contractSnap.data()!;
  const versionId = contractData.currentVersionId;
  if (!versionId) {
    throw new HttpsError("failed-precondition", `Contract ${contractId} has no uploaded version.`);
  }

  const versionSnap = await contractRef
    .collection("versions").doc(versionId).get();
  if (!versionSnap.exists) {
    throw new HttpsError("not-found", `Version ${versionId} not found.`);
  }

  const versionData = versionSnap.data()!;

  // Use extractedText if available
  if (versionData.extractedText) {
    return versionData.extractedText;
  }

  // Otherwise download and parse
  const fileUrl = versionData.fileUrl as string;
  const bucket = storage.bucket();
  const file = bucket.file(fileUrl);
  const [buffer] = await file.download();
  const fileType = (versionData.fileType as "pdf" | "docx") ?? "pdf";
  const parsed = await parseDocument(buffer, fileType);
  return parsed.text;
}
