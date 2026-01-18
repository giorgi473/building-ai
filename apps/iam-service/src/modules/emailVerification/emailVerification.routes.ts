import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  requestVerificationHandler,
  confirmVerificationHandler,
} from "./emailVerification.controller";
import { rateLimit } from "@iauristi/shared";
import { env } from "../../config/env";
import type { RequestWithId } from "@iauristi/shared";

const router = Router();

/**
 * @swagger
 * /auth/verify-email/request:
 *   post:
 *     summary: Request email verification
 *     description: Sends a verification email to the authenticated user's email address
 *     tags: [Email Verification]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Verification email sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sent:
 *                   type: boolean
 *                   example: true
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests (cooldown or daily limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post(
  "/auth/verify-email/request",
  requireAuth,
  rateLimit({
    name: "emailVerification.request",
    limit: 5,
    windowSec: 600, // 10 minutes
    keyGenerator: (req: RequestWithId) => {
      // Use userId if authenticated, otherwise IP
      if (req.user?.userId) {
        return `user:${req.user.userId}`;
      }
      return `ip:${req.ip || "unknown"}`;
    },
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  requestVerificationHandler
);

/**
 * @swagger
 * /auth/verify-email/confirm:
 *   post:
 *     summary: Confirm email verification
 *     description: Verifies user's email address using the token from the verification email
 *     tags: [Email Verification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 minLength: 10
 *                 description: Verification token from email
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 verified:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Invalid or expired token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post(
  "/auth/verify-email/confirm",
  rateLimit({
    name: "emailVerification.confirm",
    limit: 20,
    windowSec: 600, // 10 minutes
    keyGenerator: (req) => `ip:${req.ip || "unknown"}`,
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  confirmVerificationHandler
);

export default router;

