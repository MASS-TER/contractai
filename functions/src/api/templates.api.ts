/**
 * US-083 -- Public REST API: Template Endpoints
 */

import { Router, Response } from "express";
import { getFirestore } from "firebase-admin/firestore";
import { ApiRequest } from "./middleware";

export const templatesRouter = Router();

// GET /templates — List all templates
templatesRouter.get("/", async (req: ApiRequest, res: Response) => {
  if (!req.apiKeyPermissions?.includes("read_templates")) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Missing read_templates permission." } });
    return;
  }

  const orgId = req.orgId!;
  const db = getFirestore();
  const snap = await db
    .collection("organizations").doc(orgId)
    .collection("templates")
    .where("isActive", "==", true)
    .get();

  const data = snap.docs.map((d) => ({
    id: d.id,
    name: d.data().name,
    description: d.data().description,
    category: d.data().category,
    variableCount: (d.data().variables ?? []).length,
    isActive: d.data().isActive,
    createdAt: d.data().createdAt,
  }));

  res.json({ data, meta: { total: data.length } });
});

// GET /templates/:id — Detail
templatesRouter.get("/:id", async (req: ApiRequest, res: Response) => {
  if (!req.apiKeyPermissions?.includes("read_templates")) {
    res.status(403).json({ error: { code: "FORBIDDEN", message: "Missing read_templates permission." } });
    return;
  }

  const orgId = req.orgId!;
  const db = getFirestore();
  const snap = await db
    .collection("organizations").doc(orgId)
    .collection("templates").doc(req.params.id)
    .get();

  if (!snap.exists) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Template not found." } });
    return;
  }

  res.json({ data: { id: snap.id, ...snap.data() } });
});
