import { Router } from "express";
import {
  listMembersHandler,
  updateMemberRoleHandler,
  removeMemberHandler,
} from "./members.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { requireOrg } from "../../middleware/requireOrg";
import { requireOwner } from "../../middleware/requireOwner";

const router = Router();

// List members (owner-only)
router.get(
  "/:orgId/members",
  requireAuth,
  requireOrg,
  requireOwner,
  listMembersHandler
);

// Update member role (owner-only)
router.patch(
  "/:orgId/members/:userId",
  requireAuth,
  requireOrg,
  requireOwner,
  updateMemberRoleHandler
);

// Remove member (owner-only)
router.delete(
  "/:orgId/members/:userId",
  requireAuth,
  requireOrg,
  requireOwner,
  removeMemberHandler
);

export default router;
