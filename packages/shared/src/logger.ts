import pino from "pino";

export interface LoggerOptions {
  service?: string;
  requestId?: string;
  [key: string]: unknown;
}

// Determine if we should use pretty printing (default to true if NODE_ENV is not set)
const isDevelopment =
  process.env.NODE_ENV === "development" ||
  process.env.NODE_ENV === undefined ||
  process.env.NODE_ENV === "";

let pinoPretty: any;
if (isDevelopment) {
  try {
    pinoPretty = require("pino-pretty");
  } catch {
    // pino-pretty not available, will use JSON
  }
}

const baseLogger = pino({
  level: process.env.LOG_LEVEL || "info",
  ...(isDevelopment && pinoPretty
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss",
            ignore: "pid,hostname",
            singleLine: false,
            hideObject: false,
          },
        },
      }
    : {}),
});

export const logger = {
  child: (options: LoggerOptions) => {
    return baseLogger.child(options);
  },
  info: baseLogger.info.bind(baseLogger),
  error: baseLogger.error.bind(baseLogger),
  warn: baseLogger.warn.bind(baseLogger),
  debug: baseLogger.debug.bind(baseLogger),
  trace: baseLogger.trace.bind(baseLogger),
};

export default logger;

