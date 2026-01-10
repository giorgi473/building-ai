import { Router } from "express";
import {
  createInviteHandler,
  acceptInviteHandler,
  listInvitesHandler,
  revokeInviteHandler,
} from "./invite.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { requireOrg } from "../../middleware/requireOrg";
import { requireOwner } from "../../middleware/requireOwner";

const router = Router();

// Create invite (owner-only)
// Note: requireOrg middleware reads x-org-id header, but we also need to verify it matches :orgId param
router.post(
  "/:orgId/invites",
  requireAuth,
  requireOrg,
  requireOwner,
  createInviteHandler
);

// Accept invite (authenticated user) - no org context needed
router.post("/invites/accept", requireAuth, acceptInviteHandler);

// List invites (owner-only, optional)
router.get(
  "/:orgId/invites",
  requireAuth,
  requireOrg,
  requireOwner,
  listInvitesHandler
);

// Revoke invite (owner-only, optional)
router.delete(
  "/:orgId/invites/:inviteId",
  requireAuth,
  requireOrg,
  requireOwner,
  revokeInviteHandler
);

export default router;
