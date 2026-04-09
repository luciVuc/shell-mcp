# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Shell MCP is a Model Context Protocol (MCP) server that provides shell command execution and system operations capabilities to AI assistants. It uses the `@modelcontextprotocol/sdk` and communicates via stdio transport.

## Common Commands

```bash
# Build the TypeScript project
npm run build

# Run in development mode (with tsx)
npm run dev

# Start production server
npm start

# Run all integration tests
npm test

# Run specific test files
npm run test:client    # Client test implementation
npm run test:debug     # Debug/diagnostic test with raw output

# Lint code
npm run lint
npm run lint:fix       # Auto-fix issues

# Interactive testing with MCP Inspector UI
npm run inspector

# Watch mode for development
npm run watch

# Format code
npm run format
```

## Architecture

The server follows a modular architecture with tool handlers registered in a central registry:

- **`src/server.ts`** - Main MCP server entry point. Sets up stdio transport, initializes tool registry, and handles protocol messages (`tools/list`, `tools/call`).

- **`src/tools/toolRegistry.ts`** - Central registry that collects all tool definitions, routes `tools/call` requests to appropriate handlers, and integrates audit logging.

- **`src/tools/handlers/`** - Individual tool implementations:
  - `execTool.ts` - Shell command execution via shellExecutor
  - `fileTools.ts` - File operations (read, write, delete, listDir) using native fs
  - `systemInfoTool.ts` - Cross-platform system info (CPU, memory, disk, OS)
  - `processTool.ts` - Process listing with optional filtering

- **`src/executors/shellExecutor.ts`** - Core shell execution logic with:
  - Timeout handling and output size limits (10MB)
  - Blocked command pattern validation (always-blocked and sandbox-mode-blocked)
  - Rate limiting integration

- **`src/utils/`** - Shared utilities:
  - `logger.ts` - Logging utility controlled by `DEBUG` env var
  - `validation.ts` - Zod schemas for input validation
  - `rateLimiter.ts` - Rate limiting implementation (60 requests/minute default)
  - `auditLogger.ts` - Persistent audit logging to JSON Lines format

## Environment Variables

- `SANDBOX_MODE` - When `"true"`, blocks risky commands (rm, curl, wget, sudo, etc.)
- `COMMAND_TIMEOUT` - Command timeout in milliseconds (default: 30000)
- `DEBUG` - When `"true"`, enables detailed logging
- `AUDIT_LOG` - When `"true"`, logs all tool calls to `logs/audit.log`

## Security Features

- **Always blocked**: `rm -rf /`, `mkfs`, `dd if=`, direct device writes
- **Sandbox mode blocks**: Network tools (curl, wget), process control (kill, sudo), package managers, dangerous pipes
- **Rate limiting**: 60 commands per minute by default
- **Input validation**: All tool inputs validated with Zod schemas

## Testing

All tests are in `test/` directory and use tsx to run TypeScript directly. Tests spawn the server as a subprocess and communicate via MCP protocol.
