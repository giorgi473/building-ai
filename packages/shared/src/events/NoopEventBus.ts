import type { DomainEvent } from "./types";
import type { EventBus } from "./EventBus";
import { logger } from "../logger";

/**
 * No-op event bus implementation that logs events but doesn't actually publish them.
 * Useful for development, testing, or when RabbitMQ is unavailable.
 */
export class NoopEventBus implements EventBus {
  private readonly serviceLogger;

  constructor(serviceName: string = "unknown") {
    this.serviceLogger = logger.child({ service: `${serviceName}EventBus` });
  }

  async publish(event: DomainEvent): Promise<void> {
    this.serviceLogger.info(
      {
        eventId: event.id,
        eventName: event.name,
        payload: event.payload,
        correlationId: event.correlationId,
        occurredAt: event.occurredAt,
        service: event.service,
        version: event.version,
        orgId: event.orgId,
        userId: event.userId,
      },
      `[NoopEventBus] Event: ${event.name}`
    );
  }

  async shutdown(): Promise<void> {
    // No-op: nothing to close
  }
}

