/**
 * US-083 -- Public REST API: Contract Endpoints
 */

import { Router, Response } from "express";
import { getFirestore } from "firebase-admin/firestore";
import { ApiRequest } from "./middleware";

export const contractsRouter = Router();

// GET /contracts — List with pagination
contractsRouter.get("/", async (req: ApiRequest, res: Response) => {
  if (!req.apiKeyPermissions?.includes("read_contracts")) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Missing read_contracts permission." } });
    return;
  }

  const orgId = req.orgId!;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
  const status = req.query.status as string;
  const type = req.query.type as string;

  // Validate filter values to prevent injection
  const VALID_STATUSES = ["draft", "in_review", "approved", "active", "expired", "terminated"];
  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Invalid status filter." } });
    return;
  }

  const db = getFirestore();
  const projectsSnap = await db
    .collection("organizations").doc(orgId)
    .collection("projects")
    .get();

  const allContracts: any[] = [];

  for (const projDoc of projectsSnap.docs) {
    let query = db
      .collection("organizations").doc(orgId)
      .collection("projects").doc(projDoc.id)
      .collection("contracts") as FirebaseFirestore.Query;

    if (status) query = query.where("status", "==", status);
    if (type) query = query.where("type", "==", type);

    const contractsSnap = await query.get();
    for (const cDoc of contractsSnap.docs) {
      allContracts.push({
        id: cDoc.id,
        projectId: projDoc.id,
        ...cDoc.data(),
      });
    }
  }

  const total = allContracts.length;
  const start = (page - 1) * limit;
  const data = allContracts.slice(start, start + limit);

  res.json({ data, meta: { page, limit, total } });
});

// GET /contracts/:id — Detail
contractsRouter.get("/:id", async (req: ApiRequest, res: Response) => {
  if (!req.apiKeyPermissions?.includes("read_contracts")) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Missing read_contracts permission." } });
    return;
  }

  const orgId = req.orgId!;
  const contractId = req.params.id;
  const projectId = req.query.projectId as string;

  if (!projectId) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "projectId query param required." } });
    return;
  }

  const db = getFirestore();
  const contractSnap = await db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts").doc(contractId)
    .get();

  if (!contractSnap.exists) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Contract not found." } });
    return;
  }

  res.json({ data: { id: contractSnap.id, ...contractSnap.data() } });
});

// POST /contracts — Create
contractsRouter.post("/", async (req: ApiRequest, res: Response) => {
  if (!req.apiKeyPermissions?.includes("write_contracts")) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Missing write_contracts permission." } });
    return;
  }

  const orgId = req.orgId!;
  const { projectId, title, type, parties } = req.body;

  if (!projectId || !title) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "projectId and title required." } });
    return;
  }

  // Validate inputs
  if (typeof projectId !== "string" || typeof title !== "string") {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "projectId and title must be strings." } });
    return;
  }
  if (title.length > 500 || projectId.length > 100) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Title or projectId too long." } });
    return;
  }
  if (parties && !Array.isArray(parties)) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "parties must be an array." } });
    return;
  }

  const db = getFirestore();
  const ref = await db
    .collection("organizations").doc(orgId)
    .collection("projects").doc(projectId)
    .collection("contracts")
    .add({
      title,
      status: "draft",
      statusHistory: [{ status: "draft", changedBy: "api", at: new Date() }],
      type: type ?? "",
      parties: parties ?? [],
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
      createdBy: "api",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  res.status(201).json({ data: { id: ref.id, projectId } });
});
