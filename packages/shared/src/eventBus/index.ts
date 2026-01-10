import { logger } from "../logger";

/**
 * Event bus interface for event-driven architecture.
 * Implementations can use RabbitMQ, NATS, Redis Pub/Sub, etc.
 */
export interface EventBus {
  /**
   * Publish an event to a topic
   */
  publish<T>(topic: string, payload: T): Promise<void>;

  /**
   * Subscribe to events on a topic
   */
  subscribe<T>(topic: string, handler: (payload: T) => Promise<void>): void;
}

/**
 * No-op event bus implementation that logs events but doesn't actually publish them.
 * Useful for development and testing, or as a placeholder before implementing a real message broker.
 */
export class NoopEventBus implements EventBus {
  private subscriptions: Map<string, Array<(payload: unknown) => Promise<void>>> = new Map();

  async publish<T>(topic: string, payload: T): Promise<void> {
    logger.info(
      {
        topic,
        payload,
        type: "event_published",
      },
      `[NoopEventBus] Published event to topic: ${topic}`
    );

    // Call subscribers synchronously (no actual message broker)
    const handlers = this.subscriptions.get(topic) || [];
    for (const handler of handlers) {
      try {
        await handler(payload);
      } catch (error) {
        logger.error(
          {
            topic,
            error,
            type: "event_handler_error",
          },
          `[NoopEventBus] Error in handler for topic: ${topic}`
        );
      }
    }
  }

  subscribe<T>(topic: string, handler: (payload: T) => Promise<void>): void {
    logger.info(
      {
        topic,
        type: "event_subscribed",
      },
      `[NoopEventBus] Subscribed to topic: ${topic}`
    );

    if (!this.subscriptions.has(topic)) {
      this.subscriptions.set(topic, []);
    }

    this.subscriptions.get(topic)!.push(handler as (payload: unknown) => Promise<void>);
  }
}

/**
 * Default event bus instance (no-op implementation).
 * Replace this with a real implementation (RabbitMQ, NATS, etc.) when ready.
 */
export const eventBus: EventBus = new NoopEventBus();

