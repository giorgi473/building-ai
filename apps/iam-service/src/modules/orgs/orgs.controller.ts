import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { createOrgSchema } from "./orgs.schema";
import { createOrg, getUserOrgs } from "./orgs.service";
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

