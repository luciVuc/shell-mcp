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

- **`src/main.ts`** - Application entry point. Handles configuration from environment variables, graceful shutdown, and error handling.

- **`src/server.ts`** - MCP server class. Sets up stdio transport, initializes tool registry, and handles protocol messages (`tools/list`, `tools/call`).

- **`src/types/`** - TypeScript interfaces for configuration and data structures (`IServerConfig`, `IShellExecutorConfig`, `IExecutionResult`, etc.)

- **`src/tools/toolRegistry.ts`** - Central registry that collects all tool definitions, routes `tools/call` requests to appropriate handlers, and integrates audit logging.

- **`src/tools/handlers/`** - Individual tool implementations:
  - `execTool.ts` - Shell command execution via shellExecutor
  - `fileTools.ts` - File operations (read, write, delete, listDir) using native fs
  - `systemInfoTool.ts` - Cross-platform system info (CPU, memory, disk, OS)
  - `processTool.ts` - Process listing with optional filtering

- **`src/executors/shellExecutor.ts`** - Core shell execution logic with:
  - Timeout handling and output size limits (10MB)
  - Blocked command pattern validation (always-blocked and sandbox-mode-blocked)
  - Sudo command handling with password via stdin (`sudo -S`)
  - Rate limiting integration

- **`src/utils/`** - Shared utilities:
  - `logger.ts` - Logging utility controlled by `DEBUG` env var
  - `validation.ts` - Zod schemas for input validation
  - `rateLimiter.ts` - Rate limiting implementation (60 requests/minute default)
  - `auditLogger.ts` - Persistent audit logging to JSON Lines format

**Path aliases:** The project uses `@/` path alias (e.g., `@/utils`) resolved by tsup during build. Imports do not require `.js` extensions.

## Environment Variables

- `SANDBOX_MODE` - When `"true"`, blocks risky commands (rm, curl, wget, etc.)
- `COMMAND_TIMEOUT` - Command timeout in milliseconds (default: 30000)
- `DEBUG` - When `"true"`, enables detailed logging
- `AUDIT_LOG` - When `"true"`, logs all tool calls to `logs/audit.log`
- `ALLOW_SUDO` - When `"true"`, enables sudo command execution (requires explicit opt-in)
- `SUDO_PASSWORD` - Password for sudo commands (used with `sudo -S`)

## Security Features

- **Always blocked**: `rm -rf /`, `mkfs`, `dd if=`, direct device writes
- **Sandbox mode blocks**: Network tools (curl, wget), process control (kill), package managers, dangerous pipes
- **Sudo commands**: Blocked by default, require explicit `ALLOW_SUDO=true` opt-in
- **Rate limiting**: 60 commands per minute by default
- **Input validation**: All tool inputs validated with Zod schemas

## Sudo/Privileged Commands

Sudo support is disabled by default for security. To enable:

1. Set `ALLOW_SUDO=true` to permit sudo commands
2. Optionally set `SUDO_PASSWORD` for password-protected sudo

When `SUDO_PASSWORD` is set, the executor uses `sudo -S` to pipe the password via stdin. If not set, sudo commands will only work with NOPASSWD sudoers configuration.

**Security considerations:**

- Password is never logged (shown as `[SET]` in logs)
- Use environment variables carefully - they may be visible in process lists
- For production, consider NOPASSWD sudoers rules for specific commands

## Testing

All tests are in `test/` directory and use tsx to run TypeScript directly. Tests spawn the server as a subprocess and communicate via MCP protocol.
