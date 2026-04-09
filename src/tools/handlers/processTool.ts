import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor";
import { listProcessesSchema, validateArgs } from "@/utils/validation";

/**
 * MCP tool handler for listing running processes.
 *
 * An optional alphanumeric filter is passed through `grep` to narrow results.
 * The filter is validated with a strict regex to prevent shell injection.
 */
export class ProcessTool {
  /** @param executor - The shell executor used to run `ps aux`. */
  constructor(private readonly executor: ShellExecutor) {}

  /** Return the MCP tool definition for `listProcesses`. */
  definition(): Tool {
    return {
      name: "listProcesses",
      description:
        "List running processes on the host system using `ps aux`, optionally filtered by name. " +
        "Without a filter, returns all running processes. " +
        "With a filter, returns only processes whose command line matches the given pattern. " +
        "Output format is standard `ps aux` columns: USER, PID, %CPU, %MEM, VSZ, RSS, TTY, STAT, START, TIME, COMMAND. " +
        "Use this to check if a service is running, find process IDs, monitor resource usage, " +
        "or verify that a background task started successfully. " +
        "If no processes match the filter, returns 'No processes found matching filter' instead of an error.",
      inputSchema: {
        type: "object",
        properties: {
          filter: {
            type: "string",
            description:
              "Optional text pattern to filter processes by name or command line. " +
              "Only alphanumeric characters, spaces, dots, dashes, and underscores are allowed " +
              "(max 100 characters). Special characters are rejected to prevent shell injection. " +
              "Examples: `node`, `python3`, `my-app`, `nginx`. " +
              "Omit this parameter to list all processes.",
          },
        },
        additionalProperties: false,
      },
    };
  }

  /**
   * List processes, optionally filtering by name.
   *
   * @param args - May contain an optional `filter` string.
   */
  async handle(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { filter } = validateArgs(listProcessesSchema, args);

    // SAFETY: filter is validated by listProcessesSchema to contain only
    // alphanumeric characters, spaces, dots, dashes, and underscores (max 100 chars).
    // This makes shell injection impossible for this interpolation.
    const cmd = filter ? `ps aux | grep "${filter}" | grep -v grep` : "ps aux";
    const result = await this.executor.execute(cmd);

    // When filtering, grep returns exit code 1 for no matches - that's expected, not an error.
    // When NOT filtering (just `ps aux`), non-zero exit indicates a real error.
    if (result.exitCode !== 0 && !filter) {
      throw new Error(`Failed to list processes: ${result.stderr}`);
    }

    return {
      content: [
        {
          type: "text",
          text: result.stdout || "No processes found matching filter",
        },
      ],
    };
  }
}

export default ProcessTool;
