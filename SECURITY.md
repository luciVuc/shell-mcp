# Security Considerations for Shell MCP

## Overview

This MCP server provides powerful shell command execution capabilities. While this enables useful automation, it also introduces security risks that must be carefully managed.

## Built-in Security Features

### 1. Command Validation

The server includes built-in blocking of dangerous command patterns:

```typescript
Blocked patterns:
- "rm -rf /"     // Recursive deletion of root
- "mkfs"         // Filesystem formatting
- "dd if="       // Disk writing operations
- "> /dev/"      // Direct device access
```

### 2. Timeout Protection

All commands are subject to timeout limits (default: 30 seconds) to prevent:

- Infinite loops
- Resource exhaustion
- Hanging processes

### 3. Sandboxed Mode

Enable `SANDBOX_MODE=true` for additional safety:

- Logs warnings for potentially destructive commands
- Can be extended with additional restrictions
- Recommended for untrusted environments

### 4. Output Buffering Limits

Command output is limited to 10MB to prevent memory exhaustion.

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

All command executions are logged. Monitor logs for:

- Unexpected commands
- Failed executions
- Pattern of suspicious activity

```bash
# Enable debug logging
DEBUG=true node dist/server.js 2>&1 | tee mcp-audit.log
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

Add rate limiting to prevent abuse:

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
- [ ] Implement command whitelisting if possible
- [ ] Set up audit logging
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
