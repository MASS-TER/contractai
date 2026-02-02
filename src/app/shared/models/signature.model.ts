export type SignatureProvider = 'docusign' | 'adobesign';
export type SignatureStatus = 'sent' | 'viewed' | 'signed' | 'declined' | 'voided';

export interface Signer {
  email: string;
  name: string;
  status: SignatureStatus;
  signedAt: Date | null;
}

export interface Signature {
  contractId: string;
  provider: SignatureProvider;
  externalId: string;
  status: SignatureStatus;
  signers: Signer[];
  requestedBy: string;
  createdAt: Date;
}
