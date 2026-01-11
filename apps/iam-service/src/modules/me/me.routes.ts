import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  getProfileHandler,
  patchProfileHandler,
  getSettingsHandler,
  patchSettingsHandler,
} from "./me.controller";

const router = Router();

/**
 * @swagger
 * /me/profile:
 *   get:
 *     summary: Get current user profile
 *     description: Returns the authenticated user's profile information
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile information
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/me/profile", requireAuth, getProfileHandler);

/**
 * @swagger
 * /me/profile:
 *   patch:
 *     summary: Update current user profile
 *     description: Updates the authenticated user's profile information
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PatchProfileRequest'
 *     responses:
 *       200:
 *         description: Updated profile information
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/me/profile", requireAuth, patchProfileHandler);

/**
 * @swagger
 * /me/settings:
 *   get:
 *     summary: Get current user settings
 *     description: Returns the authenticated user's settings (notifications, preferences, defaultOrgId)
 *     tags: [User Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User settings
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SettingsResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/me/settings", requireAuth, getSettingsHandler);

/**
 * @swagger
 * /me/settings:
 *   patch:
 *     summary: Update current user settings
 *     description: Updates the authenticated user's settings (notifications, preferences, defaultOrgId)
 *     tags: [User Settings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PatchSettingsRequest'
 *     responses:
 *       200:
 *         description: Updated settings
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SettingsResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden (e.g., trying to set defaultOrgId for org user is not a member of)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/me/settings", requireAuth, patchSettingsHandler);

export default router;

