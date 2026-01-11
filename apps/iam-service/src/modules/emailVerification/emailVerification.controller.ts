import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { unauthorized } from "@iauristi/shared";
import { createHash } from "crypto";
import {
  requestVerificationSchema,
  confirmVerificationSchema,
} from "./emailVerification.schema";
import {
  requestVerification,
  confirmVerification,
} from "./emailVerification.service";
import { publishEvent } from "../../lib/events";
import { prisma } from "../../lib/prisma";

export async function requestVerificationHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    // Validate body (empty object allowed)
    requestVerificationSchema.parse(req.body);

    const result = await requestVerification(req.user.userId);

    // Get user email for event
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { email: true },
    });

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && user) {
      publishEvent(
        eventBus,
        "user.email.verification.requested",
        {
          userId: req.user.userId,
          email: user.email,
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function confirmVerificationHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Parse body with Zod schema
    const data = confirmVerificationSchema.parse(req.body);

    const result = await confirmVerification(data.token);

    // Get user info for event (token is already used, so we need to find user another way)
    // Query the most recent verification for this token hash
    const tokenHash = createHash("sha256").update(data.token).digest("hex");

    const tokenRecord = await prisma.emailVerificationToken.findFirst({
      where: {
        tokenHash,
        usedAt: {
          not: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            emailVerifiedAt: true,
          },
        },
      },
      orderBy: {
        usedAt: "desc",
      },
    });

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && tokenRecord && tokenRecord.user.emailVerifiedAt) {
      publishEvent(
        eventBus,
        "user.email.verified",
        {
          userId: tokenRecord.user.id,
          email: tokenRecord.user.email,
          verifiedAt: tokenRecord.user.emailVerifiedAt.toISOString(),
        },
        req.requestId,
        {
          userId: tokenRecord.user.id,
        }
      );
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

