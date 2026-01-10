import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

router.get("/ready", async (_req: Request, res: Response) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ready",
      service: process.env.SERVICE_NAME || "iam",
      checks: {
        database: "ok",
      },
    });
  } catch (error) {
    res.status(503).json({
      status: "not_ready",
      service: process.env.SERVICE_NAME || "iam",
      checks: {
        database: "error",
      },
      error: process.env.NODE_ENV === "development" ? String(error) : undefined,
    });
  }
});

export default router;

