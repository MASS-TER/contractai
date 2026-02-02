/**
 * US-079 -- Salesforce Sync for Contracts and Opportunities
 */

import { getFirestore } from "firebase-admin/firestore";

const SF_API_VERSION = "v59.0";

async function getSalesforceConfig(orgId: string) {
  const db = getFirestore();
  const snap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("salesforce")
    .get();

  if (!snap.exists || snap.data()?.status !== "active") return null;
  return snap.data()!.config as {
    instanceUrl: string;
    accessToken: string;
    refreshToken: string;
    fieldMapping: Record<string, string>;
  };
}

/**
 * Sync a contract status change to the linked Salesforce Opportunity.
 */
export async function syncContractToSalesforce(
  orgId: string,
  contractId: string,
  contractData: Record<string, any>,
): Promise<void> {
  const config = await getSalesforceConfig(orgId);
  if (!config) return;

  const opportunityId = contractData.salesforceOpportunityId;
  if (!opportunityId) return;

  const updates: Record<string, any> = {};
  const mapping = config.fieldMapping ?? {};

  // Default field mappings — always sync status
  updates[mapping.status ?? "Contract_Status__c"] = contractData.status;
  if (contractData.dates?.signedDate) {
    updates[mapping.signedDate ?? "CloseDate"] = contractData.dates.signedDate;
  }

  const response = await fetch(
    `${config.instanceUrl}/services/data/${SF_API_VERSION}/sobjects/Opportunity/${opportunityId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    },
  );

  if (!response.ok) {
    console.error("Salesforce sync failed:", await response.text());
  }
}

/**
 * Create a contract shell from a won Salesforce Opportunity.
 */
export async function createContractFromOpportunity(
  orgId: string,
  opportunity: Record<string, any>,
): Promise<string | null> {
  const config = await getSalesforceConfig(orgId);
  if (!config) return null;

  const db = getFirestore();
  const mapping = config.fieldMapping ?? {};

  // Find or create a default project
  const projectsSnap = await db
    .collection("organizations").doc(orgId)
    .collection("projects")
    .where("counterpartyName", "==", opportunity.Account?.Name ?? opportunity.Name)
    .limit(1)
    .get();

  let projectId: string;
  if (projectsSnap.empty) {
    const projRef = await db
      .collection("organizations").doc(orgId)
      .collection("projects")
      .add({
        name: `${opportunity.Name} - Deal`,
        status: "active",
        counterpartyName: opportunity.Account?.Name ?? "",
        dealValue: { amount: opportunity.Amount ?? 0, currency: "USD" },
        type: "Vendor",
        tags: ["salesforce-synced"],
        ownerId: "",
        lastActivity: new Date(),
        createdAt: new Date(),
      });
    projectId = projRef.id;
  } else {
    projectId = projectsSnap.docs[0].id;
  }

  const contractRef = await db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts")
    .add({
      title: opportunity.Name ?? "Salesforce Deal",
      status: "draft",
      statusHistory: [{ status: "draft", changedBy: "salesforce", at: new Date() }],
      type: mapping.contractType ?? "Vendor",
      parties: [],
      currentVersionId: "",
      lockStatus: "unlocked",
      lockedBy: null,
      templateId: null,
      workflowId: null,
      riskScore: 0,
      geminiCacheId: null,
      dates: { effectiveDate: null, expirationDate: null, renewalDate: null, signedDate: null },
      renewal: { autoRenew: false, noticePeriodDays: 30, reminderSent: false },
      signerStatus: {},
      assignedTo: "",
      salesforceOpportunityId: opportunity.Id,
      createdBy: "salesforce",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  return contractRef.id;
}
