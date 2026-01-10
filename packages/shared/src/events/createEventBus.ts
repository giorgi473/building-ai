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

  // Try to connect to RabbitMQ
  try {
    serviceLogger.debug({ url, exchange }, "Attempting to connect to RabbitMQ...");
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
    // Connection failed - fallback to NoopEventBus
    serviceLogger.warn(
      {
        error: error instanceof Error ? error.message : String(error),
        url,
      },
      "Failed to connect to RabbitMQ, falling back to NoopEventBus"
    );
    return new NoopEventBus(serviceName);
  }
}

