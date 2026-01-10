import amqp from "amqplib";
import type { DomainEvent } from "./types";
import type { EventBus } from "./EventBus";
import { logger } from "../logger";

export interface RabbitMQEventBusOptions {
  url: string;
  exchange: string;
  serviceName: string;
}

/**
 * RabbitMQ event bus implementation
 * Connects once and reuses channel for all publishes
 */
export class RabbitMQEventBus implements EventBus {
  private connectionModel: amqp.ChannelModel | null = null;
  private channel: amqp.ConfirmChannel | null = null;
  private readonly url: string;
  private readonly exchange: string;
  private readonly serviceLogger;
  private isShuttingDown = false;

  constructor(options: RabbitMQEventBusOptions) {
    this.url = options.url;
    this.exchange = options.exchange;
    this.serviceLogger = logger.child({ service: `${options.serviceName}EventBus` });
  }

  /**
   * Initialize connection and channel
   * Called lazily on first publish
   */
  private async ensureConnected(): Promise<void> {
    if (this.isShuttingDown) {
      return;
    }

    if (this.channel && this.connectionModel) {
      return;
    }

    try {
      this.serviceLogger.debug({ url: this.url }, "Connecting to RabbitMQ...");
      this.connectionModel = await amqp.connect(this.url);
      this.channel = await this.connectionModel.createConfirmChannel();

      // Declare exchange (idempotent)
      await this.channel.assertExchange(this.exchange, "topic", {
        durable: true,
      });

      // Handle connection errors
      this.connectionModel.connection.on("error", (err: Error) => {
        this.serviceLogger.warn({ error: err }, "RabbitMQ connection error");
        this.connectionModel = null;
        this.channel = null;
      });

      this.connectionModel.connection.on("close", () => {
        this.serviceLogger.warn("RabbitMQ connection closed");
        this.connectionModel = null;
        this.channel = null;
      });

      this.serviceLogger.info("RabbitMQ connected successfully");
    } catch (error) {
      this.serviceLogger.warn(
        { error: error instanceof Error ? error.message : String(error) },
        "Failed to connect to RabbitMQ"
      );
      this.connectionModel = null;
      this.channel = null;
      throw error;
    }
  }

  async publish(event: DomainEvent): Promise<void> {
    // Never throw - log and continue if publish fails
    try {
      if (this.isShuttingDown) {
        this.serviceLogger.debug({ eventName: event.name }, "Skipping publish during shutdown");
        return;
      }

      await this.ensureConnected();

      if (!this.channel) {
        this.serviceLogger.warn({ eventName: event.name }, "Channel not available, skipping publish");
        return;
      }

      const message = JSON.stringify({
        id: event.id,
        name: event.name,
        payload: event.payload,
        occurredAt: event.occurredAt,
        correlationId: event.correlationId,
        service: event.service,
        version: event.version,
      });

      // Routing key = event name (e.g., "org.invite.created")
      const routingKey = event.name;

      const published = this.channel.publish(
        this.exchange,
        routingKey,
        Buffer.from(message),
        {
          deliveryMode: 2, // Persistent
          timestamp: Date.now(),
          contentType: "application/json",
          headers: {
            "x-service": event.service,
            "x-event-name": event.name,
            "x-event-id": event.id,
            ...(event.correlationId ? { "x-correlation-id": event.correlationId } : {}),
            ...(event.orgId ? { "x-org-id": event.orgId } : {}),
            ...(event.userId ? { "x-user-id": event.userId } : {}),
          },
        }
      );

      if (!published) {
        this.serviceLogger.warn(
          { eventName: event.name, eventId: event.id, routingKey },
          "Failed to publish event (channel buffer full)"
        );
      } else {
        // Log successful publish
        this.serviceLogger.debug(
          {
            eventName: event.name,
            eventId: event.id,
            routingKey,
            correlationId: event.correlationId,
          },
          `Published event: ${event.name}`
        );

        // Check publisher confirms (non-blocking, fire-and-forget)
        // waitForConfirms() waits for all pending confirms, so we don't await it
        // If confirms fail, we'll log a warning but won't block the request
        this.channel
          .waitForConfirms()
          .then(() => {
            // All pending confirms succeeded - no action needed
          })
          .catch((err) => {
            // Some confirms failed - log warning
            this.serviceLogger.warn(
              {
                error: err instanceof Error ? err.message : String(err),
                eventName: event.name,
                eventId: event.id,
              },
              "Event not confirmed by broker"
            );
          });
      }
    } catch (error) {
      // Never throw - log and continue
      this.serviceLogger.warn(
        {
          error: error instanceof Error ? error.message : String(error),
          eventName: event.name,
        },
        "Failed to publish event"
      );
    }
  }

  async shutdown(): Promise<void> {
    this.isShuttingDown = true;

    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
        this.serviceLogger.info("RabbitMQ channel closed");
      }
    } catch (error) {
      this.serviceLogger.error(
        { error: error instanceof Error ? error.message : String(error) },
        "Error closing RabbitMQ channel"
      );
    }

    try {
      if (this.connectionModel) {
        await this.connectionModel.close();
        this.connectionModel = null;
        this.serviceLogger.info("RabbitMQ connection closed");
      }
    } catch (error) {
      this.serviceLogger.error(
        { error: error instanceof Error ? error.message : String(error) },
        "Error closing RabbitMQ connection"
      );
    }
  }
}

