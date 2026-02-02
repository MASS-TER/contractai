export type ContractStatus =
  | 'draft'
  | 'internal_review'
  | 'negotiation'
  | 'approval'
  | 'signing'
  | 'active'
  | 'expired'
  | 'terminated';

export type LockStatus = 'unlocked' | 'locked_by_guest' | 'locked_by_internal';
export type SignerStatus = 'pending' | 'sent' | 'viewed' | 'signed' | 'declined';
export type FileType = 'pdf' | 'docx' | 'html';

export type AnnotationType = 'comment' | 'suggestion' | 'highlight' | 'redline';
export type AnnotationStatus = 'open' | 'resolved' | 'accepted' | 'rejected';
export type AuthorRole = 'internal' | 'guest';

export interface TextRange {
  start: number;
  end: number;
}

export interface Annotation {
  type: AnnotationType;
  content: string;
  authorId: string;
  authorEmail: string;
  authorRole: AuthorRole;
  status: AnnotationStatus;
  pageNumber: number | null;
  coordinates: { x: number; y: number; width: number; height: number } | null;
  textRange: TextRange | null;
  createdAt: Date;
}

export interface StatusHistoryEntry {
  status: ContractStatus;
  changedBy: string;
  at: Date;
}

export interface ContractParty {
  name: string;
  email: string;
  role: 'party' | 'counterparty';
}

export interface ContractDates {
  effectiveDate: Date | null;
  expirationDate: Date | null;
  renewalDate: Date | null;
  signedDate: Date | null;
}

export interface ContractRenewal {
  autoRenew: boolean;
  noticePeriodDays: number;
  reminderSent: boolean;
}

export interface Contract {
  title: string;
  status: ContractStatus;
  statusHistory: StatusHistoryEntry[];
  type: string;
  parties: ContractParty[];
  currentVersionId: string;
  lockStatus: LockStatus;
  lockedBy: string | null;
  templateId: string | null;
  workflowId: string | null;
  riskScore: number;
  geminiCacheId: string | null;
  dates: ContractDates;
  renewal: ContractRenewal;
  signerStatus: Record<string, SignerStatus>;
  assignedTo: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContractVersion {
  versionNumber: number;
  fileUrl: string;
  fileName: string;
  fileType: FileType;
  fileSize: number;
  extractedText: string;
  uploadedBy: string;
  changes: string;
  diffHtml: string | null;
  createdAt: Date;
}
