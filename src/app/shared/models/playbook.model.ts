import type { RiskLevel } from './review.model';

export interface PlaybookRule {
  clauseType: string;
  standardPosition: string;
  fallbackPositions: string[];
  redFlags: string[];
  riskLevel: RiskLevel;
  guidance: string;
}

export interface Playbook {
  name: string;
  description: string;
  contractType: string;
  rules: PlaybookRule[];
  createdBy: string;
  createdAt: Date;
}
