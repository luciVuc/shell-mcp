import { exec, spawn } from "child_process";
import { promisify } from "util";
import { Logger, RateLimiter } from "@/utils";
import { IShellExecutorConfig, IExecutionResult } from "@/types";

const execAsync = promisify(exec);

/** Maximum output buffer size (10 MB). */
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

/**
 * Shell command patterns that are **always** blocked because they can cause
 * catastrophic, unrecoverable system damage.
 */
const ALWAYS_BLOCKED_PATTERNS: readonly string[] = [
  "rm -rf /",
  "rm -fr /",
  "mkfs",
  "dd if=",
  "> /dev/sda",
  "> /dev/hda",
  "> /dev/nvme",
];

/**
 * Additional patterns blocked when the executor is running in sandbox mode.
 * These cover destructive file ops, network access, process control,
 * package managers, and other risky shell idioms.
 */
const SANDBOX_BLOCKED_PATTERNS: readonly string[] = [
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

/**
 * Patterns that require explicit `ALLOW_SUDO=true` to execute.
 */
const SUDO_PATTERNS: readonly string[] = ["sudo"];

/**
 * Executes shell commands with configurable sandboxing, rate limiting,
 * timeout handling, and optional sudo support.
 *
 * Security controls:
 * - Always-blocked catastrophic patterns (e.g. `rm -rf /`).
 * - Sandbox mode blocks network, package-management, and process-control commands.
 * - Sudo disabled by default; requires explicit opt-in via `ALLOW_SUDO`.
 * - Rate limiting (default 60 req/min) to prevent abuse.
 * - Output capped at 10 MB to avoid memory exhaustion.
 */
export class ShellExecutor {
  private readonly logger: Logger;
  private readonly timeout: number;
  private readonly sandboxed: boolean;
  private readonly rateLimiter: RateLimiter;
  private readonly allowSudo: boolean;
  private readonly sudoPassword: string | undefined;

  /**
   * @param config - Shell executor configuration including sandbox mode, timeout, and sudo settings.
   */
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

  /**
   * Check whether a command string starts with `sudo`.
   */
  private isSudoCommand(command: string): boolean {
    const trimmed = command.trim().toLowerCase();
    return trimmed.startsWith("sudo ");
  }

  /**
   * Validate a command against the rate limiter, the always-blocked list,
   * sudo restrictions, and (if active) sandbox-mode restrictions.
   *
   * @param command - The raw shell command to validate.
   * @throws {Error} If the command is empty, rate-limited, or matches a blocked pattern.
   */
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
        child.stdin.on("error", (err) => {
          // Password write failure - likely process already exited
          this.logger.debug(`Failed to write to sudo stdin: ${err.message}`);
        });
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

  /**
   * Execute a shell command and return the aggregated result.
   *
   * Sudo commands are routed through {@link executeSudo} when `ALLOW_SUDO` is
   * enabled and the command starts with `sudo`.
   *
   * @param command - The shell command to execute.
   * @returns The execution result containing stdout, stderr, exit code, and timeout flag.
   */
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
      // Handle non-Error throws gracefully
      if (!(error instanceof Error)) {
        return {
          stdout: "",
          stderr: String(error),
          exitCode: 1,
          timedOut: false,
        };
      }

      // Node's exec() throws an extended Error with extra properties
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

  /**
   * Execute a shell command and stream its stdout chunks to a callback.
   *
   * Output is capped at {@link MAX_OUTPUT_BYTES} (10 MB) to prevent memory
   * exhaustion. When the cap is reached the child process is terminated.
   *
   * @param command - The shell command to run.
   * @param onData  - Called with each stdout chunk as it arrives.
   * @returns The aggregated execution result.
   */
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
      let outputBytes = 0;

      const timeoutHandle = setTimeout(() => {
        child.kill("SIGTERM");
      }, this.timeout);

      child.stdout?.on("data", (data) => {
        const chunk = data.toString();
        outputBytes += Buffer.byteLength(chunk);
        if (outputBytes > MAX_OUTPUT_BYTES) {
          child.kill("SIGTERM");
          stderr += "\nOutput exceeded maximum size limit and was truncated.";
          return;
        }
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

  /**
   * Return a human-readable string describing the current execution mode
   * (e.g. `"sandboxed"`, `"sudo-enabled"`, or `"unrestricted"`).
   */
  getExecutionMode(): string {
    const modes = [];
    if (this.sandboxed) modes.push("sandboxed");
    if (this.allowSudo) modes.push("sudo-enabled");
    return modes.length > 0 ? modes.join(", ") : "unrestricted";
  }
}

export default ShellExecutor;
