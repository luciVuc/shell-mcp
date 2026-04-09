import { exec, spawn } from "child_process";
import { promisify } from "util";
import { Logger, RateLimiter } from "@/utils/index.js";
import { IShellExecutorConfig, IExecutionResult } from "@/types/index.js";

const execAsync = promisify(exec);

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
  // User/permission changes (sudo handled separately)
  "su ",
  "passwd",
  "useradd",
  "userdel",
  // SSH/remote
  "ssh ",
  "scp ",
  "rsync",
];

// Sudo-related patterns - blocked unless ALLOW_SUDO=true
const SUDO_PATTERNS = ["sudo"];

export class ShellExecutor {
  private logger: Logger;
  private timeout: number;
  private sandboxed: boolean;
  private rateLimiter: RateLimiter;
  private allowSudo: boolean;
  private sudoPassword: string | undefined;

  constructor(config: IShellExecutorConfig) {
    this.logger = new Logger("ShellExecutor");
    this.timeout = config.timeout;
    this.sandboxed = config.sandboxed;
    this.allowSudo = config.allowSudo ?? false;
    this.sudoPassword = config.sudoPassword;

    // Default: 60 commands per minute
    this.rateLimiter = new RateLimiter(
      config.rateLimit ?? { maxRequests: 60, windowMs: 60 * 1000 }
    );

    // Log warning if sudo is enabled
    if (this.allowSudo) {
      this.logger.warn(
        "ALLOW_SUDO is enabled. Sudo commands will be permitted. " +
          "Ensure this is intentional and the environment is secure."
      );
    }
  }

  private isSudoCommand(command: string): boolean {
    const trimmed = command.trim().toLowerCase();
    return trimmed.startsWith("sudo ");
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

    // Check sudo separately - only block if ALLOW_SUDO is not enabled
    if (!this.allowSudo) {
      for (const pattern of SUDO_PATTERNS) {
        if (lowerCmd.includes(pattern)) {
          throw new Error(
            `Sudo commands are disabled. Set ALLOW_SUDO=true to enable privileged command execution.`
          );
        }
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

  /**
   * Execute a sudo command with password via stdin
   */
  private async executeSudo(command: string): Promise<IExecutionResult> {
    // Extract the command after "sudo"
    const sudoMatch = command.match(/^sudo\s+(.+)$/i);
    if (!sudoMatch || !sudoMatch[1]) {
      throw new Error("Invalid sudo command format");
    }

    const actualCommand = sudoMatch[1];

    // Build sudo command with -S flag to read password from stdin
    const sudoArgs: string[] = this.sudoPassword
      ? ["-S", "sh", "-c", actualCommand]
      : ["sh", "-c", actualCommand];

    return new Promise<IExecutionResult>((resolve) => {
      const startTime = Date.now();
      const child = spawn("sudo", sudoArgs, {
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";

      const timeoutHandle = setTimeout(() => {
        child.kill("SIGTERM");
      }, this.timeout);

      // Write password to stdin if provided
      if (this.sudoPassword && child.stdin) {
        child.stdin.write(this.sudoPassword + "\n");
        child.stdin.end();
      }

      child.stdout.on("data", (data: Buffer) => {
        stdout += data.toString();
      });

      child.stderr.on("data", (data: Buffer) => {
        const str = data.toString();
        // Filter out password prompt from stderr
        if (!str.includes("[sudo] password") && !str.includes("Password:")) {
          stderr += str;
        }
      });

      child.on("close", (exitCode: number | null) => {
        clearTimeout(timeoutHandle);
        const elapsed = Date.now() - startTime;

        resolve({
          stdout,
          stderr,
          exitCode: exitCode ?? 1,
          timedOut: elapsed >= this.timeout,
        });
      });

      child.on("error", (err: Error) => {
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

  async execute(command: string): Promise<IExecutionResult> {
    this.validateCommand(command);

    // Route sudo commands through executeSudo for password handling
    if (this.isSudoCommand(command) && this.allowSudo) {
      this.logger.info(`Executing sudo command: ${command.substring(0, 100)}...`);
      return this.executeSudo(command);
    }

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
      const err = error as NodeJS.ErrnoException & {
        killed?: boolean;
        stdout?: string | Buffer;
        stderr?: string | Buffer;
      };

      if (err.killed || err.code === "ETIMEDOUT") {
        return {
          stdout: err.stdout?.toString() || "",
          stderr: `Command timed out after ${this.timeout}ms`,
          exitCode: 124,
          timedOut: true,
        };
      }

      return {
        stdout: err.stdout?.toString() || "",
        stderr: err.stderr?.toString() || err.message,
        exitCode: typeof err.code === "number" ? err.code : 1,
        timedOut: false,
      };
    }
  }

  async executeWithStreaming(
    command: string,
    onData: (chunk: string) => void
  ): Promise<IExecutionResult> {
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
    const modes = [];
    if (this.sandboxed) modes.push("sandboxed");
    if (this.allowSudo) modes.push("sudo-enabled");
    return modes.length > 0 ? modes.join(", ") : "unrestricted";
  }
}

export default ShellExecutor;
