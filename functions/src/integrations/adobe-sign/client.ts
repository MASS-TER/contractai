/**
 * US-073 -- Adobe Sign Integration Client
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const ADOBE_API_BASE = "https://api.na1.adobesign.com/api/rest/v6";

interface SignerInfo {
  email: string;
  name: string;
  order: number;
}

/**
 * Get a valid Adobe Sign access token for the organization.
 */
async function getAdobeToken(orgId: string): Promise<string> {
  const db = getFirestore();
  const snap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("adobesign")
    .get();

  if (!snap.exists) throw new Error("Adobe Sign integration not configured.");
  return snap.data()!.config.accessToken as string;
}

/**
 * Create an Adobe Sign agreement with the contract PDF and signer list.
 * Returns the Adobe Sign agreementId.
 */
export async function createAgreement(
  orgId: string,
  contractId: string,
  projectId: string,
  signers: SignerInfo[],
): Promise<string> {
  const db = getFirestore();
  const storage = getStorage();
  const token = await getAdobeToken(orgId);

  // Get contract
  const contractRef = db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts").doc(contractId);

  const contractSnap = await contractRef.get();
  if (!contractSnap.exists) throw new Error("Contract not found.");

  const contractData = contractSnap.data()!;
  const versionId = contractData.currentVersionId;
  const versionSnap = await contractRef.collection("versions").doc(versionId).get();
  const fileUrl = versionSnap.data()!.fileUrl as string;
  const fileName = versionSnap.data()!.fileName as string;

  // Upload document as transient document
  const [fileBuffer] = await storage.bucket().file(fileUrl).download();
  const formData = new FormData();
  formData.append("File", new Blob([fileBuffer]), fileName);

  const uploadRes = await fetch(`${ADOBE_API_BASE}/transientDocuments`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!uploadRes.ok) throw new Error("Adobe Sign document upload failed.");
  const { transientDocumentId } = await uploadRes.json() as { transientDocumentId: string };

  // Create agreement
  const agreement = {
    fileInfos: [{ transientDocumentId }],
    name: contractData.title,
    participantSetsInfo: signers.map((s) => ({
      memberInfos: [{ email: s.email }],
      order: s.order,
      role: "SIGNER",
    })),
    signatureType: "ESIGN",
    state: "IN_PROCESS",
  };

  const agreeRes = await fetch(`${ADOBE_API_BASE}/agreements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(agreement),
  });

  if (!agreeRes.ok) throw new Error("Adobe Sign agreement creation failed.");
  const { id: agreementId } = await agreeRes.json() as { id: string };

  // Store signature document
  await db
    .collection("organizations").doc(orgId)
    .collection("signatures")
    .add({
      contractId,
      provider: "adobesign",
      externalId: agreementId,
      status: "sent",
      signers: signers.map((s) => ({
        email: s.email,
        name: s.name,
        status: "sent",
        signedAt: null,
      })),
      requestedBy: contractData.createdBy,
      createdAt: FieldValue.serverTimestamp(),
    });

  return agreementId;
}
