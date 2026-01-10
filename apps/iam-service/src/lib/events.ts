import type { EventsEventBus } from "@iauristi/shared";

/**
 * Helper function to publish domain events
 * Non-blocking, fire-and-forget - never throws
 */
export function publishEvent(
  eventBus: EventsEventBus,
  name: string,
  payload: unknown,
  requestId?: string
): void {
  // Fire-and-forget - catch any errors
  eventBus
    .publish({
      name,
      payload,
      occurredAt: new Date().toISOString(),
      correlationId: requestId,
      service: process.env.SERVICE_NAME || "iam",
      version: 1,
    })
    .catch(() => {
      // Errors are already logged in EventBus implementation
      // This catch prevents unhandled promise rejection warnings
    });
}

