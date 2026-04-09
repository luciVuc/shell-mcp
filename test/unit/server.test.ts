import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ShellMCPServer } from "@/server";
import type { IServerConfig } from "@/types";
import http from "http";

/**
 * Minimal config factory for tests.
 */
function makeConfig(overrides: Partial<IServerConfig> = {}): IServerConfig {
  return {
    sandboxed: false,
    timeout: 5000,
    allowSudo: false,
    ...overrides,
  };
}

describe("ShellMCPServer", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("transportType getter", () => {
    it("should default to stdio when transport is not set", () => {
      const server = new ShellMCPServer(makeConfig());
      expect(server.transportType).toBe("stdio");
    });

    it("should return 'sse' when configured", () => {
      const server = new ShellMCPServer(makeConfig({ transport: "sse" }));
      expect(server.transportType).toBe("sse");
    });

    it("should return 'streamable-http' when configured", () => {
      const server = new ShellMCPServer(makeConfig({ transport: "streamable-http" }));
      expect(server.transportType).toBe("streamable-http");
    });
  });

  describe("SSE transport", () => {
    let server: ShellMCPServer;

    afterEach(async () => {
      if (server) {
        await server.close();
      }
    });

    it("should start an HTTP server on the configured port", async () => {
      server = new ShellMCPServer(makeConfig({ transport: "sse", host: "127.0.0.1", port: 0 }));

      // Port 0 lets the OS pick a free port — but the SDK createMcpExpressApp
      // doesn't expose it easily. Use a known high port instead.
      server = new ShellMCPServer(makeConfig({ transport: "sse", host: "127.0.0.1", port: 19871 }));
      await server.run();

      // Verify the server is listening by making a request
      const response = await fetch("http://127.0.0.1:19871/sse", {
        signal: AbortSignal.timeout(2000),
      }).catch(() => null);

      // SSE endpoint should return 200 with text/event-stream content type
      expect(response).not.toBeNull();
      expect(response!.status).toBe(200);
      expect(response!.headers.get("content-type")).toContain("text/event-stream");
    });

    it("should reject POST /messages without sessionId", async () => {
      server = new ShellMCPServer(makeConfig({ transport: "sse", host: "127.0.0.1", port: 19872 }));
      await server.run();

      const response = await fetch("http://127.0.0.1:19872/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });

      expect(response.status).toBe(400);
      const body = (await response.json()) as { error: string };
      expect(body.error).toContain("sessionId");
    });
  });

  describe("Streamable HTTP transport", () => {
    let server: ShellMCPServer;

    afterEach(async () => {
      if (server) {
        await server.close();
      }
    });

    it("should start an HTTP server on the configured port and endpoint", async () => {
      server = new ShellMCPServer(
        makeConfig({
          transport: "streamable-http",
          host: "127.0.0.1",
          port: 19873,
          endpoint: "/mcp",
        })
      );
      await server.run();

      // POST an initialization request to the endpoint
      const response = await fetch("http://127.0.0.1:19873/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2025-03-26",
            capabilities: {},
            clientInfo: { name: "test-client", version: "1.0.0" },
          },
        }),
      });

      // Should return 200 with SSE or JSON
      expect(response.status).toBe(200);
    });

    it("should use custom endpoint path", async () => {
      server = new ShellMCPServer(
        makeConfig({
          transport: "streamable-http",
          host: "127.0.0.1",
          port: 19874,
          endpoint: "/custom/api",
        })
      );
      await server.run();

      // The custom endpoint should respond
      const response = await fetch("http://127.0.0.1:19874/custom/api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2025-03-26",
            capabilities: {},
            clientInfo: { name: "test-client", version: "1.0.0" },
          },
        }),
      });
      expect(response.status).toBe(200);

      // The default /mcp should NOT respond
      const wrongPath = await fetch("http://127.0.0.1:19874/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      expect(wrongPath.status).toBe(404);
    });
  });

  describe("close()", () => {
    it("should shut down the HTTP server for SSE transport", async () => {
      const server = new ShellMCPServer(
        makeConfig({ transport: "sse", host: "127.0.0.1", port: 19875 })
      );
      await server.run();
      await server.close();

      // Verify the port is released — connection should fail
      const result = await fetch("http://127.0.0.1:19875/sse", {
        signal: AbortSignal.timeout(1000),
      }).catch((e) => e);

      expect(result).toBeInstanceOf(Error);
    });

    it("should shut down the HTTP server for Streamable HTTP transport", async () => {
      const server = new ShellMCPServer(
        makeConfig({ transport: "streamable-http", host: "127.0.0.1", port: 19876 })
      );
      await server.run();
      await server.close();

      const result = await fetch("http://127.0.0.1:19876/mcp", {
        signal: AbortSignal.timeout(1000),
      }).catch((e) => e);

      expect(result).toBeInstanceOf(Error);
    });
  });
});
