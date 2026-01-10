import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { upsertProfileSchema } from "./lawyerProfile.schema";
import { upsertProfile, getProfile } from "./lawyerProfile.service";
import { unauthorized } from "@iauristi/shared";
import { publishEvent } from "../../lib/events";

export async function upsert(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.org) {
      throw unauthorized("Authentication and organization context required");
    }

    const data = upsertProfileSchema.parse(req.body);
    const profile = await upsertProfile(
      req.user.userId,
      req.org.orgId,
      req.org.role,
      data
    );

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "lawyer.profile.updated",
        {
          userId: req.user.userId,
          orgId: req.org.orgId,
          fields: profile.fields,
        },
        req.requestId,
        {
          orgId: req.org.orgId,
          userId: req.user.userId,
        }
      );
    }

    res.json({ lawyerProfile: profile });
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
    if (!req.user || !req.org) {
      throw unauthorized("Authentication and organization context required");
    }

    const profile = await getProfile(req.user.userId, req.org.orgId);

    res.json({ lawyerProfile: profile });
  } catch (error) {
    next(error);
  }
}

