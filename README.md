# Iauristi Monorepo

A pnpm monorepo for microservices architecture.

## Structure

```
iauristi/
├── packages/          # Shared packages
│   ├── tsconfig/      # Shared TypeScript configuration
│   ├── eslint-config/ # Shared ESLint configuration
│   └── shared/        # Shared utilities (logger, middleware, errors, env)
├── apps/              # Applications
│   └── iam-service/   # IAM service
└── infra/             # Infrastructure
    └── docker/        # Docker compose files
```

## Prerequisites

- Node.js >= 22.0.0
- pnpm >= 8.0.0
- Docker and Docker Compose

## Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration.

3. **Start databases:**
   ```bash
   pnpm docker:db:up
   # or
   docker compose -f infra/docker/docker-compose.db.yml up -d
   ```
   
   **Other Docker commands:**
   ```bash
   pnpm docker:db:down    # Stop database services
   pnpm docker:db:logs    # View database logs
   pnpm docker:app:up     # Start application services (when available)
   pnpm docker:app:down   # Stop application services
   pnpm docker:app:logs   # View application logs
   ```

4. **Start development:**
   ```bash
   pnpm dev
   ```

## Available Scripts

- `pnpm dev` - Start all apps in development mode
- `pnpm build` - Build all packages and apps
- `pnpm lint` - Lint all packages and apps

## Services

### IAM Service

- **Port:** 3001 (configurable via `IAM_SERVICE_PORT`)
- **Health endpoint:** `GET /health`
- **Response:** `{ status: "ok", service: "iam" }`

## Shared Packages

### @iauristi/shared

Exports:
- `logger` - Pino-based logger with requestId support
- `corsMiddleware` - Pre-configured CORS middleware
- `requestIdMiddleware` - Request ID middleware
- `errorHandlerMiddleware` - Error handler middleware
- `notFoundMiddleware` - 404 handler middleware
- `AppError` - Base error class
- `badRequest`, `unauthorized`, `forbidden`, `notFound` - Error helpers
- `loadEnv` - Zod-based environment variable loader

## Docker Services

- **Postgres:** Port 5432
- **Qdrant:** Ports 6333 (HTTP), 6334 (gRPC)
- **Redis:** Port 6379

