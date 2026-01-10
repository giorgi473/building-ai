import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { badRequest, forbidden } from "@iauristi/shared";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function requireOrg(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw forbidden("Authentication required");
    }

    const orgId = req.headers["x-org-id"] as string;

    if (!orgId) {
      throw badRequest("Missing x-org-id header");
    }

    if (!UUID_REGEX.test(orgId)) {
      throw badRequest("Invalid x-org-id format (must be UUID)");
    }

    // Check membership exists
    const membership = await prisma.membership.findUnique({
      where: {
        userId_orgId: {
          userId: req.user.userId,
          orgId: orgId,
        },
      },
    });

    if (!membership) {
      throw forbidden("User is not a member of this organization");
    }

    req.org = {
      orgId: membership.orgId,
      role: membership.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}
