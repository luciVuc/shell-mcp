import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor.js";
import { listProcessesSchema, validateArgs } from "@/utils/validation.js";

export class ProcessTool {
  constructor(private executor: ShellExecutor) {}

  definition(): Tool {
    return {
      name: "listProcesses",
      description: "List running processes, optionally filtered by name or pattern",
      inputSchema: {
        type: "object",
        properties: {
          filter: {
            type: "string",
            description:
              "Optional filter pattern (alphanumeric, spaces, dots, dashes, underscores only)",
          },
        },
        additionalProperties: false,
      },
    };
  }

  async handle(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { filter } = validateArgs(listProcessesSchema, args);
    const cmd = filter ? `ps aux | grep "${filter}" | grep -v grep` : "ps aux";
    const result = await this.executor.execute(cmd);

    // grep returns exit code 1 when no matches found - this is not an error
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
