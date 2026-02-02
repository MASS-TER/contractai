import type { RiskLevel } from './review.model';

export type TaskSource = 'manual' | 'ai_extracted' | 'workflow';
export type TaskStatus = 'draft' | 'pending' | 'in_progress' | 'completed' | 'overdue';

export interface Task {
  projectId: string;
  contractId: string;
  source: TaskSource;
  status: TaskStatus;
  summary: string;
  verbatimClause: string;
  obligationType: string;
  dueDateLogic: string;
  dueDate: Date | null;
  assigneeRole: string;
  assigneeId: string | null;
  riskLevel: RiskLevel;
  approvedBy: string | null;
  approvedAt: Date | null;
  createdBy: string;
  createdAt: Date;
}
