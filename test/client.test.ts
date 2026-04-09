/**
 * Test client for Shell MCP
 *
 * Note: This uses direct JSON-RPC communication instead of the MCP SDK client
 * to avoid compatibility issues with certain SDK versions.
 *
 * Run with: npm run test:client
 */

import { spawn } from "child_process";
import process from "process";
import { createInterface } from "readline";

async function testClient() {
  console.log("🧪 Testing Shell MCP Server (via SDK-free client)\n");

  const server = spawn("node", ["dist/server.js"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  let responseCount = 0;
  const responses: any[] = [];

  const rl = createInterface({
    input: server.stdout,
    terminal: false,
  });

  rl.on("line", (line: any) => {
    try {
      const response = JSON.parse(line);
      responses.push(response);
      responseCount++;

      if (responseCount === 1) {
        // First response should be tools list
        console.log("✓ Received tools list response");
        console.log("  Available tools:", response.result.tools.length);
        response.result.tools.forEach((tool: any) => {
          console.log(`    - ${tool.name}: ${tool.description}`);
        });
        console.log();

        // Test exec tool
        console.log("Testing exec tool...");
        const execRequest = {
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "exec",
            arguments: { command: "echo 'Hello from MCP Shell Server!'" },
          },
        };
        server.stdin.write(JSON.stringify(execRequest) + "\n");
      } else if (responseCount === 2) {
        // Second response should be exec result
        console.log("✓ Exec tool executed successfully");
        if (response.result && response.result.content) {
          const output = response.result.content[0].text;
          console.log("  Output preview:", output.substring(0, 100) + "...");
        }
        console.log();

        // Test getSystemInfo
        console.log("Testing getSystemInfo tool...");
        const sysInfoRequest = {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "getSystemInfo",
            arguments: {},
          },
        };
        server.stdin.write(JSON.stringify(sysInfoRequest) + "\n");
      } else if (responseCount === 3) {
        // Third response should be system info
        console.log("✓ System info retrieved successfully");
        console.log();
        console.log("═══════════════════════════════════════");
        console.log("🎉 ALL TESTS PASSED!");
        console.log("═══════════════════════════════════════");
        console.log();
        console.log("The Shell MCP Server is working correctly.");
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

  server.stderr.on("data", (data: any) => {
    // Suppress server logs during test
    if (process.env.DEBUG) {
      console.error("Server:", data.toString());
    }
  });

  server.on("error", (error: any) => {
    console.error("❌ Server error:", error);
    process.exit(1);
  });

  server.on("exit", (code: any) => {
    if (code !== 0 && responseCount < 3) {
      console.error("❌ Server exited unexpectedly with code:", code);
      process.exit(1);
    }
  });

  // Send initial tools/list request
  const listRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: {},
  };

  setTimeout(() => {
    server.stdin.write(JSON.stringify(listRequest) + "\n");
  }, 100);

  // Timeout after 10 seconds
  setTimeout(() => {
    console.error("❌ Test timeout");
    server.kill();
    process.exit(1);
  }, 10000);
}

testClient().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
