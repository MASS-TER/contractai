/**
 * US-067 -- Contract Status State Machine
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";

type ContractStatus =
  | "draft"
  | "internal_review"
  | "negotiation"
  | "approval"
  | "signing"
  | "active"
  | "expired"
  | "terminated";

const VALID_TRANSITIONS: Record<ContractStatus, ContractStatus[]> = {
  draft: ["internal_review"],
  internal_review: ["negotiation", "draft"],
  negotiation: ["approval", "internal_review"],
  approval: ["signing", "negotiation"],
  signing: ["active", "approval"],
  active: ["expired", "terminated"],
  expired: [],
  terminated: [],
};

/**
 * Transition a contract to a new status with validation.
 *
 * @throws Error if the transition is not allowed.
 */
export async function transitionStatus(
  orgId: string,
  projectId: string,
  contractId: string,
  newStatus: ContractStatus,
  userId: string,
): Promise<void> {
  const db = getFirestore();
  const contractRef = db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts").doc(contractId);

  const snap = await contractRef.get();
  if (!snap.exists) {
    throw new Error(`Contract ${contractId} not found.`);
  }

  const currentStatus = snap.data()!.status as ContractStatus;
  const allowed = VALID_TRANSITIONS[currentStatus] ?? [];

  if (!allowed.includes(newStatus)) {
    throw new Error(
      `Invalid transition: ${currentStatus} → ${newStatus}. Allowed: ${allowed.join(", ") || "none"}.`,
    );
  }

  await contractRef.update({
    status: newStatus,
    statusHistory: FieldValue.arrayUnion({
      status: newStatus,
      changedBy: userId,
      at: new Date(),
    }),
    updatedAt: FieldValue.serverTimestamp(),
  });
}
