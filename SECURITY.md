# Security Considerations for Shell MCP

## Overview

This MCP server provides powerful shell command execution capabilities. While this enables useful automation, it also introduces security risks that must be carefully managed.

## Built-in Security Features

### 1. Command Validation

The server includes built-in blocking of dangerous command patterns:

**Always blocked (regardless of mode):**

```
- "rm -rf /"     // Recursive deletion of root
- "mkfs"         // Filesystem formatting
- "dd if="       // Disk writing operations
- "> /dev/"      // Direct device access
```

**Blocked in Sandbox Mode (`SANDBOX_MODE=true`):**

```
- curl, wget     // Network tools
- kill, pkill    // Process control
- apt, yum, brew // Package managers
- Dangerous pipes and shell constructs
```

### 2. Timeout Protection

All commands are subject to timeout limits (default: 30 seconds) to prevent:

- Infinite loops
- Resource exhaustion
- Hanging processes

### 3. Sandboxed Mode

Enable `SANDBOX_MODE=true` for additional safety:

- Blocks network tools, process control, and package managers
- Recommended for untrusted environments

### 4. Output Buffering Limits

Command output is limited to 10MB to prevent memory exhaustion.

### 5. Rate Limiting

Built-in sliding-window rate limiter (60 requests per minute by default) prevents abuse and resource exhaustion.

### 6. Path Traversal Protection

File tools (`readFile`, `writeFile`, `deleteFile`, `listDir`) validate paths and block access to sensitive locations:

- `/etc/shadow`, `/etc/passwd`
- `/proc/`, `/sys/`, `/dev/`
- Null bytes in paths are rejected

### 7. Input Validation

All tool inputs are validated with Zod schemas to prevent injection and ensure type safety.

### 8. Audit Logging

Enable `AUDIT_LOG=true` to log all tool calls to `logs/audit.log` in JSON Lines format. Sensitive data (like `SUDO_PASSWORD`) is automatically redacted.

### 9. Sudo Protection

Sudo commands are blocked by default. Enable with `ALLOW_SUDO=true` (requires explicit opt-in). When `SUDO_PASSWORD` is set, the executor uses `sudo -S` to pipe the password via stdin — the password is never logged.

**Example: Enabling sudo with NOPASSWD (recommended for automation):**

```bash
# 1. Configure sudoers for specific commands only
sudo visudo
# Add: mcp-user ALL=(ALL) NOPASSWD: /usr/bin/apt-get update, /usr/bin/systemctl restart nginx

# 2. Start the server with ALLOW_SUDO
ALLOW_SUDO=true AUDIT_LOG=true node dist/main.js
```

**Example: Enabling sudo with password:**

```bash
# Password is piped via sudo -S and never appears in logs
ALLOW_SUDO=true SUDO_PASSWORD="your-password" AUDIT_LOG=true node dist/main.js
```

**Security best practices for sudo:**

- Prefer NOPASSWD sudoers rules scoped to specific commands over `SUDO_PASSWORD`
- Environment variables may be visible in process listings (`ps auxe`)
- Always enable `AUDIT_LOG=true` when using sudo to maintain an audit trail
- Run the server as a dedicated non-root user with minimal sudoers permissions
- In the audit log, sudo passwords are redacted and shown as `[REDACTED]`

## Recommended Security Practices

### 1. Network Isolation

```bash
# Run in an isolated network namespace (Linux)
unshare --net node dist/server.js

# Or use Docker/containers
docker run --network=none -v $(pwd):/app node:20 node /app/dist/server.js
```

### 2. User Restrictions

```bash
# Create a dedicated user with limited permissions
sudo useradd -m -s /bin/bash mcp-shell
sudo -u mcp-shell node dist/server.js
```

### 3. Filesystem Restrictions

```bash
# Use chroot or containers to limit filesystem access
# Docker example:
docker run --rm -it \
  -v /limited/path:/workspace:ro \
  -w /workspace \
  node:20 node /app/dist/server.js
```

