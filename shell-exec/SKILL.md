---
name: shell-exec
description: Execute shell commands and system operations via the Shell MCP server. Use this skill when you need to run shell commands, read/write/delete files, list directories, get system information, or list processes. Triggers on any request involving terminal commands, file operations, system diagnostics, process management, or automation tasks that require shell access.
---

# Shell MCP Server

This skill helps you use the Shell MCP server to execute shell commands and perform system operations safely and effectively.

## Available Tools

### 1. exec - Execute Shell Commands

Run arbitrary shell commands with configurable security.

**Parameters:**

```json
{
  "command": "string (required) - The shell command to execute"
}
```

**Response includes:**

- Exit Code (0 = success)
- Timed Out (boolean)
- STDOUT (command output)
- STDERR (error output)

**Examples:**

```
exec({ command: "ls -la" })
exec({ command: "cat file.txt | grep pattern | head -20" })
exec({ command: "git status" })
```

---

### 2. readFile - Read File Contents

Read entire file contents as UTF-8 text.

**Parameters:**

```json
{
  "path": "string (required) - Absolute or relative path"
}
```

**Example:**

```
readFile({ path: "/home/user/config.json" })
readFile({ path: "./src/index.ts" })
```

---

### 3. writeFile - Write or Create Files

Write content to a file. Creates the file if it doesn't exist, overwrites if it does.

**Parameters:**

```json
{
  "path": "string (required) - File path",
  "content": "string (required) - Full content to write"
}
```

**Example:**

```
writeFile({ path: "./output.txt", content: "Hello, world!" })
```

**Note:** Parent directories must already exist.

---

### 4. deleteFile - Delete a File

Permanently delete a single file.

**Parameters:**

```json
{
  "path": "string (required) - File path to delete"
}
```

**Example:**

```
deleteFile({ path: "/tmp/temp-file.txt" })
```

**Note:** Only deletes regular files, not directories. Use `exec` with `rmdir` for directories.

---

### 5. listDir - List Directory Contents

List directory contents with type, size, and modification time.

**Parameters:**

```json
{
  "path": "string (required) - Directory path"
}
```

**Output format:**

```
Type | Size | Modified | Name
  d  | 4096 | 2026-02-29 10:30 | subdirectory
  -  | 1024 | 2026-02-29 10:25 | file.txt
  l  |   32 | 2026-02-29 10:20 | symlink
```

**Example:**

```
listDir({ path: "." })
listDir({ path: "/var/log" })
```

**Note:** Non-recursive. Call again on subdirectories to explore deeper.

---

### 6. getSystemInfo - System Information

Get cross-platform system resource information. Takes no parameters.

**Response includes:**

- OS: Platform, type, release, architecture
- CPU: Core count, model, speed
- Memory: Total, free, used (GB), usage %
- Disk: Usage (platform-specific)
- Uptime: Days, hours, minutes
- Hostname

**Example:**

```
getSystemInfo()
```

---

### 7. listProcesses - List Running Processes

List running processes with optional filtering.

**Parameters:**

```json
{
  "filter": "string (optional) - Filter by process name, max 100 chars, alphanumeric only"
}
```

**Output:** Standard `ps aux` format (USER, PID, %CPU, %MEM, etc.)

**Examples:**

```
listProcesses()                        // All processes
listProcesses({ filter: "node" })      // Only node processes
listProcesses({ filter: "nginx" })     // Only nginx processes
```

---

## Security Constraints

### Always Blocked Commands

These commands are **always blocked** regardless of configuration:

- `rm -rf /` or `rm -fr /` - Recursive root deletion
- `mkfs` - Filesystem formatting
- `dd if=` - Low-level disk writing
- Direct device writes (`> /dev/sda`, etc.)

### Sandbox Mode Restrictions

When `SANDBOX_MODE=true`, additional commands are blocked:

