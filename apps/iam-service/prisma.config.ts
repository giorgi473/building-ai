import { config } from "dotenv";
import { resolve } from "path";
import { defineConfig } from "prisma/config";

// Load .env files - try service directory first, then root
// This ensures DATABASE_URL is available for prisma validate/generate/migrate
const serviceDir = process.cwd();
const rootDir = resolve(serviceDir, "../..");

config({ path: resolve(serviceDir, ".env") });
config({ path: resolve(rootDir, ".env") });

// Use process.env directly with fallback for validation
// Prisma will use the actual DATABASE_URL when connecting
// Fallback allows prisma validate to work without DB connection
const databaseUrl = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5433/iam_db";

export default defineConfig({
  schema: "./prisma/schema.prisma",
  migrations: {
    path: "./prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});

