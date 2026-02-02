export type NegotiationPermission = 'comment' | 'suggest' | 'view';

export interface NegotiationToken {
  contractId: string;
  orgId: string;
  projectId: string;
  guestEmail: string;
  permissions: NegotiationPermission[];
  expiry: Date;
  createdBy: string;
  revoked: boolean;
  createdAt: Date;
}
