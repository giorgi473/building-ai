import { Request, Response, NextFunction } from "express";
import cors from "cors";

// CORS configuration
// Note: Browsers reject Access-Control-Allow-Origin: * when credentials: true
// So we only enable credentials when origin is not "*"
const corsOrigin = process.env.CORS_ORIGIN || "*";
const corsOptions = {
  origin: corsOrigin,
  // Only enable credentials if origin is not wildcard
  credentials: corsOrigin !== "*",
  optionsSuccessStatus: 200,
};

export const corsMiddleware = cors(corsOptions);

