#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { randomUUID } from "crypto";
import { createServer, type Server as HttpServer } from "http";
import { ShellExecutor } from "@/executors";
import { ToolRegistry } from "@/tools";
import { Logger } from "@/utils";
import { IServerConfig, IShellExecutorConfig, TransportType } from "@/types";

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
 * tools over configurable transports: stdio, SSE, or Streamable HTTP.
 */
export class ShellMCPServer {
  private readonly server: Server;
  private readonly shellExecutor: ShellExecutor;
  private readonly toolRegistry: ToolRegistry;
  private readonly config: IServerConfig;
  /** HTTP server instance for SSE and Streamable HTTP transports. */
  private httpServer?: HttpServer | undefined;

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

  /**
   * Start the server using the configured transport.
   *
   * - `"stdio"` — Communicates over stdin/stdout (default).
   * - `"sse"` — Starts an HTTP server with SSE streaming + POST message endpoint.
   * - `"streamable-http"` — Starts an HTTP server using the MCP Streamable HTTP spec.
   */
  async run(): Promise<void> {
    const transport = this.config.transport ?? "stdio";

    switch (transport) {
      case "stdio":
        await this.runStdio();
        break;
      case "sse":
        await this.runSSE();
        break;
      case "streamable-http":
        await this.runStreamableHttp();
        break;
      default:
        throw new Error(`Unknown transport: ${transport as string}`);
    }
  }

  /** Start the server with stdio transport. */
  private async runStdio(): Promise<void> {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      logger.info("Shell MCP running on stdio");
      this.logCommonInfo();
    } catch (error) {
      logger.error("Failed to start stdio transport:", error);
      throw error;
    }
  }

  /**
   * Start the server with SSE transport.
   *
   * - `GET  /sse`        — Establishes the SSE stream.
   * - `POST /messages`   — Receives JSON-RPC messages from the client.
   *
   * @deprecated The SSE transport is deprecated by the MCP SDK.
   *   Prefer `"streamable-http"` for new integrations.
   */
  private async runSSE(): Promise<void> {
    const host = this.config.host ?? "127.0.0.1";
    const port = this.config.port ?? 3000;

    const app = createMcpExpressApp({ host });

    // Map of session ID → SSEServerTransport for multi-client support.
    const sessions = new Map<string, SSEServerTransport>();

    // SSE endpoint — client connects here to receive events.
    app.get("/sse", async (req, res) => {
      logger.info("New SSE connection");
      const transport = new SSEServerTransport("/messages", res);
      sessions.set(transport.sessionId, transport);

      transport.onclose = () => {
        logger.info(`SSE session closed: ${transport.sessionId}`);
        sessions.delete(transport.sessionId);
      };

      await this.server.connect(transport);
    });

    // Message endpoint — client POSTs JSON-RPC messages here.
    app.post("/messages", async (req, res) => {
      const sessionId = req.query["sessionId"] as string | undefined;
      if (!sessionId || !sessions.has(sessionId)) {
        res.status(400).json({ error: "Invalid or missing sessionId" });
        return;
      }
      const transport = sessions.get(sessionId)!;
      await transport.handlePostMessage(req, res);
    });

    await this.listenHttp(app, host, port, "SSE");
  }

  /**
   * Start the server with Streamable HTTP transport (recommended).
   *
   * - `POST {endpoint}`   — Handles JSON-RPC requests (with optional SSE streaming).
   * - `GET  {endpoint}`   — Establishes a standalone SSE stream for server-initiated messages.
   * - `DELETE {endpoint}` — Closes the session.
   */
  private async runStreamableHttp(): Promise<void> {
    const host = this.config.host ?? "127.0.0.1";
    const port = this.config.port ?? 3000;
    const endpoint = this.config.endpoint ?? "/mcp";

    const app = createMcpExpressApp({ host });

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: false,
    });

    transport.onclose = () => {
      logger.info("Streamable HTTP transport closed");
    };

    await this.server.connect(transport as Parameters<typeof this.server.connect>[0]);

    // Route all methods (GET, POST, DELETE) to the transport handler.
    // Pass req.body as parsedBody since express.json() middleware has already consumed the stream.
    app.all(endpoint, async (req, res) => {
      await transport.handleRequest(req, res, req.body);
    });

    await this.listenHttp(app, host, port, "Streamable HTTP");
    logger.info(`  Endpoint: ${endpoint}`);
  }

  /**
   * Start an HTTP server for the given Express app and resolve once it is listening.
   *
   * @param app       - The configured Express application.
   * @param host      - The host/IP to bind to.
   * @param port      - The TCP port to listen on.
   * @param transport - Transport label for log messages.
   */
  private listenHttp(
    app: ReturnType<typeof createMcpExpressApp>,
    host: string,
    port: number,
    transport: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      this.httpServer = createServer(app);
      this.httpServer.on("error", (err) => {
        logger.error(`HTTP server error:`, err);
        reject(err);
      });
      this.httpServer.listen(port, host, () => {
        logger.info(`Shell MCP running on ${transport} transport`);
        logger.info(`  URL: http://${host}:${port}`);
        this.logCommonInfo();
        resolve();
      });
    });
  }

  /** Log mode and timeout info common to all transports. */
  private logCommonInfo(): void {
    logger.info(`  Mode: ${this.shellExecutor.getExecutionMode()}`);
    logger.info(`  Timeout: ${this.config.timeout}ms`);
  }

  /**
   * Gracefully shut down the server and HTTP listener (if any).
   */
  async close(): Promise<void> {
    await this.server.close();
    if (this.httpServer) {
      await new Promise<void>((resolve, reject) => {
        this.httpServer!.close((err) => (err ? reject(err) : resolve()));
      });
      this.httpServer = undefined;
    }
  }

  /** Return the active transport type. */
  get transportType(): TransportType {
    return this.config.transport ?? "stdio";
  }
}

export default ShellMCPServer;
