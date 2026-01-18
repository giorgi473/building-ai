import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { unauthorized } from "@iauristi/shared";
import { changePasswordSchema } from "./passwordChange.schema";
import { changePassword } from "./passwordChange.service";
import { publishEvent } from "../../lib/events";

export async function changePasswordHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Require authentication (requireAuth middleware should have set req.user)
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    // Parse body with Zod schema
    const data = changePasswordSchema.parse(req.body);

    // Call service to change password
    const result = await changePassword(
      req.user.userId,
      data.currentPassword,
      data.newPassword
    );

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "user.password.changed",
        {
          userId: req.user.userId,
          changedAt: result.changedAt.toISOString(),
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );
    }

    // Return success (don't include passwords or sensitive data)
    res.json({ changed: true });
  } catch (error) {
    next(error);
  }
}

