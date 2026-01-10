import express, { Express } from "express";
import {
  corsMiddleware,
  requestIdMiddleware,
  httpLoggerMiddleware,
  errorHandlerMiddleware,
  notFoundMiddleware,
  logger,
} from "@iauristi/shared";
import healthRouter from "./routes/health";
import readyRouter from "./routes/ready";

export function createApp(): Express {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(requestIdMiddleware);
  app.use(httpLoggerMiddleware({ serviceName: process.env.SERVICE_NAME || "iam" }));
  app.use(corsMiddleware);

  // Routes
  app.use(healthRouter);
  app.use(readyRouter);

  // Error handling
  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}

