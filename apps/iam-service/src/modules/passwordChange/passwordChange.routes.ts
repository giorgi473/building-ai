import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { changePasswordHandler } from "./passwordChange.controller";

const router = Router();

/**
 * @swagger
 * /auth/password/change:
 *   post:
 *     summary: Change password (authenticated)
 *     description: Allows an authenticated user to change their password by providing the current password and a new password. All refresh tokens are revoked after password change, forcing re-login everywhere.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 minLength: 1
 *                 description: Current password of the user
 *                 example: "CurrentPassword123"
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 maxLength: 72
 *                 description: New password (must be different from current password, contain at least one letter and one number)
 *                 example: "NewPassword456"
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 changed:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Validation error, password not set, or new password same as current password
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid current password or authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/auth/password/change", requireAuth, changePasswordHandler);

export default router;

