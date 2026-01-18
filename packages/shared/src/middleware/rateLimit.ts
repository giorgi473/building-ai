import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "./requestId";
import { getRedisClient } from "../redis";
import { logger } from "../logger";
import { rateLimited } from "../errors";

export interface RateLimitOptions {
  name: string;
  limit: number;
  windowSec: number;
  keyGenerator: (req: RequestWithId) => string;
  enabled?: boolean;
}

/**
 * Mask sensitive information in rate limit keys for logging
 */
function maskKey(key: string): string {
  // Mask user IDs and IPs partially for logging
  return key
    .replace(/user:([a-f0-9-]{8})[a-f0-9-]+/gi, "user:$1***")
    .replace(/ip:(\d{1,3}\.\d{1,3}\.)\d{1,3}\.\d{1,3}/gi, "ip:$1***.***");
}

/**
 * Redis-based rate limiting middleware
 * Uses INCR + EXPIRE pattern for efficient rate limiting
 * Fails open if Redis is unavailable (allows request)
 */
export function rateLimit(options: RateLimitOptions) {
  const { name, limit, windowSec, keyGenerator, enabled = true } = options;

  return async (
    req: RequestWithId,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // If disabled, skip rate limiting
    if (!enabled) {
      return next();
    }

    // Get Redis client
    const redis = getRedisClient();
    if (!redis) {
      // Redis unavailable - fail open (allow request)
      logger.debug(
        { limiter: name, path: req.path },
        "Rate limiting skipped - Redis unavailable"
      );
      return next();
    }

    try {
      // Generate rate limit key (unmasked - used for Redis storage)
      const key = keyGenerator(req);
      const redisKey = `rl:${name}:${key}`;

      // Check if Redis is connected
      if (redis.status !== "ready") {
        // Redis not ready - fail open
        logger.debug(
          { limiter: name, path: req.path },
          "Rate limiting skipped - Redis not ready"
        );
        return next();
      }

      // Increment counter (using unmasked key for accurate rate limiting)
      const count = await redis.incr(redisKey);

      // Set expiration on first request
      if (count === 1) {
        await redis.expire(redisKey, windowSec);
      }

      // Check if limit exceeded
      if (count > limit) {
        // Log rate limit hit (masked key for privacy - original key used in Redis)
        logger.warn(
          {
            limiter: name,
            key: maskKey(key), // Masked only for logging, not for Redis storage
            path: req.path,
            requestId: req.requestId,
            count,
            limit,
          },
          "Rate limit exceeded"
        );

        // Set Retry-After header
        res.setHeader("Retry-After", windowSec.toString());

        // Return 429 error
        const error = rateLimited("Too many requests", "RATE_LIMITED");
        res.status(429).json({
          error: {
            code: error.code,
            message: error.message,
            requestId: req.requestId,
          },
        });
        return;
      }

      // Within limit - continue
      next();
    } catch (error) {
      // Redis error - fail open (allow request)
      logger.warn(
        {
          error: error instanceof Error ? error.message : String(error),
          limiter: name,
          path: req.path,
          requestId: req.requestId,
        },
        "Rate limiting error - failing open"
      );
      next();
    }
  };
}

