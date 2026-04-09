import { appendFile, mkdir } from "fs/promises";
import { join, dirname } from "path";
import { existsSync } from "fs";

export interface AuditEntry {
  timestamp: string;
  tool: string;
  args: Record<string, unknown>;
  result: "success" | "error";
  duration?: number;
  error?: string | undefined;
  exitCode?: number | undefined;
}

export class AuditLogger {
  private logPath: string;
  private enabled: boolean;

  constructor(config?: { logPath?: string; enabled?: boolean }) {
    this.logPath = config?.logPath ?? join(process.cwd(), "logs", "audit.log");
    this.enabled = config?.enabled ?? process.env.AUDIT_LOG === "true";
  }

  async log(entry: AuditEntry): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      // Ensure directory exists
      const dir = dirname(this.logPath);
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true });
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

  async logToolCall(
    tool: string,
    args: Record<string, unknown>,
    startTime: number,
    result: { success: boolean; error?: string; exitCode?: number }
  ): Promise<void> {
    const entry: AuditEntry = {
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
   * Sanitize args to avoid logging sensitive data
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

  isEnabled(): boolean {
    return this.enabled;
  }
}

export const auditLogger = new AuditLogger();

export default AuditLogger;
