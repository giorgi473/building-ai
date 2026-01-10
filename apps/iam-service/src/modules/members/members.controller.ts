import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { updateMemberRoleSchema } from "./members.schema";
import {
  listMembers,
  updateMemberRole,
  removeMember,
} from "./members.service";
import { unauthorized, badRequest } from "@iauristi/shared";
import { publishEvent } from "../../lib/events";

export async function listMembersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;

    // Verify orgId matches x-org-id header
    if (!req.org || req.org.orgId !== orgId) {
      throw badRequest("Organization ID mismatch");
    }

    const members = await listMembers(orgId, req.user.userId);

    res.json({ members });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRoleHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;
    const userId = req.params.userId;
    const data = updateMemberRoleSchema.parse(req.body);

    // Verify orgId matches x-org-id header
    if (!req.org || req.org.orgId !== orgId) {
      throw badRequest("Organization ID mismatch");
    }

    // Get current member to know old role
    const currentMembers = await listMembers(orgId, req.user.userId);
    const currentMember = currentMembers.find((m) => m.userId === userId);
    const oldRole = currentMember?.role;

    const member = await updateMemberRole(orgId, userId, req.user.userId, data);

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && oldRole) {
      publishEvent(
        eventBus,
        "org.member.role_updated",
        {
          orgId,
          userId,
          oldRole,
          newRole: member.role,
        },
        req.requestId,
        {
          orgId,
          userId,
        }
      );
    }

    res.json({ member });
  } catch (error) {
    next(error);
  }
}

export async function removeMemberHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;
    const userId = req.params.userId;

    // Verify orgId matches x-org-id header
    if (!req.org || req.org.orgId !== orgId) {
      throw badRequest("Organization ID mismatch");
    }

    // Get member info before removal
    const currentMembers = await listMembers(orgId, req.user.userId);
    const memberToRemove = currentMembers.find((m) => m.userId === userId);
    const role = memberToRemove?.role;

    await removeMember(orgId, userId, req.user.userId);

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.member.removed",
        {
          orgId,
          userId,
          role: role || "unknown",
        },
        req.requestId,
        {
          orgId,
          userId,
        }
      );
    }

    res.json({ message: "Member removed successfully" });
  } catch (error) {
    next(error);
  }
}
