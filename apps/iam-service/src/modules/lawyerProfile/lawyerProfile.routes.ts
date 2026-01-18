import { Router } from "express";
import { upsert, getMe } from "./lawyerProfile.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { requireOrg } from "../../middleware/requireOrg";

const router = Router();

/**
 * @swagger
 * /lawyer-profile/me:
 *   put:
 *     summary: Create or update lawyer profile
 *     description: Creates or updates the lawyer profile for the authenticated user in the specified organization (owner or lawyer role required)
 *     tags: [Lawyer Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-org-id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpsertLawyerProfileRequest'
 *     responses:
 *       200:
 *         description: Lawyer profile created/updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 lawyerProfile:
 *                   $ref: '#/components/schemas/LawyerProfile'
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
 *         description: Forbidden - user is not an owner or lawyer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put("/me", requireAuth, requireOrg, upsert);

/**
 * @swagger
 * /lawyer-profile/me:
 *   get:
 *     summary: Get lawyer profile
 *     description: Returns the lawyer profile for the authenticated user in the specified organization (owner or lawyer role required)
 *     tags: [Lawyer Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-org-id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Lawyer profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 lawyerProfile:
 *                   $ref: '#/components/schemas/LawyerProfile'
 *                   nullable: true
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - user is not an owner or lawyer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/me", requireAuth, requireOrg, getMe);

export default router;

