import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  getProfileHandler,
  patchProfileHandler,
  getSettingsHandler,
  patchSettingsHandler,
  deleteAvatarHandler,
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
 *     description: Updates the authenticated user's profile information. Supports updating avatarUrl and avatarKey for S3 file uploads.
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 80
 *                 example: "John Doe"
 *               phone:
 *                 type: string
 *                 minLength: 5
 *                 maxLength: 30
 *                 example: "+995555123456"
 *               avatarUrl:
 *                 type: string
 *                 format: uri
 *                 description: Public URL of the user avatar (from S3 upload)
 *                 example: "https://cdn.iauristi.ai/users/123/avatar/uuid.png"
 *               avatarKey:
 *                 type: string
 *                 description: S3 object key for the avatar (for future deletion)
 *                 example: "users/123/avatar/uuid.png"
 *               language:
 *                 type: string
 *                 enum: [ka, en, ru]
 *                 example: "ka"
 *               timezone:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 64
 *                 example: "Asia/Tbilisi"
 *               accountType:
 *                 type: string
 *                 enum: [person, lawyer, business_owner]
 *                 example: "person"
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

/**
 * @swagger
 * /me/avatar:
 *   delete:
 *     summary: Delete user avatar
 *     description: Deletes the authenticated user's avatar from S3 and clears avatarUrl and avatarKey from the database.
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Avatar deleted successfully, returns updated profile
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
router.delete("/me/avatar", requireAuth, deleteAvatarHandler);

export default router;

