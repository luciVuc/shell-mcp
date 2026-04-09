/** Supported MCP transport types. */
export type TransportType = "stdio" | "sse" | "streamable-http";

/** Configuration for the rate-limiting window. */
export interface IRateLimit {
  /** Maximum number of requests allowed within the window. */
  maxRequests: number;
  /** Duration of the sliding window in milliseconds. */
  windowMs: number;
}

/** Configuration passed to {@link ShellExecutor}. */
export interface IShellExecutorConfig {
  /** When `true`, blocks risky commands (network, process control, etc.). */
  sandboxed: boolean;
  /** Maximum time (ms) a command may run before being killed. */
  timeout: number;
  /** When `true`, allows `sudo` prefixed commands. Defaults to `false`. */
  allowSudo?: boolean;
  /** Password piped to `sudo -S` when set. Never logged. */
  sudoPassword?: string;
  /** Optional override for the default rate limit. */
  rateLimit?: IRateLimit;
}

/**
 * Top-level server configuration.
 *
 * Extends {@link IShellExecutorConfig} with transport selection and
 * HTTP server settings for SSE and Streamable HTTP transports.
 */
export interface IServerConfig extends IShellExecutorConfig {
  /** The transport to use. Defaults to `"stdio"`. */
  transport?: TransportType;
  /** Port for HTTP-based transports (SSE, Streamable HTTP). Defaults to `3000`. */
  port?: number;
  /** Host/IP to bind the HTTP server to. Defaults to `"127.0.0.1"`. */
  host?: string;
  /** MCP endpoint path for HTTP-based transports. Defaults to `"/mcp"`. */
  endpoint?: string;
  /** Placeholder for future server-only settings. */
  [key: string]: unknown;
}

/** The result returned after executing a shell command. */
export interface IExecutionResult {
  /** Standard output captured from the child process. */
  stdout: string;
  /** Standard error captured from the child process. */
  stderr: string;
  /** Exit code of the process (`0` = success). */
  exitCode: number;
  /** `true` when the command was killed due to exceeding the timeout. */
  timedOut: boolean;
}

/** Result status string for an audit-log entry. */
export type AuditEntryResult = "success" | "error";

/** A single audit-log entry describing one tool invocation. */
export interface IAuditEntry {
  /** ISO-8601 timestamp of when the call was made. */
  timestamp: string;
  /** Name of the tool that was called. */
  tool: string;
  /** Sanitised copy of the arguments (sensitive values redacted). */
  args: Record<string, unknown>;
  /** Whether the call succeeded or failed. */
  result: AuditEntryResult;
  /** Wall-clock duration of the call in milliseconds. */
  duration?: number;
  /** Error message if the call failed. */
  error?: string | undefined;
  /** Process exit code, if applicable. */
  exitCode?: number | undefined;
}

/** Configuration accepted by {@link RateLimiter}. */
export interface IRateLimiterConfig {
  /** Maximum requests allowed per window. */
  maxRequests: number;
  /** Time window in milliseconds. */
  windowMs: number;
}

/** Internal bookkeeping record for a single rate-limit bucket. */
export interface IRequestRecord {
  /** Number of requests made within the current window. */
  count: number;
  /** Timestamp (ms since epoch) when the current window started. */
  windowStart: number;
}
