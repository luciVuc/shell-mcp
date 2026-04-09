import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor";
import { execArgsSchema, validateArgs } from "@/utils/validation";

/**
 * MCP tool handler for arbitrary shell command execution.
 *
 * Commands are delegated to {@link ShellExecutor}, which enforces
 * validation, rate limiting, and sandbox restrictions.
 */
export class ExecTool {
  /** @param executor - The shell executor instance used to run commands. */
  constructor(private readonly executor: ShellExecutor) {}

  /** Return the MCP tool definition for `exec`. */
  definition(): Tool {
    return {
      name: "exec",
      description:
        "Execute a shell command on the host system and return its output. " +
        "Runs the command in a non-interactive shell and captures both stdout and stderr. " +
        "The response includes the exit code, a timed-out flag, and the full stdout/stderr output. " +
        "Commands are subject to rate limiting (default 60/min) and a configurable execution timeout. " +
        "Certain destructive patterns (e.g. `rm -rf /`, `mkfs`, `dd if=`) are always blocked. " +
        "When the server runs in sandbox mode, network tools (curl, wget), package managers, " +
        "and process-control commands are also blocked. " +
        "Sudo commands require the server to be started with ALLOW_SUDO=true. " +
        "Use this tool for running CLI commands, scripts, build tasks, inspecting the environment, " +
        "or any operation that can be expressed as a shell one-liner or pipeline.",
      inputSchema: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description:
              "The shell command to execute. Can be a single command (e.g. `ls -la`), " +
              "a pipeline (e.g. `cat file.txt | grep pattern`), or a compound expression " +
              "(e.g. `cd /tmp && ls`). The command is passed to the system shell for interpretation. " +
              "Must not be empty.",
          },
        },
        required: ["command"],
        additionalProperties: false,
      },
    };
  }

  /**
   * Execute a shell command and format the result for the MCP protocol.
   *
   * @param args - Must contain a `command` string.
   * @returns MCP content array with the execution output.
   */
  async handle(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { command } = validateArgs(execArgsSchema, args);

    const result = await this.executor.execute(command);

    const output = [
      `Exit Code: ${result.exitCode}`,
      `Timed Out: ${result.timedOut}`,
      `\n--- STDOUT ---\n${result.stdout}`,
      `\n--- STDERR ---\n${result.stderr}`,
    ].join("\n");

    return {
      content: [{ type: "text", text: output }],
    };
  }
}

export default ExecTool;
