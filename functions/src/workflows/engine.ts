/**
 * US-066 -- JSON Rules Engine for Workflow Evaluation
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";

export interface Condition {
  field: string;
  operator: "gt" | "lt" | "eq" | "contains" | "in";
  value: any;
}

export interface WorkflowStep {
  order: number;
  type: "approval" | "review" | "notification" | "signature" | "ai_review";
  assigneeRole: string | null;
  assigneeId: string | null;
  conditions: Condition[] | null;
  escalateAfterDays: number | null;
}

export interface StepContext {
  orgId: string;
  projectId: string;
  contractId: string;
  userId: string;
  contractData: Record<string, any>;
}

/**
 * Evaluate a set of conditions against contract data.
 * Returns true if ALL conditions match (AND logic).
 */
export function evaluateConditions(
  conditions: Condition[],
  contractData: Record<string, any>,
): boolean {
  if (!conditions || conditions.length === 0) return true;

  return conditions.every((cond) => {
    const fieldValue = getNestedValue(contractData, cond.field);

    // Null/undefined fieldValue should fail conditions (field doesn't exist)
    if (fieldValue === undefined || fieldValue === null) {
      return cond.operator === "eq" && (cond.value === null || cond.value === undefined || cond.value === "");
    }

    switch (cond.operator) {
      case "gt": {
        const numField = Number(fieldValue);
        const numValue = Number(cond.value);
        return !isNaN(numField) && !isNaN(numValue) && numField > numValue;
      }
      case "lt": {
        const numField = Number(fieldValue);
        const numValue = Number(cond.value);
        return !isNaN(numField) && !isNaN(numValue) && numField < numValue;
      }
      case "eq":
        return String(fieldValue) === String(cond.value);
      case "contains":
        return String(fieldValue).toLowerCase().includes(String(cond.value).toLowerCase());
      case "in":
        return Array.isArray(cond.value)
          ? cond.value.includes(fieldValue)
          : String(cond.value).split(",").map((s: string) => s.trim()).includes(String(fieldValue));
      default:
        return false;
    }
  });
}

/**
 * Execute a single workflow step based on its type.
 */
export async function executeWorkflowStep(
  step: WorkflowStep,
  context: StepContext,
): Promise<void> {
  // Skip step if step-level conditions don't match
  if (step.conditions && !evaluateConditions(step.conditions, context.contractData)) {
    return;
  }

  const db = getFirestore();

  switch (step.type) {
    case "approval": {
      await db
        .collection("organizations").doc(context.orgId)
        .collection("tasks")
        .add({
          projectId: context.projectId,
          contractId: context.contractId,
          source: "workflow",
          status: "pending",
          summary: `Approval required for contract`,
          verbatimClause: "",
          obligationType: "approval",
          dueDateLogic: step.escalateAfterDays
            ? `${step.escalateAfterDays} days from assignment`
            : "",
          dueDate: step.escalateAfterDays
            ? new Date(Date.now() + step.escalateAfterDays * 86400000)
            : null,
          assigneeRole: step.assigneeRole ?? "",
          assigneeId: step.assigneeId ?? null,
          riskLevel: "medium",
          approvedBy: null,
          approvedAt: null,
          createdBy: "workflow",
          createdAt: FieldValue.serverTimestamp(),
        });
      break;
    }
    case "notification": {
      // Dispatch via notification service (placeholder for actual sendNotification)
      console.log(`Notification step: contract ${context.contractId}, assignee ${step.assigneeRole}`);
      break;
    }
    case "ai_review": {
      // Trigger AI review (placeholder - in production would call reviewContract)
      console.log(`AI review step: contract ${context.contractId}`);
      break;
    }
    case "signature": {
      // Trigger e-signature (placeholder - in production would call DocuSign/Adobe)
      console.log(`Signature step: contract ${context.contractId}`);
      break;
    }
    case "review": {
      // Create a review task
      await db
        .collection("organizations").doc(context.orgId)
        .collection("tasks")
        .add({
          projectId: context.projectId,
          contractId: context.contractId,
          source: "workflow",
          status: "pending",
          summary: `Review required for contract`,
          verbatimClause: "",
          obligationType: "review",
          dueDateLogic: "",
          dueDate: null,
          assigneeRole: step.assigneeRole ?? "",
          assigneeId: step.assigneeId ?? null,
          riskLevel: "low",
          approvedBy: null,
          approvedAt: null,
          createdBy: "workflow",
          createdAt: FieldValue.serverTimestamp(),
        });
      break;
    }
  }
}

function getNestedValue(obj: Record<string, any>, path: string): any {
  return path.split(".").reduce((curr, key) => curr?.[key], obj);
}
