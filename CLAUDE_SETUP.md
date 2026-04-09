# MCP Client Configuration Guide

## Using with Claude Desktop

To use this Shell MCP Server with Claude Desktop, add it to your Claude configuration file.

### macOS/Linux Configuration

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "shell": {
      "command": "node",
      "args": ["/absolute/path/to/shell-mcp/dist/main.js"],
      "env": {
        "SANDBOX_MODE": "false",
        "COMMAND_TIMEOUT": "30000"
      }
    }
  }
}
```

### Windows Configuration

Edit `%APPDATA%\Claude\claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "shell": {
      "command": "node",
      "args": ["C:\\path\\to\\shell-mcp\\dist\\main.js"],
      "env": {
        "SANDBOX_MODE": "false",
        "COMMAND_TIMEOUT": "30000"
      }
    }
  }
}
```

### Using with npm

You can also set it up to run via npm:

```json
{
  "mcpServers": {
    "shell": {
      "command": "npm",
      "args": ["start"],
      "cwd": "/absolute/path/to/shell-mcp",
      "env": {
        "SANDBOX_MODE": "false",
        "COMMAND_TIMEOUT": "30000",
        "DEBUG": "false"
      }
    }
  }
}
```

### Using with npx (no local installation)

```json
{
  "mcpServers": {
    "shell": {
      "command": "npx",
      "args": ["@lucid-spark/shell-mcp"],
      "env": {
        "SANDBOX_MODE": "true",
        "COMMAND_TIMEOUT": "30000"
      }
    }
  }
}
```

## Configuration Options

| Variable          | Default     | Description                                                         |
| ----------------- | ----------- | ------------------------------------------------------------------- |
| `TRANSPORT`       | `stdio`     | Transport type: `stdio`, `sse`, or `streamable-http`                |
| `SANDBOX_MODE`    | `false`     | When `true`, blocks risky commands (network, process control, etc.) |
| `COMMAND_TIMEOUT` | `30000`     | Maximum time (ms) for commands to run                               |
| `ALLOW_SUDO`      | `false`     | When `true`, allows `sudo` prefixed commands                        |
| `SUDO_PASSWORD`   | —           | Password for `sudo -S` (never logged)                               |
| `DEBUG`           | `false`     | Enables detailed logging                                            |
| `AUDIT_LOG`       | `false`     | Logs all tool calls to `logs/audit.log`                             |
| `PORT`            | `3000`      | HTTP port for SSE / Streamable HTTP transports                      |
| `HOST`            | `127.0.0.1` | Host/IP to bind for HTTP transports                                 |
| `MCP_ENDPOINT`    | `/mcp`      | Endpoint path for Streamable HTTP transport                         |

## After Configuration

1. Restart Claude Desktop
2. The Shell MCP tools will be available in Claude's context
3. Claude can now execute shell commands, read/write files, get system info, and list processes

## Enabling Sudo Support

Sudo commands are **blocked by default**. To enable privileged command execution, set `ALLOW_SUDO=true`.

### With NOPASSWD sudoers (recommended)

Configure specific commands in sudoers so no password is needed, then enable:

```json
{
  "mcpServers": {
    "shell": {
      "command": "node",
      "args": ["/path/to/shell-mcp/dist/main.js"],
      "env": {
        "ALLOW_SUDO": "true",
        "SANDBOX_MODE": "true",
        "AUDIT_LOG": "true"
      }
    }
  }
}
```

### With password-based sudo

Provide `SUDO_PASSWORD` — it is piped via `sudo -S` and **never logged**:

```json
{
  "mcpServers": {
    "shell": {
      "command": "node",
      "args": ["/path/to/shell-mcp/dist/main.js"],
      "env": {
        "ALLOW_SUDO": "true",
        "SUDO_PASSWORD": "your-password-here",
        "AUDIT_LOG": "true"
      }
    }
  }
}
```

> **⚠️ Warning:** Environment variables may be visible in process listings. For production, prefer NOPASSWD sudoers rules scoped to specific commands.

## Security Recommendations

⚠️ **Important**: This server provides shell access. Use with caution!

- Enable `SANDBOX_MODE` when working with untrusted commands
- Enable `AUDIT_LOG` to track all tool calls
- Keep `ALLOW_SUDO=false` unless you specifically need privileged execution
- Review commands before execution
- Limit access to trusted users only
- Consider running in a containerized environment for additional isolation

## Available Tools

1. **exec** — Execute shell commands with timeout and security controls
2. **readFile** — Read file contents (with path traversal protection)
3. **writeFile** — Write content to files (with path traversal protection)
4. **deleteFile** — Delete files (with path traversal protection)
5. **listDir** — List directory contents
6. **getSystemInfo** — Get cross-platform system information (CPU, memory, disk, OS)
7. **listProcesses** — List and filter running processes

## Testing the Connection

After configuring, ask Claude: "Can you list the available tools?" to verify the connection is working.

## Troubleshooting

### Server not connecting

- Ensure the absolute path to server.js is correct
- Check that Node.js is installed and in PATH
- Try running `npm run build` in the project directory first
- Check Claude's logs for error messages

### Permissions errors

- Ensure the server process has appropriate file system permissions
- On Unix systems, check file ownership and execute permissions

### Commands timing out

- Increase `COMMAND_TIMEOUT` value
- Check if long-running commands need background execution
