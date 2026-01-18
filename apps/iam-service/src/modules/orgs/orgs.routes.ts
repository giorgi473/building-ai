import { Router } from "express";
import { create, getMe, updateOrgHandler, deleteLogoHandler } from "./orgs.controller";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

/**
 * @swagger
 * /orgs:
 *   post:
 *     summary: Create organization
 *     description: Creates a new organization and makes the creator an owner
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOrgRequest'
 *     responses:
 *       201:
 *         description: Organization created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateOrgResponse'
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
router.post("/", requireAuth, create);

/**
 * @swagger
 * /orgs/me:
 *   get:
 *     summary: Get user's organizations
 *     description: Returns all organizations the authenticated user is a member of
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's organizations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/UserOrgResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/me", requireAuth, getMe);

/**
 * @swagger
 * /orgs/{orgId}:
 *   patch:
 *     summary: Update organization
 *     description: Updates organization fields (name, logoUrl, logoKey). Only organization owners can update.
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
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
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 description: Organization name
 *                 example: "My Law Firm"
 *               logoUrl:
 *                 type: string
 *                 format: uri
 *                 description: Public URL of the organization logo
 *                 example: "https://cdn.iauristi.ai/orgs/123/logo/uuid.png"
 *               logoKey:
 *                 type: string
 *                 description: S3 object key for the logo (for future deletion)
 *                 example: "orgs/123/logo/uuid.png"
 *     responses:
 *       200:
 *         description: Organization updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrgResponse'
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
 *         description: Forbidden - user is not an owner of the organization
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/:orgId", requireAuth, updateOrgHandler);

/**
 * @swagger
 * /orgs/{orgId}/logo:
 *   delete:
 *     summary: Delete organization logo
 *     description: Deletes the organization's logo from S3 and clears logoUrl and logoKey from the database. Only organization owners can delete logos.
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Logo deleted successfully, returns updated organization
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrgResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - user is not an owner of the organization
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Organization not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete("/:orgId/logo", requireAuth, deleteLogoHandler);

export default router;

