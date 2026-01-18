import { AppError } from "./AppError";

export { AppError };

export function badRequest(message: string, code?: string): AppError {
  return new AppError(message, 400, code || "BAD_REQUEST");
}

export function unauthorized(message: string = "Unauthorized", code?: string): AppError {
  return new AppError(message, 401, code || "UNAUTHORIZED");
}

export function forbidden(message: string = "Forbidden", code?: string): AppError {
  return new AppError(message, 403, code || "FORBIDDEN");
}

export function notFound(message: string = "Not Found", code?: string): AppError {
  return new AppError(message, 404, code || "NOT_FOUND");
}

export function rateLimited(message: string = "Too many requests", code?: string): AppError {
  return new AppError(message, 429, code || "RATE_LIMITED");
}

