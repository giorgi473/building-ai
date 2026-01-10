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

    // Try to get orgId from params first (for routes like /orgs/:orgId/invites)
    // Otherwise fall back to x-org-id header
    const orgIdFromParams = req.params.orgId;
    const orgIdFromHeader = req.headers["x-org-id"] as string;
    const orgId = orgIdFromParams || orgIdFromHeader;

    if (!orgId) {
      throw badRequest("Missing organization ID (provide x-org-id header or orgId in path)");
    }

    if (!UUID_REGEX.test(orgId)) {
      throw badRequest("Invalid organization ID format (must be UUID)");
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
