import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { createInviteSchema, acceptInviteSchema } from "./invite.schema";
import {
  createInvite,
  acceptInvite,
  revokeInvite,
  listInvites,
} from "./invite.service";
import { unauthorized, badRequest } from "@iauristi/shared";
import { publishEvent } from "../../lib/events";

export async function createInviteHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;
    
    // Verify orgId matches x-org-id header (set by requireOrg middleware)
    if (!req.org || req.org.orgId !== orgId) {
      throw badRequest("Organization ID mismatch");
    }

    const data = createInviteSchema.parse(req.body);

    const result = await createInvite(orgId, req.user.userId, data);

    // Publish event (non-blocking) - NO token in payload
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.invite.created",
        {
          inviteId: result.inviteId,
          orgId,
          email: result.email,
          role: result.role,
          createdByUserId: req.user.userId,
          expiresAt: result.expiresAt.toISOString(),
        },
        req.requestId,
        {
          orgId,
          userId: req.user.userId,
        }
      );
    }

    // IMPORTANT: Do not log the inviteToken
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function acceptInviteHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const data = acceptInviteSchema.parse(req.body);
    const result = await acceptInvite(req.user.userId, data.token);

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.invite.accepted",
        {
          orgId: result.org.id,
          userId: req.user.userId,
          email: req.user.email,
          role: result.membership.role,
        },
        req.requestId,
        {
          orgId: result.org.id,
          userId: req.user.userId,
        }
      );
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listInvitesHandler(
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

    const invites = await listInvites(orgId, req.user.userId);

    res.json({ invites });
  } catch (error) {
    next(error);
  }
}

export async function revokeInviteHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;
    const inviteId = req.params.inviteId;

    // Verify orgId matches x-org-id header
    if (!req.org || req.org.orgId !== orgId) {
      throw badRequest("Organization ID mismatch");
    }

    await revokeInvite(orgId, inviteId, req.user.userId);

    res.json({ message: "Invite revoked successfully" });
  } catch (error) {
    next(error);
  }
}
