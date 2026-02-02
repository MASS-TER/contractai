export type PositionLabel = 'standard' | 'aggressive' | 'fallback';

export interface ClausePosition {
  label: PositionLabel;
  content: string;
}

export interface Clause {
  title: string;
  category: string;
  positions: ClausePosition[];
  tags: string[];
  usageCount: number;
  createdBy: string;
  createdAt: Date;
}
