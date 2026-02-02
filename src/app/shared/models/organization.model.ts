export type PlanType = 'essentials' | 'growth' | 'ultimate' | 'enterprise';
export type DataRegion = 'us-central1' | 'europe-west3' | 'asia-east1';
export type AiModel = 'gemini-2.5-pro' | 'gemini-2.5-flash';

export interface OrgBranding {
  logo: string;
  primaryColor: string;
  companyName: string;
}

export interface OrgSso {
  enabled: boolean;
  provider: 'saml' | 'oidc';
  entityId: string;
  cert: string;
}

export interface OrgSettings {
  branding: OrgBranding;
  sso: OrgSso;
  dataRegion: DataRegion;
  defaultAiModel: AiModel;
}

export interface OrgLimits {
  smartTemplates: number;
  aiReviewsPerMonth: number;
  eSignPerMonth: number;
  researchCredits: number;
}

export interface OrgUsage {
  aiReviewsUsed: number;
  eSignUsed: number;
  researchCreditsUsed: number;
  currentPeriodStart: Date;
}

export interface Organization {
  name: string;
  plan: PlanType;
  billingEmail: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  settings: OrgSettings;
  limits: OrgLimits;
  usage: OrgUsage;
  createdAt: Date;
  updatedAt: Date;
}
