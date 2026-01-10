/**
 * Domain event structure for event-driven architecture
 */
export interface DomainEvent {
  /**
   * Unique event ID (UUID) for deduplication and idempotency
   */
  id: string;

  /**
   * Event name (e.g., "user.registered", "org.invite.created")
   */
  name: string;

  /**
   * Event-specific payload data
   */
  payload: unknown;

  /**
   * ISO 8601 timestamp when event occurred
   */
  occurredAt: string;

  /**
   * Correlation ID (requestId) for tracing events back to requests
   */
  correlationId?: string;

  /**
   * Service name that published the event (e.g., "iam")
   */
  service: string;

  /**
   * Event schema version (default 1, for future schema evolution)
   */
  version: number;

  /**
   * Organization ID (optional, for routing/filtering without parsing body)
   */
  orgId?: string;

  /**
   * User ID (optional, for routing/filtering without parsing body)
   */
  userId?: string;
}

