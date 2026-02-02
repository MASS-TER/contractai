/**
 * US-067 -- Firestore Trigger for Workflow Execution on Status Change
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore } from "firebase-admin/firestore";
import { evaluateConditions, executeWorkflowStep } from "./engine";

export const onContractStatusChange = onDocumentUpdated(
  {
    document: "organizations/{orgId}/projects/{projectId}/contracts/{contractId}",
    region: "us-central1",
  },
  async (event) => {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!before || !after) return;

    // Only trigger on status changes
    if (before.status === after.status) return;

    const orgId = event.params.orgId;
    const projectId = event.params.projectId;
    const contractId = event.params.contractId;

    const db = getFirestore();

    // Find active workflows with triggerType = 'status_change'
    const workflowsSnap = await db
      .collection("organizations").doc(orgId)
      .collection("workflows")
      .where("isActive", "==", true)
      .where("triggerType", "==", "status_change")
      .get();

    for (const wfDoc of workflowsSnap.docs) {
      try {
        const workflow = wfDoc.data();

        // Check if workflow conditions match the contract
        if (!evaluateConditions(workflow.conditions ?? [], after)) {
          continue;
        }

        // Execute workflow steps in order
        const steps = (workflow.steps ?? []).sort(
          (a: any, b: any) => a.order - b.order,
        );

        for (const step of steps) {
          await executeWorkflowStep(step, {
            orgId,
            projectId,
            contractId,
            userId: after.updatedBy ?? "system",
            contractData: after,
          });
        }
      } catch (err) {
        console.error(`Workflow ${wfDoc.id} execution failed for contract ${contractId}:`, err);
        // Continue processing other workflows even if one fails
      }
    }
  },
);
