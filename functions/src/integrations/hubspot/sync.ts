/**
 * US-080 -- HubSpot Sync for Contracts and Deals
 */

import { getFirestore } from "firebase-admin/firestore";

const HUBSPOT_API_BASE = "https://api.hubapi.com";

async function getHubSpotConfig(orgId: string) {
  const db = getFirestore();
  const snap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("hubspot")
    .get();

  if (!snap.exists || snap.data()?.status !== "active") return null;
  return snap.data()!.config as {
    accessToken: string;
    fieldMapping: Record<string, string>;
  };
}

/**
 * Sync a contract status change to the linked HubSpot Deal.
 */
export async function syncContractToHubSpot(
  orgId: string,
  contractId: string,
  contractData: Record<string, any>,
): Promise<void> {
  const config = await getHubSpotConfig(orgId);
  if (!config) return;

  const dealId = contractData.hubspotDealId;
  if (!dealId) return;

  const properties: Record<string, string> = {};
  properties[config.fieldMapping?.status ?? "contract_status"] = contractData.status;

  const response = await fetch(
    `${HUBSPOT_API_BASE}/crm/v3/objects/deals/${dealId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ properties }),
    },
  );

  if (!response.ok) {
    console.error("HubSpot sync failed:", await response.text());
  }
}

/**
 * Create a contract shell from a closed-won HubSpot Deal.
 */
export async function createContractFromDeal(
  orgId: string,
  deal: Record<string, any>,
): Promise<string | null> {
  const config = await getHubSpotConfig(orgId);
  if (!config) return null;

  const db = getFirestore();

  // Find or create project
  const projectsSnap = await db
    .collection("organizations").doc(orgId)
    .collection("projects")
    .limit(1)
    .get();

  let projectId: string;
  if (projectsSnap.empty) {
    const projRef = await db
      .collection("organizations").doc(orgId)
      .collection("projects")
      .add({
        name: `${deal.properties?.dealname ?? "HubSpot Deal"}`,
        status: "active",
        counterpartyName: "",
        dealValue: { amount: Number(deal.properties?.amount ?? 0), currency: "USD" },
        type: "Vendor",
        tags: ["hubspot-synced"],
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
      title: deal.properties?.dealname ?? "HubSpot Deal",
      status: "draft",
      statusHistory: [{ status: "draft", changedBy: "hubspot", at: new Date() }],
      type: "Vendor",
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
      hubspotDealId: deal.id,
      createdBy: "hubspot",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  return contractRef.id;
}
