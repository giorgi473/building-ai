import { createApp } from "./server";
import { env } from "./config/env";
import { logger } from "@iauristi/shared";
import { prisma, pgPool } from "./lib/prisma";

const serviceLogger = logger.child({ service: "iam" });

async function bootstrap(): Promise<void> {
  const app = createApp();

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
  process.on("SIGTERM", async () => {
    serviceLogger.info("SIGTERM received, initiating graceful shutdown...");
    server.close(async () => {
      serviceLogger.info("HTTP server closed");
      await prisma.$disconnect();
      serviceLogger.info("Database connection closed");
      await pgPool.end();
      serviceLogger.info("Connection pool closed");
      serviceLogger.info("Shutdown complete");
      process.exit(0);
    });
  });

  process.on("SIGINT", async () => {
    serviceLogger.info("SIGINT received, initiating graceful shutdown...");
    server.close(async () => {
      serviceLogger.info("HTTP server closed");
      await prisma.$disconnect();
      serviceLogger.info("Database connection closed");
      await pgPool.end();
      serviceLogger.info("Connection pool closed");
      serviceLogger.info("Shutdown complete");
      process.exit(0);
    });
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

