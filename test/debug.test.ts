#!/usr/bin/env node
/**
 * Debug test for Shell MCP
 * Simple test to see raw server responses
 */

import { spawn, type ChildProcess } from "child_process";

interface JsonRpcRequest {
  jsonrpc: string;
  id: number;
  method: string;
  params: Record<string, unknown>;
}

function runDebugTest(): void {
  console.log("🔍 Debug Test - Raw Server Output\n");

  const server: ChildProcess = spawn("node", ["dist/server.js"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  // Send a simple list tools request
  const request: JsonRpcRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: {},
  };

  server.stdin!.write(JSON.stringify(request) + "\n");

  server.stdout?.on("data", (data: Buffer) => {
    console.log("Server response:", data.toString());
  });

  server.stderr?.on("data", (data: Buffer) => {
    console.error("Server stderr:", data.toString());
  });

  server.on("error", (error: Error) => {
    console.error("Server error:", error);
    process.exit(1);
  });

  setTimeout(() => {
    server.kill();
    console.log("\n✓ Debug test completed");
    process.exit(0);
  }, 2000);
}

runDebugTest();
