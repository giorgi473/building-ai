import { Router } from "express";
import {
  createInviteHandler,
  acceptInviteHandler,
  listInvitesHandler,
  revokeInviteHandler,
  createInviteLinkHandler,
  previewInviteHandler,
} from "./invite.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { requireOrg } from "../../middleware/requireOrg";
import { requireOwner } from "../../middleware/requireOwner";

const router = Router();

/**
 * @swagger
 * /orgs/{orgId}/invites:
 *   post:
 *     summary: Create organization invite
 *     description: Creates an invitation for a user to join the organization (owner-only)
 *     tags: [Invites]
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
 *       - in: header
 *         name: x-org-id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID (must match path parameter)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateInviteRequest'
 *     responses:
 *       201:
 *         description: Invite created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateInviteResponse'
 *       400:
 *         description: Validation error or organization ID mismatch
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
 *         description: Forbidden - user is not an owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post(
  "/:orgId/invites",
  requireAuth,
  requireOrg,
  requireOwner,
  createInviteHandler
);

/**
 * @swagger
 * /orgs/invites/accept:
 *   post:
 *     summary: Accept organization invite
 *     description: Accepts an invitation to join an organization using the invite token
 *     tags: [Invites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AcceptInviteRequest'
 *     responses:
 *       200:
 *         description: Invite accepted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AcceptInviteResponse'
 *       400:
 *         description: Validation error or invalid token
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
 *       404:
 *         description: Invite not found or expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/invites/accept", requireAuth, acceptInviteHandler);

/**
 * @swagger
 * /orgs/{orgId}/invites/link:
 *   post:
 *     summary: Create organization invite link
 *     description: Creates a QR-friendly invite link for a user to join the organization (owner-only)
 *     tags: [Invites]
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
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address of the user to invite
 *                 example: "user@example.com"
 *               role:
 *                 type: string
 *                 enum: [lawyer, admin]
 *                 default: lawyer
 *                 description: Role for the invited user
 *               expiresInDays:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 30
 *                 default: 7
 *                 description: Number of days until the invite expires
 *     responses:
 *       201:
 *         description: Invite link created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 inviteUrl:
 *                   type: string
 *                   format: uri
 *                   description: QR-friendly invite URL
 *                   example: "https://iauristi.online/invite?token=..."
 *                 expiresAt:
 *                   type: string
 *                   format: date-time
 *                   description: When the invite expires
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
 *         description: Forbidden - user is not an owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
 */
router.post(
  "/:orgId/invites/link",
  requireAuth,
  createInviteLinkHandler
);

/**
 * @swagger
 * /orgs/invites/preview:
 *   get:
 *     summary: Preview organization invite
 *     description: Returns minimal organization information for a valid invite token (public endpoint)
 *     tags: [Invites]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Invite token from the invite URL
 *     responses:
 *       200:
 *         description: Invite preview information (always returns 200, check 'valid' field)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 valid:
 *                   type: boolean
 *                   description: Whether the invite token is valid
 *                 org:
 *                   type: object
 *                   nullable: true
 *                   description: Organization information (only present if valid=true)
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     name:
 *                       type: string
 *                     logoUrl:
 *                       type: string
 *                       nullable: true
 *                 role:
 *                   type: string
 *                   nullable: true
 *                   description: Role for the invite (only present if valid=true)
 *                 expiresAt:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *                   description: When the invite expires (only present if valid=true)
 *             examples:
 *               valid:
 *                 summary: Valid token
 *                 value:
 *                   valid: true
 *                   org:
 *                     id: "123e4567-e89b-12d3-a456-426614174000"
 *                     name: "Example Organization"
 *                     logoUrl: null
 *                   role: "lawyer"
 *                   expiresAt: "2026-01-18T12:00:00Z"
 *               invalid:
 *                 summary: Invalid or expired token
 *                 value:
 *                   valid: false
 */
router.get("/invites/preview", previewInviteHandler);

/**
 * @swagger
 * /orgs/{orgId}/invites:
 *   get:
 *     summary: List organization invites
 *     description: Returns all invites for an organization (owner-only)
 *     tags: [Invites]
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
 *       - in: header
 *         name: x-org-id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID (must match path parameter)
 *     responses:
 *       200:
 *         description: List of invites
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 invites:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Invite'
 *       400:
 *         description: Organization ID mismatch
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
 *         description: Forbidden - user is not an owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get(
  "/:orgId/invites",
  requireAuth,
  requireOrg,
  requireOwner,
  listInvitesHandler
);

/**
 * @swagger
 * /orgs/{orgId}/invites/{inviteId}:
 *   delete:
 *     summary: Revoke organization invite
 *     description: Revokes an invitation (owner-only)
 *     tags: [Invites]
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
 *       - in: path
 *         name: inviteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Invite ID
 *       - in: header
 *         name: x-org-id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID (must match path parameter)
 *     responses:
 *       200:
 *         description: Invite revoked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Invite revoked successfully
 *       400:
 *         description: Organization ID mismatch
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
 *         description: Forbidden - user is not an owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Invite not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete(
  "/:orgId/invites/:inviteId",
  requireAuth,
  requireOrg,
  requireOwner,
  revokeInviteHandler
);

export default router;
