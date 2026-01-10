import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors";
import { RequestWithId } from "./requestId";

export function errorHandlerMiddleware(
  err: Error,
  req: RequestWithId,
  res: Response,
  next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        requestId: req.requestId,
      },
    });
    return;
  }

  // Unknown error
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
      requestId: req.requestId,
    },
  });
}