| Category         | Blocked Commands                                   |
| ---------------- | -------------------------------------------------- | ------ | -------- | ---- |
| Network          | `curl`, `wget`, `nc`, `netcat`                     |
| Destructive      | `rm -rf`, `rm -fr`, `rmdir`                        |
| Permissions      | `chmod`, `chown`, `chgrp`                          |
| Process Control  | `kill`, `pkill`, `killall`                         |
| System           | `shutdown`, `reboot`, `halt`                       |
| Package Managers | `apt`, `yum`, `brew`, `npm install`, `pip install` |
| Shell Pipes      | `                                                  | sh`, ` | bash`, ` | zsh` |
| Scheduling       | `crontab`, `at`                                    |
| User Management  | `su`, `passwd`, `useradd`                          |
| Remote Access    | `ssh`, `scp`, `rsync`                              |

### Sudo Commands

**Sudo is disabled by default.** If you see:

```
"Sudo commands are disabled. Set ALLOW_SUDO=true to enable..."
```

The server needs `ALLOW_SUDO=true` configured.

### Rate Limiting

- **Limit:** 60 requests per minute
- **Sustainable rate:** ~1 command per second
- If rate limited, wait ~1 minute before retrying

### Path Restrictions

These paths are **blocked** for security:

- `/etc/shadow`, `/etc/passwd`
- `/proc/`, `/sys/`, `/dev/`
- `C:\Windows\System32` (Windows)

---

## Configuration Awareness

The server behavior depends on these environment variables:

| Variable          | Default   | Effect                                |
| ----------------- | --------- | ------------------------------------- |
| `SANDBOX_MODE`    | `false`   | Enables/disables command restrictions |
| `COMMAND_TIMEOUT` | `30000ms` | Max execution time per command        |
| `ALLOW_SUDO`      | `false`   | Enables/disables sudo commands        |

**Check current mode:**

- If network commands fail → Sandbox mode is ON
- If sudo commands fail → ALLOW_SUDO is OFF
- If commands timeout after 30s → Default timeout active

---

## Best Practices

### Command Execution

1. **Always check exit codes** - Exit code 0 means success
2. **Review stderr** - Contains errors and warnings
3. **Use absolute paths** when possible for clarity
4. **Combine commands** with pipes for efficiency:
   ```
   exec({ command: "cat log.txt | grep ERROR | tail -50" })
   ```

### Error Handling

- Don't retry blocked commands - they won't succeed
- If rate limited, wait before retrying
- Check for timeout on long operations

### File Operations

- Verify paths before operations
- Use `readFile` before modifying to understand current state
- Confirm destructive operations with user

### Performance

- Batch related work in single commands when possible
- Use filtering in `listProcesses` to reduce output
- For large files, use `exec` with `head`/`tail`/`grep` instead of `readFile`

---

## Common Patterns

### System Health Check

```
1. getSystemInfo() → CPU, memory, disk status
2. listProcesses() → Identify resource-heavy processes
3. exec({ command: "df -h" }) → Detailed disk breakdown
```

### Log Analysis

```
1. exec({ command: "tail -100 /var/log/app.log | grep ERROR" })
2. Analyze patterns and summarize findings
```

### File Batch Operations

```
1. listDir({ path: "./data" }) → Discover files
2. For each file: readFile → process → writeFile
3. Verify with final listDir
```

### Service Status

```
1. listProcesses({ filter: "nginx" }) → Check if running
2. exec({ command: "systemctl status nginx" }) → Detailed status
```

---

## Timeout Handling

Default timeout is 30 seconds. For commands that might take longer:

- Commands that hang will return `timedOut: true`
- Exit code 124 indicates timeout
- Consider breaking long operations into smaller steps

---

## Troubleshooting

| Issue                        | Cause                    | Solution                                   |
| ---------------------------- | ------------------------ | ------------------------------------------ |
| "Blocked dangerous command"  | Always-blocked pattern   | Don't use destructive commands             |
| "Command blocked in sandbox" | Sandbox mode restriction | Use alternative or request sandbox disable |
| "Sudo commands are disabled" | `ALLOW_SUDO=false`       | Request sudo enablement                    |
| "Rate limit exceeded"        | Too many commands        | Wait 1 minute                              |
| "Access denied"              | Protected path           | Use allowed paths                          |
| Command timeout              | Took > 30s               | Break into smaller steps                   |
