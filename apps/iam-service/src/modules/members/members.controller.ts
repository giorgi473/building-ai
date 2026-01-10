import { Request, Response, NextFunction } from "express";
import { updateMemberRoleSchema } from "./members.schema";
import {
  listMembers,
  updateMemberRole,
  removeMember,
} from "./members.service";
import { unauthorized, badRequest } from "@iauristi/shared";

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
  req: Request,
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

    const member = await updateMemberRole(orgId, userId, req.user.userId, data);

    res.json({ member });
  } catch (error) {
    next(error);
  }
}

export async function removeMemberHandler(
  req: Request,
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

    await removeMember(orgId, userId, req.user.userId);

    res.json({ message: "Member removed successfully" });
  } catch (error) {
    next(error);
  }
}
