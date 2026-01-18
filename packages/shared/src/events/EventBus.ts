import type { DomainEvent } from "./types";

/**
 * Event bus interface for publishing domain events
 */
export interface EventBus {
  /**
   * Publish a domain event
   * Non-blocking, never throws - failures are logged internally
   */
  publish(event: DomainEvent): Promise<void>;

  /**
   * Gracefully shutdown the event bus
   * Closes connections, channels, etc.
   */
  shutdown?(): Promise<void>;
}

