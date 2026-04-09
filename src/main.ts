import { Logger } from "@/utils/index.js";
import { ShellMCPServer } from "@/server.js";
import { IServerConfig } from "@/types/index.js";

// Main execution
const config = {
  sandboxed: process.env.SANDBOX_MODE === "true",
  timeout: parseInt(process.env.COMMAND_TIMEOUT || "30000", 10),
  allowSudo: process.env.ALLOW_SUDO === "true",
  sudoPassword: process.env.SUDO_PASSWORD,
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

logger.info("Starting Shell MCP with configuration:");
logger.info(`  Sandbox Mode: ${config.sandboxed}`);
logger.info(`  Timeout: ${config.timeout}ms`);
logger.info(`  Allow Sudo: ${!!config.allowSudo}`);
logger.info(`  Sudo Password: ${config.sudoPassword ? "[SET]" : "[NOT SET]"}`);
logger.info(`  Debug: ${process.env.DEBUG === "true"}`);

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
