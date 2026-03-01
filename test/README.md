# Test Suite

This directory contains all tests for the Shell MCP Server.

## Test Files

### integration.test.ts

Main integration test that validates the core server functionality:

- Lists available tools
- Tests the `exec` tool
- Tests the `getSystemInfo` tool
- Validates JSON-RPC communication

**Run with:** `npm test`

### client.test.ts

Alternative client test implementation with the same functionality as integration.test.ts.
Useful for testing different client approaches or debugging.

**Run with:** `npm run test:client`

### debug.test.ts

Simple debug test that shows raw server output.
Useful for debugging server responses and troubleshooting communication issues.

**Run with:** `npm run test:debug`

## Running Tests

All tests are written in TypeScript and executed directly using `tsx` (TypeScript execute).

```bash
# Run all integration tests
npm test

# Run specific test
npm run test:client
npm run test:debug

# Clean build and test
npm run clean && npm test
```

## Test Implementation

All tests use direct JSON-RPC communication via stdio, avoiding potential SDK compatibility issues. This approach:

- Tests the actual protocol implementation
- Is more reliable across SDK versions
- Provides clearer debugging output
- Better reflects real-world client usage

## Adding New Tests

To add a new test:

1. Create a new `.test.ts` file in this directory
2. Import necessary types and utilities
3. Implement your test logic
4. Add a corresponding npm script in `package.json`
5. Update this README

Example:

```typescript
import { spawn } from "child_process";

function runMyTest(): void {
  const server = spawn("node", ["dist/server.js"], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  // Your test logic here
}

runMyTest();
```
