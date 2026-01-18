import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import {
  createInviteSchema,
  acceptInviteSchema,
  createInviteLinkSchema,
} from "./invite.schema";
import {
  createInvite,
  acceptInvite,
  revokeInvite,
  listInvites,
  createInviteLink,
  previewInvite,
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

export async function createInviteLinkHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgId = req.params.orgId;
    if (!orgId) {
      throw badRequest("Organization ID is required");
    }

    const data = createInviteLinkSchema.parse(req.body);

    const result = await createInviteLink(orgId, req.user.userId, data);

    // Publish event (non-blocking) - NO token in payload
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.invite.link.created",
        {
          inviteId: result.inviteId,
          orgId,
          email: data.email,
          role: data.role,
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

    // IMPORTANT: Never log the token or URL (URL contains token)
    res.status(201).json({
      inviteUrl: result.inviteUrl,
      expiresAt: result.expiresAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

export async function previewInviteHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.query.token as string;

    if (!token || typeof token !== "string" || token.trim() === "") {
      res.json({ valid: false });
      return;
    }

    const result = await previewInvite(token);

    // Return response (expiresAt as ISO string)
    res.json({
      valid: result.valid,
      org: result.org,
      role: result.role,
      expiresAt: result.expiresAt?.toISOString(),
    });
  } catch (error) {
    // Generic error response - don't leak information
    res.json({ valid: false });
  }
}
