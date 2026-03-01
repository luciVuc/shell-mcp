# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

## [Unreleased]

### Planned

- Rate limiting for command execution
- Command whitelisting option
- Enhanced audit logging
- Docker container support
- Additional file operation tools (copy, move)
- Network operation tools (ping, curl)
- Git integration tools

---

For more details on each release, see the corresponding GitHub release notes.
