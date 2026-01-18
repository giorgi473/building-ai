import { createApp } from "./server";
import { env } from "./config/env";
import { logger, createEventBus, shutdownRedis } from "@iauristi/shared";
import { prisma, pgPool } from "./lib/prisma";

const serviceLogger = logger.child({ service: "iam" });

async function bootstrap(): Promise<void> {
  // Create EventBus
  const eventBus = await createEventBus({
    enabled: env.RABBITMQ_ENABLED ?? false,
    url: env.RABBITMQ_URL,
    exchange: env.EVENTS_EXCHANGE || "iauristi.events",
    serviceName: env.SERVICE_NAME || "iam",
  });

  const app = createApp(eventBus);

  const server = app.listen(env.PORT, () => {
    serviceLogger.info(
      {
        port: env.PORT,
        service: env.SERVICE_NAME,
        environment: env.NODE_ENV,
      },
      `${env.SERVICE_NAME} service started successfully on port ${env.PORT}`
    );
  });

  // Graceful shutdown
  const shutdown = async () => {
    serviceLogger.info("Initiating graceful shutdown...");
    
    // Close HTTP server
    server.close(() => {
      serviceLogger.info("HTTP server closed");
    });

    // Close EventBus
    try {
      if (eventBus.shutdown) {
        await eventBus.shutdown();
        serviceLogger.info("EventBus closed");
      }
    } catch (error) {
      serviceLogger.error(
        { error: error instanceof Error ? error.message : String(error) },
        "Error closing EventBus"
      );
    }

    // Close Redis connection
    if (env.REDIS_ENABLED) {
      try {
        await shutdownRedis();
        serviceLogger.info("Redis connection closed");
      } catch (error) {
        serviceLogger.error(
          { error: error instanceof Error ? error.message : String(error) },
          "Error closing Redis connection"
        );
      }
    }

    // Close database connections
    await prisma.$disconnect();
    serviceLogger.info("Database connection closed");
    await pgPool.end();
    serviceLogger.info("Connection pool closed");
    serviceLogger.info("Shutdown complete");
    process.exit(0);
  };

  process.on("SIGTERM", async () => {
    serviceLogger.info("SIGTERM received");
    await shutdown();
  });

  process.on("SIGINT", async () => {
    serviceLogger.info("SIGINT received");
    await shutdown();
  });
}

bootstrap().catch((error) => {
  serviceLogger.error(
    {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    },
    "Failed to start server"
  );
  process.exit(1);
});

