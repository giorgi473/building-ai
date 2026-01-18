import { randomUUID } from "crypto";
import type { EventsEventBus } from "@iauristi/shared";

/**
 * Helper function to publish domain events
 * Non-blocking, fire-and-forget - never throws
 */
export function publishEvent(
  eventBus: EventsEventBus,
  name: string,
  payload: unknown,
  requestId?: string,
  options?: {
    orgId?: string;
    userId?: string;
  }
): void {
  // Fire-and-forget - catch any errors
  eventBus
    .publish({
      id: randomUUID(),
      name,
      payload,
      occurredAt: new Date().toISOString(),
      correlationId: requestId,
      service: process.env.SERVICE_NAME || "iam",
      version: 1,
      orgId: options?.orgId,
      userId: options?.userId,
    })
    .catch(() => {
      // Errors are already logged in EventBus implementation
      // This catch prevents unhandled promise rejection warnings
    });
}

