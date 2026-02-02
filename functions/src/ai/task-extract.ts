/**
 * US-051 -- Agentic Task Extraction on File Upload
 *
 * 2nd-gen Cloud Function triggered by Cloud Storage uploads matching
 * the path pattern `contracts/{contractId}/versions/*`. Downloads the
 * uploaded contract file, parses it to text, sends the text to Gemini
 * 2.5 Flash for obligation extraction, validates the output with Zod,
 * and writes each extracted task to Firestore.
 */

import { onObjectFinalized } from "firebase-functions/v2/storage";
import { SchemaType, type ResponseSchema } from "@google-cloud/vertexai";
import * as admin from "firebase-admin";

import { GeminiClient } from "./gemini.client.js";
import { parseDocument } from "../documents/parser.js";
import {
  TaskExtractionSchema,
  type ExtractedTask,
} from "./schemas/task-extraction.schema.js";
import { getTaskExtractPrompt } from "./prompts/task-extract.prompt.js";

// ── Constants ────────────────────────────────────────────────────────

/** Regex that matches the expected upload path and captures contractId. */
const CONTRACT_PATH_RE = /^contracts\/([^/]+)\/versions\/[^/]+$/;

/** Map of MIME types and extensions to the file types accepted by parseDocument. */
const FILE_TYPE_MAP: Record<string, "pdf" | "docx"> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  ".pdf": "pdf",
  ".docx": "docx",
};

// ── Vertex AI response schema for Gemini structured output ──────────

const geminiResponseSchema: ResponseSchema = {
  type: SchemaType.ARRAY,
  description: "List of obligations and tasks extracted from the contract.",
  items: {
    type: SchemaType.OBJECT,
    properties: {
      summary: {
        type: SchemaType.STRING,
        description:
          "Concise plain-language summary of the obligation or task.",
      },
      verbatimClause: {
        type: SchemaType.STRING,
        description:
          "Exact verbatim clause text from the contract that gives rise to this task.",
      },
      obligationType: {
        type: SchemaType.STRING,
        description:
          "Type of obligation (e.g. payment, delivery, reporting, compliance, notice).",
      },
      dueDateLogic: {
        type: SchemaType.STRING,
        description:
          "Description of when the obligation is due, including any relative date logic (e.g. '30 days after execution').",
      },
      assigneeRole: {
        type: SchemaType.STRING,
        description:
          "The party or role responsible for fulfilling the obligation (e.g. Buyer, Seller, Licensor).",
      },
      riskLevel: {
        type: SchemaType.STRING,
        enum: ["low", "medium", "high", "critical"],
        description: "Risk level if this obligation is missed or breached.",
      },
    },
    required: [
      "summary",
      "verbatimClause",
      "obligationType",
      "dueDateLogic",
      "assigneeRole",
      "riskLevel",
    ],
  },
};

// ── Cloud Function ──────────────────────────────────────────────────

