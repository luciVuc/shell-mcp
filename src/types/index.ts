export interface IRateLimit {
  maxRequests: number;
  windowMs: number;
}

export interface IShellExecutorConfig {
  sandboxed: boolean;
  timeout: number;
  allowSudo?: boolean;
  sudoPassword?: string;
  rateLimit?: IRateLimit;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface IServerConfig extends IShellExecutorConfig {}

export interface IExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

export type AuditEntryResult = "success" | "error";

export interface IAuditEntry {
  timestamp: string;
  tool: string;
  args: Record<string, unknown>;
  result: AuditEntryResult;
  duration?: number;
  error?: string | undefined;
  exitCode?: number | undefined;
}

export interface IRateLimiterConfig {
  maxRequests: number; // Maximum requests per window
  windowMs: number; // Time window in milliseconds
}

export interface IRequestRecord {
  count: number;
  windowStart: number;
}
