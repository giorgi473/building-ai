import express, { Express } from "express";
import cookieParser from "cookie-parser";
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
import authRouter from "./modules/auth/auth.routes";
import orgsRouter from "./modules/orgs/orgs.routes";
import lawyerProfileRouter from "./modules/lawyerProfile/lawyerProfile.routes";
import inviteRouter from "./modules/invites/invite.routes";
import membersRouter from "./modules/members/members.routes";

export function createApp(): Express {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(cookieParser());
  app.use(requestIdMiddleware);
  app.use(httpLoggerMiddleware({ serviceName: process.env.SERVICE_NAME || "iam" }));
  app.use(corsMiddleware);

  // Routes
  app.use(healthRouter);
  app.use(readyRouter);
  app.use("/auth", authRouter);
  app.use("/orgs", orgsRouter);
  app.use("/orgs", inviteRouter);
  app.use("/orgs", membersRouter);
  app.use("/lawyer-profile", lawyerProfileRouter);

  // Error handling
  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}

