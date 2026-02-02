export type ReviewStatus = 'processing' | 'completed' | 'failed';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ClauseAnalysis {
  text: string;
  verbatimClause: string;
  type: string;
  risk: RiskLevel;
  issues: string[];
  suggestions: string[];
  playbookPosition: string | null;
  pageNumber: number | null;
  textSnippet: string;
}

export interface ReviewResults {
  overallRisk: RiskLevel;
  riskScore: number;
  clauses: ClauseAnalysis[];
  summary: string;
  keyTerms: { term: string; value: string }[];
  missingClauses: string[];
  conflicts: { clause: string; conflictsWith: string; details: string }[];
}

export interface Review {
  versionId: string;
  aiModel: string;
  status: ReviewStatus;
  playbookId: string | null;
  results: ReviewResults | null;
  tokenUsage: { input: number; output: number; cached: number };
  costUsd: number;
  requestedBy: string;
  createdAt: Date;
}
