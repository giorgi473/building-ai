import { z } from "zod";
import { loadEnv } from "@iauristi/shared";
import { config } from "dotenv";
import { resolve } from "path";

// Load .env files before validating schema
// Try service directory first, then root directory
const serviceDir = process.cwd();
const rootDir = resolve(serviceDir, "../..");
config({ path: resolve(serviceDir, ".env") });
config({ path: resolve(rootDir, ".env") });

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  SERVICE_NAME: z.string().default("iam"),
  PORT: z.string().default("3001").transform(Number),
  // DATABASE_URL is required in production, optional in    development (with fallback in prisma.ts)
  DATABASE_URL: z
    .string()
    .optional()
    .refine(
      (val) => {
        // In production, DATABASE_URL must be set
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        // In development/test, optional (fallback handled in prisma.ts)
        return true;
      },
      {
        message: "DATABASE_URL is required in production",
      },
    ),
  LOG_LEVEL: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),
  QDRANT_URL: z.string().optional(),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  REDIS_ENABLED: z
    .string()
    .optional()
    .default("true")
    .transform((val) => val === "true"),
  RATE_LIMIT_ENABLED: z
    .string()
    .optional()
    .default("true")
    .transform((val) => val === "true"),
  JWT_SECRET: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "JWT_SECRET is required in production",
      },
    ),
  JWT_EXPIRES_IN: z.string().default("7d"),
  JWT_ACCESS_SECRET: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "JWT_ACCESS_SECRET is required in production",
      },
    ),
  JWT_REFRESH_SECRET: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "JWT_REFRESH_SECRET is required in production",
      },
    ),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) {
        return process.env.NODE_ENV === "production";
      }
      return val === "true";
    }),
  COOKIE_SAME_SITE: z.enum(["strict", "lax", "none"]).default("lax"),
  RABBITMQ_URL: z.string().optional(),
  RABBITMQ_ENABLED: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  EVENTS_EXCHANGE: z.string().default("iauristi.events"),
  RESEND_API_KEY: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "RESEND_API_KEY is required in production",
      },
    ),
  RESEND_FROM_EMAIL: z.string().default("no-reply@iauristi.online"),
  APP_PUBLIC_URL: z.string().default("https://iauristi.online"),
  EMAIL_VERIFY_TOKEN_EXPIRES_MIN: z.string().default("60").transform(Number),
  EMAIL_VERIFY_RESEND_COOLDOWN_SEC: z.string().default("60").transform(Number),
  EMAIL_VERIFY_MAX_DAILY: z.string().default("5").transform(Number),
  PASSWORD_RESET_TOKEN_EXPIRES_MIN: z.string().default("30").transform(Number),
  PASSWORD_RESET_RESEND_COOLDOWN_SEC: z
    .string()
    .default("60")
    .transform(Number),
  PASSWORD_RESET_MAX_DAILY: z.string().default("5").transform(Number),
  // S3 Storage Configuration
  S3_BUCKET: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "S3_BUCKET is required in production",
      },
    ),
  S3_REGION: z.string().default("auto"),
  S3_ACCESS_KEY_ID: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "S3_ACCESS_KEY_ID is required in production",
      },
    ),
  S3_SECRET_ACCESS_KEY: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "S3_SECRET_ACCESS_KEY is required in production",
      },
    ),
  S3_ENDPOINT: z.string().optional(),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  S3_PUBLIC_BASE_URL: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === "production") {
          return val !== undefined && val.trim() !== "";
        }
        return true;
      },
      {
        message: "S3_PUBLIC_BASE_URL is required in production",
      },
    ),
  UPLOAD_URL_EXPIRES_SEC: z.string().default("120").transform(Number),
  UPLOAD_MAX_BYTES_AVATAR: z.string().default("5000000").transform(Number),
  UPLOAD_MAX_BYTES_ORG_LOGO: z.string().default("5000000").transform(Number),
});

export type Env = z.infer<typeof envSchema>;

export const env = loadEnv(envSchema);
