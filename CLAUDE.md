# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Shell MCP is a Model Context Protocol (MCP) server that provides shell command execution and system operations capabilities to AI assistants. It uses the `@modelcontextprotocol/sdk` and supports multiple transports: stdio (default), SSE, and Streamable HTTP.

## Common Commands

```bash
# Build the TypeScript project
npm run build

# Run in development mode (with tsx)
npm run dev

# Start production server
npm start

# Run unit tests (vitest)
npm run test:unit

# Run unit tests in watch mode
npm run test:unit:watch

# Run integration tests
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

- **`src/main.ts`** - Application entry point. Parses environment variables (TRANSPORT, PORT, HOST, MCP_ENDPOINT, SANDBOX_MODE, COMMAND_TIMEOUT, ALLOW_SUDO, SUDO_PASSWORD, DEBUG, AUDIT_LOG), validates configuration, handles graceful shutdown and error handling.

- **`src/server.ts`** - MCP server class (`ShellMCPServer`). Supports three transports: stdio, SSE, and Streamable HTTP. Uses `createMcpExpressApp()` for HTTP transports with DNS rebinding protection. Manages HTTP server lifecycle and session routing.

- **`src/types/`** - TypeScript interfaces for configuration and data structures (`IServerConfig`, `IShellExecutorConfig`, `IExecutionResult`, `TransportType`, etc.)

- **`src/tools/toolRegistry.ts`** - Central registry that collects all tool definitions, routes `tools/call` requests to appropriate handlers, and integrates audit logging.

- **`src/tools/handlers/`** - Individual tool implementations:
  - `execTool.ts` - Shell command execution via shellExecutor
  - `fileTools.ts` - File operations (read, write, delete, listDir) with path traversal protection
  - `systemInfoTool.ts` - Cross-platform system info (CPU, memory, disk, OS)
  - `processTool.ts` - Process listing with optional filtering

- **`src/executors/shellExecutor.ts`** - Core shell execution logic with:
  - Timeout handling and output size limits (10MB)
  - Blocked command pattern validation (always-blocked and sandbox-mode-blocked)
  - Sudo command handling with password via stdin (`sudo -S`)
  - Rate limiting integration

- **`src/utils/`** - Shared utilities:
  - `logger.ts` - Logging utility controlled by `DEBUG` env var
  - `validation.ts` - Zod schemas for input validation and path traversal protection
  - `rateLimiter.ts` - Sliding-window rate limiting (60 requests/minute default) with auto-cleanup
  - `auditLogger.ts` - Persistent audit logging to JSON Lines format with sensitive data redaction

**Path aliases:** The project uses `@/` path alias (e.g., `@/utils`) resolved by tsup during build and vitest during testing. Imports do not require `.js` extensions.

## Environment Variables

- `TRANSPORT` - Transport type: `"stdio"` (default), `"sse"`, or `"streamable-http"`
- `PORT` - HTTP port for SSE/Streamable HTTP transports (default: 3000)
- `HOST` - Host/IP to bind for HTTP transports (default: `"127.0.0.1"`)
- `MCP_ENDPOINT` - Endpoint path for Streamable HTTP transport (default: `"/mcp"`)
- `SANDBOX_MODE` - When `"true"`, blocks risky commands (rm, curl, wget, etc.)
- `COMMAND_TIMEOUT` - Command timeout in milliseconds (default: 30000)
- `DEBUG` - When `"true"`, enables detailed logging
- `AUDIT_LOG` - When `"true"`, logs all tool calls to `logs/audit.log`
- `ALLOW_SUDO` - When `"true"`, enables sudo command execution (requires explicit opt-in)
- `SUDO_PASSWORD` - Password for sudo commands (used with `sudo -S`)

## Transports

- **stdio** (default) - Communicates over stdin/stdout. Best for local integrations like Claude Desktop.
- **SSE** (deprecated) - HTTP server with `GET /sse` for SSE stream and `POST /messages?sessionId=X` for messages.
- **Streamable HTTP** (recommended for remote) - HTTP server using the MCP Streamable HTTP spec with `POST/GET/DELETE {endpoint}`.

Both HTTP transports use `createMcpExpressApp()` from the SDK which provides DNS rebinding protection for localhost.

## Security Features

- **Always blocked**: `rm -rf /`, `mkfs`, `dd if=`, direct device writes
- **Sandbox mode blocks**: Network tools (curl, wget), process control (kill), package managers, dangerous pipes
- **Sudo commands**: Blocked by default, require explicit `ALLOW_SUDO=true` opt-in
- **Rate limiting**: 60 commands per minute by default
- **Input validation**: All tool inputs validated with Zod schemas, null-byte rejection
- **Path traversal protection**: File tools block access to `/etc/shadow`, `/etc/passwd`, `/proc/`, `/sys/`, `/dev/`
- **Audit logging**: Optional persistent logging of all tool calls to JSON Lines format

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

- **Unit tests** are in `test/unit/` and use vitest. Run with `npm run test:unit`.
- **Integration tests** are in `test/` and use tsx to run TypeScript directly. They spawn the server as a subprocess and communicate via MCP protocol. Run with `npm test`.
- The `vitest.config.ts` configures the `@/` path alias for test imports.
