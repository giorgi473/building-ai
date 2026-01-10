import { z } from "zod";
import { loadEnv } from "@iauristi/shared";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SERVICE_NAME: z.string().default("iam"),
  PORT: z.string().default("3001").transform(Number),
  // DATABASE_URL is required in production, optional in development (with fallback in prisma.ts)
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
      }
    ),
  LOG_LEVEL: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),
  QDRANT_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export const env = loadEnv(envSchema);

