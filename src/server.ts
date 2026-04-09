#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { ShellExecutor } from "@/executors";
import { ToolRegistry } from "@/tools";
import { Logger } from "@/utils";
import { IServerConfig, IShellExecutorConfig } from "@/types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read version from package.json
const packageJson = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf-8")) as {
  version: string;
};
const VERSION = packageJson.version;

const logger = new Logger("ShellMCP");

/**
 * MCP server that exposes shell-command execution and system-operations
 * tools over the stdio JSON-RPC transport.
 */
export class ShellMCPServer {
  private readonly server: Server;
  private readonly shellExecutor: ShellExecutor;
  private readonly toolRegistry: ToolRegistry;
  private readonly config: IServerConfig;

  /** @param config - Server and executor configuration. */
  constructor(config: IServerConfig) {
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
      ...config,
      allowSudo: !!config?.allowSudo,
    } as IShellExecutorConfig);

    this.toolRegistry = new ToolRegistry(this.shellExecutor);

    this.setupHandlers();
  }

  /** Wire up the MCP `tools/list` and `tools/call` request handlers. */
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

  /** Connect to the stdio transport and start accepting requests. */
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

export default ShellMCPServer;
