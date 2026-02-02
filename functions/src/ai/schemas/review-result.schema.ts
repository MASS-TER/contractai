import { z } from "zod/v3";
import { zodToJsonSchema } from "zod-to-json-schema";

// ── Individual issue found within a clause ─────────────────────────

const IssueSchema = z.object({
  description: z.string().describe("Human-readable description of the issue."),
  severity: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Severity level of this specific issue."),
});

// ── Suggestion for improving or mitigating a clause issue ──────────

const SuggestionSchema = z.object({
  description: z
    .string()
    .describe("Human-readable suggestion for improvement."),
  alternativeText: z
    .string()
    .optional()
    .describe("Proposed replacement clause text, if applicable."),
});

// ── Analysed clause ────────────────────────────────────────────────

const ClauseSchema = z.object({
  text: z.string().describe("Short label or title for the clause."),
  verbatimClause: z
    .string()
    .describe("Exact verbatim text of the clause as it appears in the contract."),
  type: z
    .string()
    .describe(
      "Category of the clause (e.g. indemnification, limitation-of-liability, termination).",
    ),
  risk: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Risk level assigned to this clause."),
  issues: z.array(IssueSchema).describe("Issues identified within the clause."),
  suggestions: z
    .array(SuggestionSchema)
    .describe("Actionable suggestions related to the clause."),
  pageNumber: z
    .number()
    .int()
    .optional()
    .describe("Page number where the clause appears (1-based), if known."),
  textSnippet: z
    .string()
    .describe(
      "Short excerpt from the clause providing context for quick reference.",
    ),
});

// ── Conflict between two clauses ───────────────────────────────────

const ConflictSchema = z.object({
  clauseA: z.string().describe("Label or identifier of the first clause."),
  clauseB: z.string().describe("Label or identifier of the second clause."),
  description: z
    .string()
    .describe("Explanation of how the two clauses conflict."),
});

// ── Top-level review result ────────────────────────────────────────

export const ReviewResultSchema = z.object({
  overallRisk: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Overall risk rating for the entire contract."),
  riskScore: z
    .number()
    .min(0)
    .max(100)
    .describe("Numeric risk score from 0 (safest) to 100 (riskiest)."),
  clauses: z
    .array(ClauseSchema)
    .describe("List of individually analysed clauses."),
  summary: z
    .string()
    .describe(
      "Executive summary of the review findings in a few sentences.",
    ),
  keyTerms: z
    .array(z.string())
    .describe(
      "Important terms, dates, or figures extracted from the contract.",
    ),
  missingClauses: z
    .array(z.string())
    .describe(
      "Standard clauses that are notably absent from the contract.",
    ),
  conflicts: z
    .array(ConflictSchema)
    .describe("Pairs of clauses that contain conflicting provisions."),
});

/** Zod-inferred TypeScript type for the review result. */
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

/** JSON Schema representation (for Gemini responseSchema). */
export const ReviewResultJsonSchema = zodToJsonSchema(
  ReviewResultSchema,
  "ReviewResult",
);
