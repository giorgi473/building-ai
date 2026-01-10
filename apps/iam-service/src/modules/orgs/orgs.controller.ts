import { Request, Response, NextFunction } from "express";
import { createOrgSchema } from "./orgs.schema";
import { createOrg, getUserOrgs } from "./orgs.service";
import { unauthorized } from "@iauristi/shared";

export async function create(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const data = createOrgSchema.parse(req.body);
    const result = await createOrg(req.user.userId, data);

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

