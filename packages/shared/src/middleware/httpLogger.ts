import { Request, Response, NextFunction } from "express";
import { logger } from "../logger";
import { RequestWithId } from "./requestId";

export interface HttpLoggerOptions {
  serviceName?: string;
}

export function httpLoggerMiddleware(options: HttpLoggerOptions = {}) {
  const serviceName = options.serviceName || process.env.SERVICE_NAME || "unknown";

  return (req: RequestWithId, res: Response, next: NextFunction): void => {
    const startTime = Date.now();
    const requestId = req.requestId || "unknown";

    // Log request start (only in debug mode to reduce noise)
    if (process.env.LOG_LEVEL === "debug") {
      logger.debug(
        {
          method: req.method,
          path: req.path,
          requestId,
          service: serviceName,
        },
        `→ ${req.method} ${req.path}`
      );
    }

    // Override res.end to capture response details
    const originalEnd = res.end.bind(res);
    res.end = function (
      chunk?: unknown,
      encoding?: BufferEncoding | (() => void),
      cb?: () => void
    ) {
      const latency = Date.now() - startTime;

      const statusIcon =
        res.statusCode >= 500
          ? "[ERROR]"
          : res.statusCode >= 400
          ? "[WARN]"
          : res.statusCode >= 300
          ? "[REDIRECT]"
          : "[OK]";

      logger.info(
        {
          method: req.method,
          path: req.path,
          status: res.statusCode,
          latency,
          requestId,
          service: serviceName,
        },
        `${statusIcon} ${req.method} ${req.path} ${res.statusCode} ${latency}ms`
      );

      if (typeof encoding === "function") {
        return originalEnd(chunk, encoding);
      }
      if (typeof cb === "function") {
        return originalEnd(chunk, encoding as BufferEncoding, cb);
      }
      return originalEnd(chunk, encoding as BufferEncoding);
    };

    next();
  };
}

