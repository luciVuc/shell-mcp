/** Numeric severity levels for log filtering. */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

/**
 * Simple structured logger that writes to `stderr` so it never interferes
 * with the JSON-RPC messages on `stdout`.
 *
 * The global log level defaults to `DEBUG` when the `DEBUG` environment
 * variable is `"true"`, otherwise `INFO`.
 */
export class Logger {
  private static globalLogLevel: LogLevel =
    process.env.DEBUG === "true" ? LogLevel.DEBUG : LogLevel.INFO;

  /**
   * @param context - A label prepended to every log line (e.g. `"ShellExecutor"`).
   */
  constructor(private readonly context: string) {}

  /** Set the minimum severity level for all Logger instances. */
  static setLogLevel(level: LogLevel): void {
    Logger.globalLogLevel = level;
  }

  /** Log a message at DEBUG level. */
  debug(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.DEBUG) {
      this.log("DEBUG", message, data);
    }
  }

  /** Log a message at INFO level. */
  info(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.INFO) {
      this.log("INFO", message, data);
    }
  }

  /** Log a message at WARN level. */
  warn(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.WARN) {
      this.log("WARN", message, data);
    }
  }

  /** Log a message at ERROR level. */
  error(message: string, error?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.ERROR) {
      this.log("ERROR", message, error);
    }
  }

  /**
   * Format and emit a single log line to `stderr`.
   *
   * @param level   - Severity label.
   * @param message - Human-readable message.
   * @param data    - Optional payload serialised as JSON.
   */
  private log(level: string, message: string, data?: unknown): void {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ` ${JSON.stringify(data, null, 2)}` : "";
    console.error(`[${timestamp}] [${this.context}] ${level}: ${message}${dataStr}`);
  }
}

export default Logger;
