import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { createOrgSchema, patchOrgSchema } from "./orgs.schema";
import { createOrg, getUserOrgs, updateOrg, deleteLogo } from "./orgs.service";
import { unauthorized } from "@iauristi/shared";
import { publishEvent } from "../../lib/events";

export async function create(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const data = createOrgSchema.parse(req.body);
    const result = await createOrg(req.user.userId, data);

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.created",
        {
          orgId: result.org.id,
          name: result.org.name,
          type: result.org.type,
          userId: req.user.userId,
        },
        req.requestId,
        {
          orgId: result.org.id,
          userId: req.user.userId,
        }
      );
    }

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const orgs = await getUserOrgs(req.user.userId);

    res.json(orgs);
  } catch (error) {
    next(error);
  }
}

export async function updateOrgHandler(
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
      throw new Error("Organization ID is required");
    }

    const data = patchOrgSchema.parse(req.body);
    const updatedOrg = await updateOrg(req.user.userId, orgId, data);

    // Publish event if logo fields changed
    const eventBus = req.app.locals.eventBus;
    if (eventBus && (data.logoUrl !== undefined || data.logoKey !== undefined)) {
      publishEvent(
        eventBus,
        "org.logo.updated",
        {
          orgId,
          userId: req.user.userId,
          logoUrl: updatedOrg.logoUrl,
          logoKey: updatedOrg.logoKey,
        },
        req.requestId,
        {
          orgId,
          userId: req.user.userId,
        }
      );
    }

    res.json(updatedOrg);
  } catch (error) {
    next(error);
  }
}

export async function deleteLogoHandler(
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
      throw new Error("Organization ID is required");
    }

    const updatedOrg = await deleteLogo(req.user.userId, orgId);

    // Publish logo updated event
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "org.logo.updated",
        {
          orgId,
          userId: req.user.userId,
          logoUrl: null,
          logoKey: null,
        },
        req.requestId,
        {
          orgId,
          userId: req.user.userId,
        }
      );
    }

    res.json(updatedOrg);
  } catch (error) {
    next(error);
  }
}

