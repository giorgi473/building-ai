import express, { Express } from "express";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import {
  corsMiddleware,
  requestIdMiddleware,
  httpLoggerMiddleware,
  errorHandlerMiddleware,
  notFoundMiddleware,
  rateLimit,
  logger,
  getRedisClient,
  type EventsEventBus,
} from "@iauristi/shared";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import healthRouter from "./routes/health";
import readyRouter from "./routes/ready";
import authRouter from "./modules/auth/auth.routes";
import orgsRouter from "./modules/orgs/orgs.routes";
import lawyerProfileRouter from "./modules/lawyerProfile/lawyerProfile.routes";
import inviteRouter from "./modules/invites/invite.routes";
import membersRouter from "./modules/members/members.routes";
import meRouter from "./modules/me/me.routes";
import emailVerificationRouter from "./modules/emailVerification/emailVerification.routes";
import passwordResetRouter from "./modules/passwordReset/passwordReset.routes";
import passwordChangeRouter from "./modules/passwordChange/passwordChange.routes";
import filesRouter from "./modules/files/files.routes";

export function createApp(eventBus?: EventsEventBus): Express {
  const app = express();

  // Trust proxy for correct IP detection behind Nginx/API gateway
  // This ensures req.ip reflects the real client IP, not the proxy IP
  app.set("trust proxy", 1);

  // Attach EventBus to app.locals for controller access
  if (eventBus) {
    app.locals.eventBus = eventBus;
  }

  // Initialize Redis client if enabled
  if (env.REDIS_ENABLED) {
    getRedisClient(env.REDIS_URL);
  }

  // Middleware
  app.use(express.json());
  app.use(cookieParser());
  app.use(requestIdMiddleware);
  app.use(
    httpLoggerMiddleware({ serviceName: process.env.SERVICE_NAME || "iam" })
  );
  app.use(corsMiddleware);

  // Global rate limiter (120 requests per 60 seconds per IP)
  app.use(
    rateLimit({
      name: "global",
      limit: 120,
      windowSec: 60,
      keyGenerator: (req) => `ip:${req.ip || "unknown"}`,
      enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
    })
  );

  // Swagger Documentation
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "IAM Service API Documentation",
  }));

  // Routes
  app.use(healthRouter);
  app.use(readyRouter);
  app.use("/auth", authRouter);
  app.use("/auth", emailVerificationRouter);
  app.use("/auth", passwordResetRouter);
  app.use("/auth", passwordChangeRouter);
  app.use(filesRouter);
  app.use("/orgs", orgsRouter);
  app.use("/orgs", inviteRouter);
  app.use("/orgs", membersRouter);
  app.use("/lawyer-profile", lawyerProfileRouter);
  app.use("/", meRouter);

  // Error handling
  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}
