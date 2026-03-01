import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor.js";

export class ExecTool {
  constructor(private executor: ShellExecutor) {}

  definition(): Tool {
    return {
      name: "exec",
      description:
        "Execute an arbitrary shell command and return stdout/stderr",
      inputSchema: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description: "The shell command to execute",
          },
        },
        required: ["command"],
        additionalProperties: false,
      },
    };
  }

  async handle(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const command = args.command as string;
    if (!command) {
      throw new Error("command parameter is required");
    }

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
