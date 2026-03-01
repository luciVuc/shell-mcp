export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export class Logger {
  private static globalLogLevel: LogLevel =
    process.env.DEBUG === "true" ? LogLevel.DEBUG : LogLevel.INFO;

  constructor(private context: string) {}

  static setLogLevel(level: LogLevel): void {
    Logger.globalLogLevel = level;
  }

  debug(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.DEBUG) {
      this.log("DEBUG", message, data);
    }
  }

  info(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.INFO) {
      this.log("INFO", message, data);
    }
  }

  warn(message: string, data?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.WARN) {
      this.log("WARN", message, data);
    }
  }

  error(message: string, error?: unknown): void {
    if (Logger.globalLogLevel <= LogLevel.ERROR) {
      this.log("ERROR", message, error);
    }
  }

  private log(level: string, message: string, data?: unknown): void {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ` ${JSON.stringify(data, null, 2)}` : "";
    console.error(
      `[${timestamp}] [${this.context}] ${level}: ${message}${dataStr}`,
    );
  }
}

export default Logger;
