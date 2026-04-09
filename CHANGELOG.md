# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-03-31

### Added

- **Multi-transport support**: stdio (default), SSE (deprecated), and Streamable HTTP transports
- **Environment variables** for transport configuration: `TRANSPORT`, `PORT`, `HOST`, `MCP_ENDPOINT`
- **Rate limiting**: Sliding-window rate limiter (60 requests/minute) with auto-cleanup
- **Audit logging**: Persistent JSON Lines audit log (`AUDIT_LOG=true`) with sensitive data redaction
- **Path traversal protection**: File tools validate paths and block access to `/etc/shadow`, `/etc/passwd`, `/proc/`, `/sys/`, `/dev/`
- **Input validation**: All tool inputs validated with Zod schemas, null-byte rejection
- **Sudo command support**: Opt-in `ALLOW_SUDO=true` with `SUDO_PASSWORD` handling via `sudo -S`
- **Rich tool descriptions**: Comprehensive AI-agent-facing descriptions for all 7 tools covering purpose, behavior, constraints, output format, and examples
- **Unit test suite**: 119+ tests across 11 test files using vitest
- **JSDoc documentation**: All interfaces, classes, methods, and functions documented
- **Express integration**: HTTP server with `createMcpExpressApp()` and DNS rebinding protection for HTTP transports
- **Graceful shutdown**: `close()` method on server for clean HTTP server teardown

### Changed

- **`server.ts`** rewritten to support multiple transports via `ShellMCPServer` class with `run()`, `close()`, and transport-specific methods
- **`main.ts`** enhanced with `parseTransport()` function and full transport/port/host validation
- **`IServerConfig`** extended with `transport`, `port`, `host`, `endpoint` fields
- **TypeScript config** hardened with `noImplicitReturns`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `exactOptionalPropertyTypes`
- Fields across classes made `readonly` for immutability

### Security

- Path traversal protection for all file operations
- Null-byte rejection in file paths and form inputs
- Rate limiting to prevent command execution abuse
- Audit logging with sensitive data redaction
- Sudo commands blocked by default (opt-in only)

### Technical Details

- Built on Model Context Protocol (MCP) SDK v1.27.1
- Express v5 for HTTP-based transports
- Zod v3 for input validation
- vitest v4 for unit testing
- TypeScript v5.9 with strict mode and path aliases (`@/`)
- tsup for ESM bundling with sourcemaps and DTS generation

## [1.0.0] - 2026-02-27

### Added

- Initial production release of Shell MCP
- Core functionality:
  - Shell command execution with timeout protection
  - File operations (read, write, delete, list)
  - Cross-platform system information retrieval
  - Process listing and filtering
- Security features:
  - Command validation and blocking of dangerous patterns
  - Configurable sandboxed mode
  - Timeout protection (configurable)
  - Output size limits (10MB)
- Documentation:
  - Comprehensive README with usage examples
  - Claude Desktop setup guide (CLAUDE_SETUP.md)
  - Security best practices (SECURITY.md)
  - Contributing guidelines (CONTRIBUTING.md)
- Development tools:
  - TypeScript configuration with strict mode
  - Build and watch scripts
  - Simple test suite
  - Environment configuration support via environment variables

### Security

- Implemented command validation to block dangerous patterns:
  - `rm -rf /` - Root filesystem deletion
  - `mkfs` - Filesystem formatting
  - `dd if=` - Direct disk operations
  - `> /dev/` - Device file manipulation
- Added configurable timeout protection
- Implemented output buffering limits
- Added sandbox mode option

### Technical Details

- Built on Model Context Protocol (MCP) SDK v1.27.1
- Uses stdio transport for communication
- Compatible with Claude Desktop and other MCP clients
- Cross-platform support (macOS, Linux, Windows)
- TypeScript with ES modules
- Proper error handling and logging

---

For more details on each release, see the corresponding GitHub release notes.
