#!/usr/bin/env node

import { Logger } from "@/utils";
import { ShellMCPServer } from "@/server";
import { IServerConfig, TransportType } from "@/types";

/** Supported transport values for the TRANSPORT env var. */
const VALID_TRANSPORTS: readonly TransportType[] = ["stdio", "sse", "streamable-http"];

/**
 * Parse and validate the TRANSPORT environment variable.
 * Defaults to `"stdio"` when unset.
 */
function parseTransport(): TransportType {
  const raw = process.env.TRANSPORT?.toLowerCase().trim();
  if (!raw) return "stdio";
  if (VALID_TRANSPORTS.includes(raw as TransportType)) return raw as TransportType;
  throw new Error(
    `Invalid TRANSPORT value "${raw}". Must be one of: ${VALID_TRANSPORTS.join(", ")}`
  );
}

// Main execution
const transport = parseTransport();

const config = {
  sandboxed: process.env.SANDBOX_MODE === "true",
  timeout: parseInt(process.env.COMMAND_TIMEOUT || "30000", 10),
  allowSudo: process.env.ALLOW_SUDO === "true",
  sudoPassword: process.env.SUDO_PASSWORD,
  transport,
  port: parseInt(process.env.PORT || "3000", 10),
  host: process.env.HOST || "127.0.0.1",
  endpoint: process.env.MCP_ENDPOINT || "/mcp",
} as IServerConfig;

const logger = new Logger("ShellMCP");

// Validate configuration
if (isNaN(config.timeout) || config.timeout <= 0) {
  logger.error("Invalid COMMAND_TIMEOUT value. Must be a positive number.");
  process.exit(1);
}

if (config.timeout > 300000) {
  logger.warn("COMMAND_TIMEOUT is very high (>5 minutes). This could cause issues.");
}

if (config.port && (isNaN(config.port) || config.port < 1 || config.port > 65535)) {
  logger.error("Invalid PORT value. Must be between 1 and 65535.");
  process.exit(1);
}

logger.info("Starting Shell MCP with configuration:");
logger.info(`  Transport: ${config.transport}`);
logger.info(`  Sandbox Mode: ${config.sandboxed}`);
logger.info(`  Timeout: ${config.timeout}ms`);
logger.info(`  Allow Sudo: ${!!config.allowSudo}`);
logger.info(`  Sudo Password: ${config.sudoPassword ? "[SET]" : "[NOT SET]"}`);
logger.info(`  Debug: ${process.env.DEBUG === "true"}`);
if (config.transport !== "stdio") {
  logger.info(`  Host: ${config.host}`);
  logger.info(`  Port: ${config.port}`);
  if (config.transport === "streamable-http") {
    logger.info(`  Endpoint: ${config.endpoint}`);
  }
}

const server = new ShellMCPServer(config);

// Graceful shutdown handling
process.on("SIGINT", () => {
  logger.info("Received SIGINT, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  logger.info("Received SIGTERM, shutting down gracefully...");
  process.exit(0);
});

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled rejection:", { promise, reason });
  process.exit(1);
});

server.run().catch((err) => {
  logger.error("Fatal error:", err);
  process.exit(1);
});
