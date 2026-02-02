import { z } from "zod/v3";
import { zodToJsonSchema } from "zod-to-json-schema";

// ── Issue within the clause ────────────────────────────────────────

const ClauseIssueSchema = z.object({
  description: z.string().describe("Description of the issue found."),
  severity: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Severity of this issue."),
  legalBasis: z
    .string()
    .optional()
    .describe(
      "Legal principle, statute, or common-law doctrine relevant to the issue.",
    ),
});

// ── Suggestion for the clause ──────────────────────────────────────

const ClauseSuggestionSchema = z.object({
  description: z
    .string()
    .describe("Plain-language recommendation for improving the clause."),
  revisedText: z
    .string()
    .optional()
    .describe("Proposed revised clause wording, if applicable."),
  priority: z
    .enum(["low", "medium", "high"])
    .describe("How urgently this suggestion should be addressed."),
});

// ── Precedent or comparison reference ──────────────────────────────

const PrecedentSchema = z.object({
  description: z
    .string()
    .describe(
      "Description of relevant precedent, market standard, or comparable clause.",
    ),
  source: z
    .string()
    .optional()
    .describe("Source of the precedent (e.g. case name, standard form)."),
});

// ── Top-level single-clause analysis ───────────────────────────────

export const ClauseAnalysisSchema = z.object({
  clauseText: z
    .string()
    .describe("The full verbatim text of the clause being analysed."),
  clauseType: z
    .string()
    .describe(
      "Category of the clause (e.g. indemnification, non-compete, force-majeure).",
    ),
  risk: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Overall risk level of the clause."),
  riskScore: z
    .number()
    .min(0)
    .max(100)
    .describe("Numeric risk score from 0 (safest) to 100 (riskiest)."),
  summary: z
    .string()
    .describe("Brief plain-language summary of what this clause does."),
  issues: z
    .array(ClauseIssueSchema)
    .describe("Issues identified within the clause."),
  suggestions: z
    .array(ClauseSuggestionSchema)
    .describe("Actionable suggestions for improving or mitigating risk."),
  precedents: z
    .array(PrecedentSchema)
    .describe("Relevant precedents or market-standard comparisons."),
  favoredParty: z
    .string()
    .optional()
    .describe(
      "Which party the clause favours (e.g. Buyer, Seller, Neutral), if discernible.",
    ),
  negotiability: z
    .enum(["non-negotiable", "slightly-negotiable", "negotiable", "highly-negotiable"])
    .describe("How likely this clause is to be open to negotiation."),
});

/** Zod-inferred TypeScript type for a clause analysis. */
export type ClauseAnalysis = z.infer<typeof ClauseAnalysisSchema>;

/** JSON Schema representation (for Gemini responseSchema). */
export const ClauseAnalysisJsonSchema = zodToJsonSchema(
  ClauseAnalysisSchema,
  "ClauseAnalysis",
);
