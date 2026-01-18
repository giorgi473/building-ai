import type { EventsEventBus } from "@iauristi/shared";

declare global {
  namespace Express {
    interface Request {
      user?: { userId: string; email: string };
      org?: { orgId: string; role: string };
    }

    interface Locals {
      eventBus?: EventsEventBus;
    }
  }
}

export {};
