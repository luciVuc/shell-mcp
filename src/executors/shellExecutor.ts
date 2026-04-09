import { exec, spawn } from "child_process";
import { promisify } from "util";
import { Logger, RateLimiter } from "@/utils/index.js";

const execAsync = promisify(exec);

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

export interface RateLimit {
  maxRequests: number;
  windowMs: number;
}

export interface ShellExecutorConfig {
  sandboxed: boolean;
  timeout: number;
  rateLimit?: RateLimit;
}

// Patterns that are always blocked (catastrophic system damage)
const ALWAYS_BLOCKED_PATTERNS = [
  "rm -rf /",
  "rm -fr /",
  "mkfs",
  "dd if=",
  "> /dev/sda",
  "> /dev/hda",
  "> /dev/nvme",
];

// Additional patterns blocked in sandbox mode
const SANDBOX_BLOCKED_PATTERNS = [
  // Destructive file operations
  "rm -rf",
  "rm -fr",
  "rmdir",
  "del /s",
  "del /q",
  "rd /s",
  // System modification
  "chmod",
  "chown",
  "chgrp",
  // Network operations
  "curl",
  "wget",
  "nc ",
  "netcat",
  // Process/system control
  "kill",
  "pkill",
  "killall",
  "shutdown",
  "reboot",
  "halt",
  // Package management
  "apt ",
  "apt-get",
  "yum ",
  "dnf ",
  "brew ",
  "npm install",
  "pip install",
  // Dangerous piping
  "| sh",
  "| bash",
  "| zsh",
  "|sh",
  "|bash",
  // Cron/scheduling
  "crontab",
  "at ",
  // User/permission changes
  "sudo",
  "su ",
  "passwd",
  "useradd",
  "userdel",
  // SSH/remote
  "ssh ",
  "scp ",
  "rsync",
];

export class ShellExecutor {
  private logger: Logger;
  private timeout: number;
  private sandboxed: boolean;
  private rateLimiter: RateLimiter;

  constructor(config: {
    sandboxed: boolean;
    timeout: number;
    rateLimit?: { maxRequests: number; windowMs: number };
  }) {
    this.logger = new Logger("ShellExecutor");
    this.timeout = config.timeout;
    this.sandboxed = config.sandboxed;
    // Default: 60 commands per minute
    this.rateLimiter = new RateLimiter(
      config.rateLimit ?? { maxRequests: 60, windowMs: 60 * 1000 }
    );
  }

  private validateCommand(command: string): void {
    // Check rate limit first
    this.rateLimiter.checkOrThrow("exec");

    if (!command || command.trim().length === 0) {
      throw new Error("Command cannot be empty");
    }

    const lowerCmd = command.toLowerCase();

    // Always block catastrophic patterns
    for (const blocked of ALWAYS_BLOCKED_PATTERNS) {
      if (lowerCmd.includes(blocked.toLowerCase())) {
        throw new Error(`Blocked dangerous command pattern: ${blocked}`);
      }
    }

    // In sandbox mode, block additional risky patterns
    if (this.sandboxed) {
      for (const blocked of SANDBOX_BLOCKED_PATTERNS) {
        if (lowerCmd.includes(blocked.toLowerCase())) {
          throw new Error(
            `Command blocked in sandbox mode: pattern "${blocked}" is not allowed. ` +
              `Disable SANDBOX_MODE to allow this command (use with caution).`
          );
        }
      }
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
    onData: (chunk: string) => void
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
