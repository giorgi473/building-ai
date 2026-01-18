import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt";
import { unauthorized } from "@iauristi/shared";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw unauthorized("Missing or invalid authorization header");
  }

  const token = authHeader.substring(7); // Remove "Bearer " prefix
  const payload = verifyAccessToken(token);

  if (!payload) {
    throw unauthorized("Invalid or expired token");
  }

  req.user = {
    userId: payload.userId,
    email: payload.email,
  };

  next();
}

