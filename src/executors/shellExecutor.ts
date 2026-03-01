import { exec, spawn } from "child_process";
import { promisify } from "util";
import { Logger } from "@/utils/logger.js";

const execAsync = promisify(exec);

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

export class ShellExecutor {
  private logger: Logger;
  private timeout: number;
  private sandboxed: boolean;
  private blockedCommands: string[] = ["rm -rf /", "mkfs", "dd if=", "> /dev/"];

  constructor(config: { sandboxed: boolean; timeout: number }) {
    this.logger = new Logger("ShellExecutor");
    this.timeout = config.timeout;
    this.sandboxed = config.sandboxed;
  }

  private validateCommand(command: string): void {
    if (!command || command.trim().length === 0) {
      throw new Error("Command cannot be empty");
    }

    // Check for dangerous commands
    const lowerCmd = command.toLowerCase();
    for (const blocked of this.blockedCommands) {
      if (lowerCmd.includes(blocked.toLowerCase())) {
        throw new Error(`Blocked dangerous command pattern: ${blocked}`);
      }
    }

    // Warn about potentially destructive commands
    if (
      this.sandboxed &&
      (lowerCmd.includes("rm ") || lowerCmd.includes("del "))
    ) {
      this.logger.debug(
        `Warning: Potentially destructive command in sandboxed mode: ${command}`,
      );
    }
  }

  async execute(command: string): Promise<ExecutionResult> {
    this.validateCommand(command);
    this.logger.info(`Executing: ${command.substring(0, 100)}...`);

    try {
      const { stdout, stderr } = await execAsync(command, {
        timeout: this.timeout,
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      });

      return {
        stdout,
        stderr,
        exitCode: 0,
        timedOut: false,
      };
    } catch (error: unknown) {
      const err = error as NodeJS.ErrnoException & { killed?: boolean };

      if (err.killed || err.code === "ETIMEDOUT") {
        return {
          stdout: (err as any).stdout?.toString() || "",
          stderr: `Command timed out after ${this.timeout}ms`,
          exitCode: 124,
          timedOut: true,
        };
      }

      return {
        stdout: (err as any).stdout?.toString() || "",
        stderr: (err as any).stderr?.toString() || err.message,
        exitCode: (err as any).code ?? 1,
        timedOut: false,
      };
    }
  }

  async executeWithStreaming(
    command: string,
    onData: (chunk: string) => void,
  ): Promise<ExecutionResult> {
    this.validateCommand(command);

    return new Promise((resolve) => {
      const startTime = Date.now();
      const child = spawn("sh", ["-c", command], {
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";

      const timeoutHandle = setTimeout(() => {
        child.kill("SIGTERM");
      }, this.timeout);

      child.stdout?.on("data", (data) => {
        const chunk = data.toString();
        stdout += chunk;
        onData(chunk);
      });

      child.stderr?.on("data", (data) => {
        stderr += data.toString();
      });

      child.on("close", (exitCode) => {
        clearTimeout(timeoutHandle);
        const elapsed = Date.now() - startTime;

        resolve({
          stdout,
          stderr,
          exitCode: exitCode ?? 1,
          timedOut: elapsed >= this.timeout,
        });
      });

      child.on("error", (err) => {
        clearTimeout(timeoutHandle);
        resolve({
          stdout,
          stderr: err.message,
          exitCode: 1,
          timedOut: false,
        });
      });
    });
  }

  getExecutionMode(): string {
    return this.sandboxed ? "sandboxed" : "unrestricted";
  }
}

export default ShellExecutor;
