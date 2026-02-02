/**
 * US-072 -- DocuSign Envelope Creation
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { getDocuSignToken } from "./auth";

const DOCUSIGN_API_BASE = "https://demo.docusign.net/restapi/v2.1";

interface SignerInfo {
  email: string;
  name: string;
  order: number;
}

/**
 * Create a DocuSign envelope with the contract PDF and signer list.
 * Returns the DocuSign envelopeId.
 */
export async function createEnvelope(
  orgId: string,
  contractId: string,
  projectId: string,
  signers: SignerInfo[],
): Promise<string> {
  const db = getFirestore();
  const storage = getStorage();
  const token = await getDocuSignToken(orgId);

  // Get contract details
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

  // Download the file
  const bucket = storage.bucket();
  const [fileBuffer] = await bucket.file(fileUrl).download();
  const base64Content = fileBuffer.toString("base64");

  // Get account ID from integration config
  const integrationSnap = await db
    .collection("organizations").doc(orgId)
    .collection("integrations").doc("docusign")
    .get();
  const accountId = integrationSnap.data()!.config.accountId as string;

  // Build envelope definition
  const envelope = {
    emailSubject: `Please sign: ${contractData.title}`,
    documents: [{
      documentBase64: base64Content,
      name: fileName,
      fileExtension: fileName.split(".").pop(),
      documentId: "1",
    }],
    recipients: {
      signers: signers.map((s, i) => ({
        email: s.email,
        name: s.name,
        recipientId: String(i + 1),
        routingOrder: String(s.order),
        tabs: {
          signHereTabs: [{
            documentId: "1",
            pageNumber: "1",
            xPosition: "200",
            yPosition: "700",
          }],
        },
      })),
    },
    status: "sent",
  };

  // Create envelope via DocuSign API
  const response = await fetch(
    `${DOCUSIGN_API_BASE}/accounts/${accountId}/envelopes`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(envelope),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DocuSign API error: ${errorText}`);
  }

  const result = await response.json() as { envelopeId: string };

  // Create signature document in Firestore
  await db
    .collection("organizations").doc(orgId)
    .collection("signatures")
    .add({
      contractId,
      provider: "docusign",
      externalId: result.envelopeId,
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

  return result.envelopeId;
}
