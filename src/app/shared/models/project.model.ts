export type ProjectStatus = 'active' | 'closed' | 'archived';

export interface DealValue {
  amount: number;
  currency: string;
}

export interface Project {
  name: string;
  status: ProjectStatus;
  counterpartyName: string;
  dealValue: DealValue;
  type: string;
  tags: string[];
  ownerId: string;
  lastActivity: Date;
  createdAt: Date;
}
