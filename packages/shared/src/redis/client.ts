import Redis from "ioredis";
import { logger } from "../logger";

let redisClient: Redis | null = null;
let redisUrl: string | undefined;

/**
 * Get or create Redis client singleton instance
 * Lazy connection - connects on first use
 */
export function getRedisClient(url?: string): Redis | null {
  // If URL provided and different from current, close old client
  if (url && url !== redisUrl) {
    if (redisClient) {
      redisClient.disconnect();
      redisClient = null;
    }
    redisUrl = url;
  }

  // If no URL provided, use default
  if (!redisUrl && !url) {
    redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
  } else if (url) {
    redisUrl = url;
  }

  // Return existing client if available
  if (redisClient && redisClient.status === "ready") {
    return redisClient;
  }

  // Create new client
  try {
    // Ensure we have a URL (should never be undefined at this point, but TypeScript needs it)
    const url = redisUrl || "redis://localhost:6379";
    
    redisClient = new Redis(url, {
      lazyConnect: true,
      retryStrategy: (times) => {
        // Exponential backoff, max 30 seconds
        const delay = Math.min(times * 50, 30000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      enableOfflineQueue: false, // Don't queue commands when offline
    });

    // Handle connection events
    redisClient.on("error", (error) => {
      logger.warn(
        { error: error.message, url: redisUrl },
        "Redis connection error"
      );
    });

    redisClient.on("connect", () => {
      logger.debug({ url: redisUrl }, "Redis connecting");
    });

    redisClient.on("ready", () => {
      logger.info({ url: redisUrl }, "Redis connected and ready");
    });

    redisClient.on("close", () => {
      logger.warn({ url: redisUrl }, "Redis connection closed");
    });

    // Attempt connection (non-blocking)
    redisClient.connect().catch((error) => {
      logger.warn(
        { error: error.message, url: redisUrl },
        "Failed to connect to Redis (will fail-open)"
      );
    });

    return redisClient;
  } catch (error) {
    logger.warn(
      {
        error: error instanceof Error ? error.message : String(error),
        url: redisUrl,
      },
      "Failed to create Redis client (will fail-open)"
    );
    return null;
  }
}

/**
 * Shutdown Redis connection cleanly
 */
export async function shutdownRedis(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit();
      redisClient = null;
      redisUrl = undefined;
      logger.info("Redis connection closed");
    } catch (error) {
      logger.warn(
        {
          error: error instanceof Error ? error.message : String(error),
        },
        "Error closing Redis connection"
      );
      // Force disconnect if quit fails
      redisClient?.disconnect();
      redisClient = null;
      redisUrl = undefined;
    }
  }
}

