import { randomUUID } from "crypto";
import type { EventBus } from "./EventBus";
import { NoopEventBus } from "./NoopEventBus";
import { RabbitMQEventBus } from "./RabbitMQEventBus";
import { logger } from "../logger";

export interface CreateEventBusOptions {
  enabled: boolean;
  url?: string;
  exchange: string;
  serviceName: string;
}

/**
 * Factory function to create an EventBus instance
 * Never throws - always returns a working EventBus (NoopEventBus if RabbitMQ unavailable)
 */
export async function createEventBus(
  options: CreateEventBusOptions
): Promise<EventBus> {
  const { enabled, url, exchange, serviceName } = options;
  const serviceLogger = logger.child({ service: `${serviceName}EventBus` });

  // If disabled, return NoopEventBus
  if (!enabled) {
    serviceLogger.debug("EventBus disabled, using NoopEventBus");
    return new NoopEventBus(serviceName);
  }

  // If URL missing, return NoopEventBus with warning
  if (!url || url.trim() === "") {
    serviceLogger.warn("RABBITMQ_URL not provided, using NoopEventBus");
    return new NoopEventBus(serviceName);
  }

  // Try to connect to RabbitMQ with retries (for Docker startup timing)
  const maxRetries = 5;
  const retryDelayMs = 2000; // Start with 2 seconds

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      serviceLogger.debug(
        { url, exchange, attempt, maxRetries },
        "Attempting to connect to RabbitMQ..."
      );
      const eventBus = new RabbitMQEventBus({
        url,
        exchange,
        serviceName,
      });

      // Test connection by ensuring it's connected
      await eventBus.publish({
        id: randomUUID(),
        name: "system.health_check",
        payload: {},
        occurredAt: new Date().toISOString(),
        service: serviceName,
        version: 1,
      });

      serviceLogger.info("RabbitMQ EventBus created successfully");
      return eventBus;
    } catch (error) {
      const isLastAttempt = attempt === maxRetries;
      const errorMessage = error instanceof Error ? error.message : String(error);

      if (isLastAttempt) {
        // Final attempt failed - fallback to NoopEventBus
        serviceLogger.warn(
          {
            error: errorMessage,
            url,
            attempts: maxRetries,
          },
          "Failed to connect to RabbitMQ after retries, falling back to NoopEventBus"
        );
        return new NoopEventBus(serviceName);
      }

      // Retry with exponential backoff
      const delay = retryDelayMs * attempt;
      serviceLogger.debug(
        {
          error: errorMessage,
          attempt,
          maxRetries,
          retryInMs: delay,
        },
        "RabbitMQ connection failed, retrying..."
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // Should never reach here, but TypeScript needs it
  return new NoopEventBus(serviceName);
}

