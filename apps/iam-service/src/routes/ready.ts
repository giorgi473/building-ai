import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

/**
 * @swagger
 * /ready:
 *   get:
 *     summary: Readiness check endpoint
 *     description: Checks if the service is ready to accept traffic by testing database connectivity
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is ready
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ReadyResponse'
 *       503:
 *         description: Service is not ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: not_ready
 *                 service:
 *                   type: string
 *                   example: iam
 *                 checks:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: string
 *                       example: error
 */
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

