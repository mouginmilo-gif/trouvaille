import pino from "pino";
export const log = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" || process.env.VITEST ? "silent" : "info"),
  redact: ["apiKey", "authorization", "password", "*.apiKey", "*.password", "headers"],
});
