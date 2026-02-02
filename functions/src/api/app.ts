/**
 * US-081 -- Public REST API Express App
 */

import express from "express";
import cors from "cors";
import { defineString } from "firebase-functions/params";
import { apiKeyAuth, rateLimiter } from "./middleware";
import { contractsRouter } from "./contracts.api";
import { templatesRouter } from "./templates.api";

const allowedOrigins = defineString("ALLOWED_ORIGINS", { default: "https://pactly.app,https://app.pactly.app" });

const app = express();

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (server-to-server API calls)
    if (!origin) return callback(null, true);
    const allowed = allowedOrigins.value().split(",").map((s) => s.trim());
    if (allowed.includes(origin)) return callback(null, true);
    callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  allowedHeaders: ["Content-Type", "x-api-key", "Authorization"],
  maxAge: 86400,
}));
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Auth + rate limiting for all /v1 routes
app.use("/v1", apiKeyAuth, rateLimiter);

// Mount routers
app.use("/v1/contracts", contractsRouter);
app.use("/v1/templates", templatesRouter);

export { app };