export const extractTasks = onObjectFinalized(
  { memory: "1GiB", timeoutSeconds: 300, region: "us-east1" },
  async (event) => {
    const filePath = event.data.name;
    const contentType = event.data.contentType ?? "";

    // ── 1. Filter: only react to uploads under contracts/{id}/versions/*
    const pathMatch = CONTRACT_PATH_RE.exec(filePath);
    if (!pathMatch) {
      console.log(
        `Ignoring upload outside contract versions path: ${filePath}`,
      );
      return;
    }
    const contractId = pathMatch[1];
    console.log(
      `Processing contract upload: contractId=${contractId}, path=${filePath}`,
    );

    // ── 2. Determine file type from content type or extension
    const fileType = resolveFileType(filePath, contentType);
    if (!fileType) {
      console.warn(
        `Unsupported file type for ${filePath} (contentType=${contentType}). Skipping.`,
      );
      return;
    }

    try {
      // ── 3. Download the uploaded file
      const bucket = admin.storage().bucket(event.data.bucket);
      const [fileBuffer] = await bucket.file(filePath).download();

      // ── 4. Parse to text
      const parsed = await parseDocument(fileBuffer, fileType);
      console.log(
        `Parsed ${fileType.toUpperCase()}: ${parsed.wordCount} words, ${parsed.pageCount} page(s).`,
      );

      if (parsed.wordCount === 0) {
        console.warn(`Parsed document has no text content. Skipping.`);
        return;
      }

      // ── 5. Extract orgId and projectId from file metadata or contract doc
      const customMetadata = event.data.metadata ?? {};
      let orgId = customMetadata["orgId"] ?? "";
      let projectId = customMetadata["projectId"] ?? "";
      let effectiveDate: string | undefined =
        customMetadata["effectiveDate"] ?? undefined;

      // Fall back to the Firestore contract document if metadata is missing.
      if (!orgId || !projectId) {
        const contractSnap = await admin
          .firestore()
          .collection("contracts")
          .doc(contractId)
          .get();

        if (contractSnap.exists) {
          const contractData = contractSnap.data()!;
          orgId = orgId || contractData.orgId || "";
          projectId = projectId || contractData.projectId || "";
          effectiveDate =
            effectiveDate || contractData.effectiveDate || undefined;
        }
      }

      if (!orgId) {
        console.error(
          `Cannot determine orgId for contract ${contractId}. Skipping task creation.`,
        );
        return;
      }

      // ── 6. Send to Gemini 2.5 Flash
      const gemini = new GeminiClient();
      const systemPrompt = getTaskExtractPrompt();

      const result = await gemini.generateWithFlash(parsed.text, systemPrompt, {
        jsonSchema: geminiResponseSchema,
      });

      console.log(
        `Gemini response: ${result.usage.inputTokens} input tokens, ${result.usage.outputTokens} output tokens.`,
      );

      // ── 7. Parse and validate with Zod
      let rawTasks: unknown;
      try {
        rawTasks = JSON.parse(result.text);
      } catch (parseErr) {
        console.error("Failed to parse Gemini JSON response:", parseErr);
        return;
      }

      const validation = TaskExtractionSchema.safeParse(rawTasks);
      if (!validation.success) {
        console.error(
          "Zod validation failed for extracted tasks:",
          validation.error.issues,
        );
        return;
      }

      const tasks: ExtractedTask[] = validation.data;
      console.log(`Extracted ${tasks.length} task(s) from contract.`);

      if (tasks.length === 0) {
        console.log("No tasks extracted. Nothing to write.");
        return;
      }

      // ── 8. Write each task to Firestore
      const db = admin.firestore();
      const tasksCollection = db.collection(
        `organizations/${orgId}/tasks`,
      );
      const now = admin.firestore.FieldValue.serverTimestamp();

      const writePromises = tasks.map(async (task) => {
        try {
          const taskDoc: Record<string, unknown> = {
            source: "ai_extracted",
            status: "draft",
            summary: task.summary,
            verbatimClause: task.verbatimClause,
            obligationType: task.obligationType,
            dueDateLogic: task.dueDateLogic,
            assigneeRole: task.assigneeRole,
            riskLevel: task.riskLevel,
            contractId,
            projectId: projectId || null,
            createdBy: "system",
            createdAt: now,
          };

          // ── 9. Calculate absolute dueDate when possible
          const dueDate = computeDueDate(task.dueDateLogic, effectiveDate);
          if (dueDate) {
            taskDoc.dueDate = admin.firestore.Timestamp.fromDate(dueDate);
          }

          await tasksCollection.add(taskDoc);
        } catch (writeErr) {
          console.error(
            `Failed to write task "${task.summary}":`,
            writeErr,
          );
        }
      });

      await Promise.all(writePromises);
      console.log(
        `Successfully wrote ${tasks.length} task(s) for contract ${contractId}.`,
      );
    } catch (err) {
      console.error(
        `Task extraction failed for contract ${contractId}:`,
        err,
      );
    }
  },
);

// ── Helpers ─────────────────────────────────────────────────────────

/**
 * Resolve the file type suitable for parseDocument from the content type
 * or the file extension.
 */
function resolveFileType(
  filePath: string,
  contentType: string,
): "pdf" | "docx" | null {
  // Try content type first.
  const fromMime = FILE_TYPE_MAP[contentType];
  if (fromMime) return fromMime;

  // Fall back to extension.
  const dotIndex = filePath.lastIndexOf(".");
  if (dotIndex !== -1) {
    const ext = filePath.slice(dotIndex).toLowerCase();
    return FILE_TYPE_MAP[ext] ?? null;
  }

  return null;
}

/**
 * Attempt to compute an absolute due date from the dueDateLogic string
 * and an optional contract effective date.
 *
 * Handles simple patterns such as:
 *   - "30 days after execution"
 *   - "60 days after effective date"
 *   - "within 14 days of the Effective Date"
 *   - Explicit ISO dates like "2025-06-30"
 *
 * Returns null if computation is not possible.
 */
function computeDueDate(
  dueDateLogic: string,
  effectiveDate?: string,
): Date | null {
  // Try parsing as an explicit ISO date first.
  const explicitDate = new Date(dueDateLogic);
  if (!isNaN(explicitDate.getTime()) && /\d{4}-\d{2}-\d{2}/.test(dueDateLogic)) {
    return explicitDate;
  }

  // Try extracting a relative offset in days from the effective date.
  if (!effectiveDate) return null;

  const baseDate = new Date(effectiveDate);
  if (isNaN(baseDate.getTime())) return null;

  const offsetMatch = /(\d+)\s*days?\b/i.exec(dueDateLogic);
  if (!offsetMatch) return null;

  const lowerLogic = dueDateLogic.toLowerCase();
  const isRelativeToEffective =
    lowerLogic.includes("effective") ||
    lowerLogic.includes("execution") ||
    lowerLogic.includes("commencement") ||
    lowerLogic.includes("signing") ||
    lowerLogic.includes("start");

  if (!isRelativeToEffective) return null;

  const offsetDays = parseInt(offsetMatch[1], 10);
  const result = new Date(baseDate);
  result.setDate(result.getDate() + offsetDays);

  return result;
}
