import { Router } from "express";
import { healthCheck } from "../db";
import { getJobStats } from "../jobs";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const [db, jobs] = await Promise.all([healthCheck(), getJobStats()]);
  res.json({ data: { status: "ok", db: db ? "up" : "down", jobs } });
});
