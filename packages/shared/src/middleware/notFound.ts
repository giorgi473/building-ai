import { Request, Response, NextFunction } from "express";
import { notFound } from "../errors";

export function notFoundMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const error = notFound(`Route ${req.method} ${req.path} not found`);
  next(error);
}

