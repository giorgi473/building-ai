import { Router } from "express";
import {
  requestPasswordResetHandler,
  confirmPasswordResetHandler,
} from "./passwordReset.controller";

const router = Router();

/**
 * @swagger
 * /auth/password-reset/request:
 *   post:
 *     summary: Request password reset
 *     description: Sends a password reset email to the provided email address. Always returns success to prevent email enumeration.
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address of the user requesting password reset
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Password reset email sent successfully (always returns success, even if email doesn't exist)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sent:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Validation error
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
router.post("/auth/password-reset/request", requestPasswordResetHandler);

/**
 * @swagger
 * /auth/password-reset/confirm:
 *   post:
 *     summary: Confirm password reset
 *     description: Resets user's password using the token from the password reset email
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - newPassword
 *             properties:
 *               token:
 *                 type: string
 *                 minLength: 10
 *                 description: Password reset token from email
 *                 example: "some-long-base64url-token"
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 maxLength: 72
 *                 description: New password (must contain at least one letter and one number)
 *                 example: "NewPassword123"
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 reset:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Invalid token, expired token, or password validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/auth/password-reset/confirm", confirmPasswordResetHandler);

export default router;

