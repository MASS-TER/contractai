import { z } from "zod/v3";
import { zodToJsonSchema } from "zod-to-json-schema";

// ── Individual extracted task / obligation ──────────────────────────

const TaskSchema = z.object({
  summary: z
    .string()
    .describe("Concise plain-language summary of the obligation or task."),
  verbatimClause: z
    .string()
    .describe(
      "Exact verbatim clause text from the contract that gives rise to this task.",
    ),
  obligationType: z
    .string()
    .describe(
      "Type of obligation (e.g. payment, delivery, reporting, compliance, notice).",
    ),
  dueDateLogic: z
    .string()
    .describe(
      "Description of when the obligation is due, including any relative date logic (e.g. '30 days after execution').",
    ),
  assigneeRole: z
    .string()
    .describe(
      "The party or role responsible for fulfilling the obligation (e.g. Buyer, Seller, Licensor).",
    ),
  riskLevel: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Risk level if this obligation is missed or breached."),
});

// ── Top-level schema: array of tasks ───────────────────────────────

export const TaskExtractionSchema = z
  .array(TaskSchema)
  .describe("List of obligations and tasks extracted from the contract.");

/** Zod-inferred TypeScript type for a single extracted task. */
export type ExtractedTask = z.infer<typeof TaskSchema>;

/** Zod-inferred TypeScript type for the full extraction result. */
export type TaskExtractionResult = z.infer<typeof TaskExtractionSchema>;

/** JSON Schema representation (for Gemini responseSchema). */
export const TaskExtractionJsonSchema = zodToJsonSchema(
  TaskExtractionSchema,
  "TaskExtraction",
);
