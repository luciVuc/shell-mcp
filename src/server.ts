#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "./executors/shellExecutor.js";
import { ToolRegistry } from "./tools/toolRegistry.js";
import { Logger } from "./utils/logger.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read version from package.json
const packageJson = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf-8")) as {
  version: string;
};
const VERSION = packageJson.version;

const logger = new Logger("ShellMCP");

class ShellMCPServer {
  private server: Server;
  private shellExecutor: ShellExecutor;
  private toolRegistry: ToolRegistry;
  private config: { sandboxed: boolean; timeout: number };

  constructor(config: { sandboxed: boolean; timeout: number }) {
    this.config = config;
    this.server = new Server(
      {
        name: "shell-mcp",
        version: VERSION,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.shellExecutor = new ShellExecutor({
      sandboxed: config.sandboxed,
      timeout: config.timeout,
    });

    this.toolRegistry = new ToolRegistry(this.shellExecutor);

    this.setupHandlers();
  }

  private setupHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      logger.info("Listing available tools");
      return {
        tools: this.toolRegistry.getAllTools(),
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      logger.info(`Calling tool: ${request.params.name}`);
      try {
        return await this.toolRegistry.callTool(
          request.params.name,
          request.params.arguments ?? {}
        );
      } catch (error) {
        logger.error(`Error calling tool ${request.params.name}:`, error);
        throw error;
      }
    });
  }

  async run(): Promise<void> {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      logger.info("Shell MCP running on stdio");
      logger.info(`Mode: ${this.shellExecutor.getExecutionMode()}`);
      logger.info(`Timeout: ${this.config.timeout}ms`);
    } catch (error) {
      logger.error("Failed to start server:", error);
      throw error;
    }
  }
}

// Main execution
const config = {
  sandboxed: process.env.SANDBOX_MODE === "true",
  timeout: parseInt(process.env.COMMAND_TIMEOUT || "30000", 10),
};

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
