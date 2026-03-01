# MCP Client Configuration Guide

## Using with Claude Desktop

To use this Shell MCP Server with Claude Desktop, add it to your Claude configuration file.

### macOS/Linux Configuration

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json {
  "mcpServers": {
    "shell": {
      "command": "node",
      "args": ["/absolute/path/to/shell-mcp/dist/server.js"],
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
      "args": ["C:\\path\\to\\shell-mcp\\dist\\server.js"],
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

## Configuration Options

- `SANDBOX_MODE`: Set to `"true"` for safer execution (default: `"false"`)
- `COMMAND_TIMEOUT`: Timeout in milliseconds for command execution (default: `"30000"`)
- `DEBUG`: Enable debug logging (default: `"false"`)

## After Configuration

1. Restart Claude Desktop
2. The Shell MCP tools will be available in Claude's context
3. Claude can now execute shell commands, read/write files, get system info, and list processes

## Security Recommendations

⚠️ **Important**: This server provides shell access. Use with caution!

- Enable `SANDBOX_MODE` when working with untrusted commands
- Review commands before execution
- Limit access to trusted users only
- Consider running in a containerized environment for additional isolation

## Available Tools

1. **exec** - Execute shell commands
2. **readFile** - Read file contents
3. **writeFile** - Write to files
4. **deleteFile** - Delete files
5. **listDir** - List directory contents
6. **getSystemInfo** - Get system information
7. **listProcesses** - List running processes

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
