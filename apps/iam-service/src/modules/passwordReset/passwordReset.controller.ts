import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { createHash } from "crypto";
import {
  requestPasswordResetSchema,
  confirmPasswordResetSchema,
} from "./passwordReset.schema";
import {
  requestPasswordReset,
  confirmPasswordReset,
} from "./passwordReset.service";
import { publishEvent } from "../../lib/events";
import { prisma } from "../../lib/prisma";

export async function requestPasswordResetHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Parse body with Zod schema
    const data = requestPasswordResetSchema.parse(req.body);

    const result = await requestPasswordReset(data.email);

    // Find user to get userId for event (only if user exists)
    // Normalize email same way as service
    const normalizedEmail = data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    // Publish event (non-blocking) - only userId if user exists, avoid email
    const eventBus = req.app.locals.eventBus;
    if (eventBus && user) {
      publishEvent(
        eventBus,
        "user.password.reset.requested",
        {
          userId: user.id,
        },
        req.requestId,
        {
          userId: user.id,
        }
      );
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function confirmPasswordResetHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Parse body with Zod schema
    const data = confirmPasswordResetSchema.parse(req.body);

    const result = await confirmPasswordReset(data.token, data.newPassword);

    // Get user info for event (token is already used, so we need to find user another way)
    // Query the most recent password reset token for this token hash
    const tokenHash = createHash("sha256").update(data.token).digest("hex");

    const tokenRecord = await prisma.passwordResetToken.findFirst({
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
            passwordChangedAt: true,
          },
        },
      },
      orderBy: {
        usedAt: "desc",
      },
    });

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && tokenRecord && tokenRecord.user.passwordChangedAt) {
      publishEvent(
        eventBus,
        "user.password.reset.completed",
        {
          userId: tokenRecord.user.id,
          at: tokenRecord.user.passwordChangedAt.toISOString(),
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