### 4. Audit Logging

All command executions can be persistently logged. Monitor logs for:

- Unexpected commands
- Failed executions
- Pattern of suspicious activity

```bash
# Enable audit logging
AUDIT_LOG=true node dist/main.js

# Audit log location: logs/audit.log (JSON Lines format)

# Enable debug logging
DEBUG=true node dist/main.js 2>&1 | tee mcp-debug.log
```

### 5. Command Whitelisting

For production, consider extending the executor to only allow specific commands:

```typescript
const ALLOWED_COMMANDS = ["ls", "cat", "grep", "find"];

function validateCommand(cmd: string): void {
  const firstWord = cmd.trim().split(/\s+/)[0];
  if (!ALLOWED_COMMANDS.includes(firstWord)) {
    throw new Error(`Command not allowed: ${firstWord}`);
  }
}
```

### 6. Rate Limiting

The server includes a built-in sliding-window rate limiter (60 requests per minute by default) with auto-cleanup to prevent abuse:

```typescript
class RateLimiter {
  private requests: number[] = [];
  private readonly limit = 10; // requests
  private readonly window = 60000; // per minute

  checkLimit(): void {
    const now = Date.now();
    this.requests = this.requests.filter((t) => now - t < this.window);

    if (this.requests.length >= this.limit) {
      throw new Error("Rate limit exceeded");
    }

    this.requests.push(now);
  }
}
```

## Risks and Mitigations

### Risk: Command Injection

**Threat**: Malicious input in command parameters could execute unintended commands.

**Mitigation**:

- Input sanitization (already implemented)
- Avoid using user input directly in shell commands
- Use parameterized commands when possible

### Risk: Privilege Escalation

**Threat**: Server running with elevated privileges could be exploited.

**Mitigation**:
-Run as unprivileged user

- Never run as root
- Use principle of least privilege

### Risk: Resource Exhaustion

**Threat**: Malicious commands could consume excessive CPU/memory/disk.

**Mitigation**:

- Timeout limits (implemented)
- Output size limits (implemented)
- Consider using cgroups for resource limiting

### Risk: Data Exfiltration

**Threat**: Commands could be used to read and transmit sensitive files.

**Mitigation**:

- Filesystem restrictions (chroot, containers)
- Network isolation
- File access logging
- Sensitive file protection

## Security Checklist for Production

- [ ] Run as dedicated non-privileged user
- [ ] Enable `SANDBOX_MODE=true`
- [ ] Enable `AUDIT_LOG=true`
- [ ] Keep `ALLOW_SUDO=false` (default)
- [ ] Implement command whitelisting if possible
- [ ] Use containers or VMs for isolation
- [ ] Apply network restrictions
- [ ] Set appropriate filesystem permissions
- [ ] Configure resource limits (cgroups/ulimit)
- [ ] Regular security audits of logs
- [ ] Keep dependencies updated
- [ ] Document all security configurations
- [ ] Test security controls regularly

## Incident Response

If suspicious activity is detected:

1. **Immediate Actions**:
   - Stop the server process
   - Preserve logs for analysis
   - Check for unauthorized file modifications
   - Review recent command history

2. **Investigation**:
   - Analyze audit logs
   - Check for new files/processes
   - Review network connections
   - Assess data exposure

3. **Recovery**:
   - Restore from known good backup if needed
   - Strengthen security controls
   - Update blocking patterns if new attack vectors found
   - Document lessons learned

## Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public issue
2. Contact the maintainers privately
3. Provide detailed reproduction steps
4. Allow time for a fix before public disclosure

## Additional Resources

- [OWASP Command Injection](https://owasp.org/www-community/attacks/Command_Injection)
- [CWE-78: OS Command Injection](https://cwe.mitre.org/data/definitions/78.html)
- [Linux Security Hardening](https://www.kernel.org/doc/html/latest/admin-guide/security.html)
