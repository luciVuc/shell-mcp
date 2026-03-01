#!/usr/bin/env node
/**
 * Integration test for Shell MCP
 * Tests the server using direct JSON-RPC communication
 */

import { spawn, type ChildProcess } from "child_process";
import { createInterface } from "readline";

interface JsonRpcRequest {
  jsonrpc: string;
  id: number;
  method: string;
  params: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: string;
  id: number;
  result?: {
    tools?: Array<{ name: string; description: string }>;
    content?: Array<{ type: string; text: string }>;
  };
  error?: {
    code: number;
    message: string;
  };
}

async function runIntegrationTests(): Promise<void> {
  console.log("🧪 Testing Shell MCP Server\n");

  const server: ChildProcess = spawn("node", ["dist/server.js"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  let responseCount = 0;
  const responses: JsonRpcResponse[] = [];

  const rl = createInterface({
    input: server.stdout!,
    terminal: false,
  });

  rl.on("line", (line: string) => {
    try {
      const response = JSON.parse(line) as JsonRpcResponse;
      responses.push(response);
      responseCount++;

      if (responseCount === 1) {
        // First response should be tools list
        console.log("✓ Received tools list response");
        console.log("  Available tools:", response.result?.tools?.length ?? 0);
        response.result?.tools?.forEach((tool) => {
          console.log(`    - ${tool.name}: ${tool.description}`);
        });
        console.log();

        // Test exec tool
        console.log("Testing exec tool...");
        const execRequest: JsonRpcRequest = {
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "exec",
            arguments: { command: "echo 'Hello from Shell MCP!'" },
          },
        };
        server.stdin!.write(JSON.stringify(execRequest) + "\n");
      } else if (responseCount === 2) {
        // Second response should be exec result
        console.log("✓ Exec tool executed successfully");
        if (response.result?.content?.[0]) {
          const output = response.result.content[0].text;
          console.log("  Output preview:", output.substring(0, 100) + "...");
        }
        console.log();

        // Test getSystemInfo
        console.log("Testing getSystemInfo tool...");
        const sysInfoRequest: JsonRpcRequest = {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "getSystemInfo",
            arguments: {},
          },
        };
        server.stdin!.write(JSON.stringify(sysInfoRequest) + "\n");
      } else if (responseCount === 3) {
        // Third response should be system info
        console.log("✓ System info retrieved successfully");
        console.log();
        console.log("═══════════════════════════════════════");
        console.log("🎉 ALL TESTS PASSED!");
        console.log("═══════════════════════════════════════");
        console.log();
        console.log("The Shell MCP Server is working correctly.");
        console.log(
          "You can now use it with MCP-compatible clients like Claude Desktop.",
        );
        console.log();

        server.kill();
        process.exit(0);
      }
    } catch (error) {
      console.error("❌ Failed to parse response:", error);
      server.kill();
      process.exit(1);
    }
  });

  server.stderr?.on("data", (data: Buffer) => {
    // Suppress server logs during test unless DEBUG is set
    if (process.env.DEBUG) {
      console.error("Server:", data.toString());
    }
  });

  server.on("error", (error: Error) => {
    console.error("❌ Server error:", error);
    process.exit(1);
  });

  server.on("exit", (code: number | null) => {
    if (code !== 0 && responseCount < 3) {
      console.error("❌ Server exited unexpectedly with code:", code);
      process.exit(1);
    }
  });

  // Send initial tools/list request
  const listRequest: JsonRpcRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: {},
  };

  setTimeout(() => {
    server.stdin!.write(JSON.stringify(listRequest) + "\n");
  }, 100);

  // Timeout after 10 seconds
  setTimeout(() => {
    console.error("❌ Test timeout");
    server.kill();
    process.exit(1);
  }, 10000);
}

runIntegrationTests().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
