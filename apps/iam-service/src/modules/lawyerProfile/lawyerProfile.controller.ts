import { Request, Response, NextFunction } from "express";
import { upsertProfileSchema } from "./lawyerProfile.schema";
import { upsertProfile, getProfile } from "./lawyerProfile.service";
import { unauthorized } from "@iauristi/shared";

export async function upsert(
  req: Request,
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

