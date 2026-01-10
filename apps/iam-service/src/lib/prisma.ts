import { config } from "dotenv";
import { resolve } from "path";
import { PrismaClient } from "../../generated/prisma/client";
import { Pool, PoolConfig } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

// Load .env files before accessing process.env
const serviceDir = process.cwd();
const rootDir = resolve(serviceDir, "../..");
config({ path: resolve(serviceDir, ".env") });
config({ path: resolve(rootDir, ".env") });

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
};

// Parse DATABASE_URL and create pool config
const getPoolConfig = (): PoolConfig => {
  const url = process.env.DATABASE_URL;
  const isProduction = process.env.NODE_ENV === "production";

  // In production, DATABASE_URL is required (fail fast)
  if (!url || typeof url !== "string" || url.trim() === "") {
    if (isProduction) {
      throw new Error(
        "DATABASE_URL is required in production but not set. Please set it in your environment."
      );
    }
    // Only allow fallback in development/tooling
    const fallback = "postgresql://postgres:postgres@localhost:5433/iam_db";
    console.warn(
      `⚠️  DATABASE_URL not set, using fallback: ${fallback.replace(
        /:[^:@]+@/,
        ":****@"
      )}`
    );
    return {
      connectionString: fallback,
      max: 10,
    };
  }

  const trimmed = url.trim();

  // Validate URL format
  if (
    !trimmed.startsWith("postgresql://") &&
    !trimmed.startsWith("postgres://")
  ) {
    throw new Error(
      `Invalid DATABASE_URL format. Expected postgresql:// or postgres://, got: ${trimmed.substring(
        0,
        20
      )}...`
    );
  }

  // Parse URL to ensure password is properly extracted
  try {
    const dbUrl = new URL(trimmed);
    // Verify password exists and is a string
    if (!dbUrl.password || typeof dbUrl.password !== "string") {
      throw new Error("DATABASE_URL password is missing or invalid");
    }
  } catch (error) {
    throw new Error(
      `Invalid DATABASE_URL format: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }

  return {
    connectionString: trimmed,
    max: 10,
  };
};

// Create connection pool
export const pool = globalForPrisma.pool ?? new Pool(getPoolConfig());

// Export as pgPool for clarity (alias)
export const pgPool = pool;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.pool = pool;
}

// Create adapter
const adapter = new PrismaPg(pool);

// Create PrismaClient with adapter
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
if (process.env.NODE_ENV !== "test") {
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
    await pool.end();
  });
}
