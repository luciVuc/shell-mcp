import { appendFile, mkdir } from "fs/promises";
import { dirname } from "path";
import { join } from "path";
import { IAuditEntry } from "@/types";

/**
 * Append-only audit logger that writes tool invocations as JSON-Lines to disk.
 *
 * Sensitive argument values (passwords, tokens, etc.) are automatically
 * redacted before being persisted. Logging is gated by the `AUDIT_LOG`
 * environment variable (or the `enabled` constructor option).
 *
 * Failures to write are caught and reported to `stderr` so they never
 * interrupt normal server operation.
 */
export class AuditLogger {
  private readonly logPath: string;
  private readonly enabled: boolean;
  /** Tracks whether the log directory has already been created. */
  private dirEnsured = false;

  /**
   * @param config - Optional overrides for the log file path and enabled flag.
   */
  constructor(config?: { logPath?: string; enabled?: boolean }) {
    this.logPath = config?.logPath ?? join(process.cwd(), "logs", "audit.log");
    this.enabled = config?.enabled ?? process.env.AUDIT_LOG === "true";
  }

  /**
   * Persist a raw audit entry to the log file.
   *
   * @param entry - The audit entry to write.
   */
  async log(entry: IAuditEntry): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      // Ensure directory exists (cached after first success)
      if (!this.dirEnsured) {
        const dir = dirname(this.logPath);
        await mkdir(dir, { recursive: true });
        this.dirEnsured = true;
      }

      // Format log entry as JSON line
      const logLine =
        JSON.stringify({
          ...entry,
          pid: process.pid,
          hostname: process.env.HOSTNAME ?? "unknown",
        }) + "\n";

      await appendFile(this.logPath, logLine, "utf-8");
    } catch (error) {
      // Don't throw on audit log failures - just log to stderr
      console.error("[AuditLogger] Failed to write audit log:", error);
    }
  }

  /**
   * Convenience wrapper that builds an {@link IAuditEntry} from a tool call
   * and writes it to the log.
   *
   * @param tool      - Name of the tool invoked.
   * @param args      - Raw arguments (will be sanitized).
   * @param startTime - `Date.now()` value captured before the call.
   * @param result    - Success/failure status with optional error and exit code.
   */
  async logToolCall(
    tool: string,
    args: Record<string, unknown>,
    startTime: number,
    result: { success: boolean; error?: string; exitCode?: number }
  ): Promise<void> {
    const entry: IAuditEntry = {
      timestamp: new Date().toISOString(),
      tool,
      args: this.sanitizeArgs(args),
      result: result.success ? "success" : "error",
      duration: Date.now() - startTime,
      error: result.error,
      exitCode: result.exitCode,
    };

    await this.log(entry);
  }

  /**
   * Sanitize arguments to prevent sensitive data from being written to disk.
   *
   * Keys whose names contain words like "password", "token", or "secret"
   * are replaced with `[REDACTED]`. Very long string values are truncated.
   */
  private sanitizeArgs(args: Record<string, unknown>): Record<string, unknown> {
    const sanitized: Record<string, unknown> = {};
    const sensitiveKeys = ["password", "token", "secret", "key", "auth", "credential"];

    for (const [key, value] of Object.entries(args)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some((s) => lowerKey.includes(s))) {
        sanitized[key] = "[REDACTED]";
      } else if (typeof value === "string" && value.length > 1000) {
        // Truncate very long strings
        sanitized[key] = value.substring(0, 1000) + "...[truncated]";
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /** Whether audit logging is active. */
  isEnabled(): boolean {
    return this.enabled;
  }
}

/** Singleton audit logger instance used by the tool registry. */
export const auditLogger = new AuditLogger();

export default AuditLogger;
