import { Request, Response, NextFunction } from "express";
import { forbidden } from "@iauristi/shared";
import { prisma } from "../lib/prisma";

export async function requireVerifiedEmail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw forbidden("Authentication required");
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { emailVerifiedAt: true },
    });

    if (!user) {
      throw forbidden("User not found");
    }

    if (!user.emailVerifiedAt) {
      throw forbidden(
        "Email verification required. Please verify your email address.",
        "EMAIL_NOT_VERIFIED"
      );
    }

    next();
  } catch (error) {
    next(error);
  }
}

