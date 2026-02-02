export type TriggerType = 'manual' | 'intake' | 'status_change' | 'condition';
export type StepType = 'approval' | 'review' | 'notification' | 'signature' | 'ai_review';
export type ConditionOperator = 'gt' | 'lt' | 'eq' | 'contains' | 'in';
export type SubmissionStatus = 'pending' | 'in_progress' | 'completed' | 'rejected';

export interface WorkflowCondition {
  field: string;
  operator: ConditionOperator;
  value: any;
}

export interface WorkflowStep {
  order: number;
  type: StepType;
  assigneeRole: string | null;
  assigneeId: string | null;
  conditions: WorkflowCondition[] | null;
  escalateAfterDays: number | null;
}

export interface Workflow {
  name: string;
  triggerType: TriggerType;
  conditions: WorkflowCondition[];
  steps: WorkflowStep[];
  isActive: boolean;
  createdAt: Date;
}

export interface IntakeFormField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options: string[];
}

export interface IntakeForm {
  name: string;
  fields: IntakeFormField[];
  targetWorkflowId: string | null;
  targetTemplateId: string | null;
  isPublic: boolean;
  createdAt: Date;
}

export interface IntakeSubmission {
  formId: string;
  data: Record<string, any>;
  submittedBy: string;
  status: SubmissionStatus;
  contractId: string | null;
  createdAt: Date;
}
