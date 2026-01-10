// Logger
export { logger, type LoggerOptions } from "./logger";

// Middleware
export {
  corsMiddleware,
  requestIdMiddleware,
  httpLoggerMiddleware,
  errorHandlerMiddleware,
  notFoundMiddleware,
  type RequestWithId,
  type HttpLoggerOptions,
} from "./middleware";

// Errors
export {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
} from "./errors";

// Environment
export { loadEnv } from "./env";

// Event Bus (legacy - deprecated, use events package instead)
export { eventBus, NoopEventBus, type EventBus } from "./eventBus";

// Events (new EventBus implementation)
export {
  createEventBus,
  NoopEventBus as EventsNoopEventBus,
  RabbitMQEventBus,
  type DomainEvent,
  type EventBus as EventsEventBus,
  type CreateEventBusOptions,
} from "./events";

// HTTP Client
export {
  httpClient,
  createHttpClient,
  HttpClient,
  type HttpClientOptions,
  type HttpClientResponse,
} from "./httpClient";

