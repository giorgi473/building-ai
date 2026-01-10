import { Request, Response, NextFunction } from "express";
import { forbidden } from "@iauristi/shared";

export function requireOwner(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.org) {
    throw forbidden("Organization context required");
  }

  if (req.org.role !== "owner") {
    throw forbidden("Only organization owners can perform this action");
  }

  next();
}

