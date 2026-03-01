import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor.js";
import { ExecTool } from "@/tools/handlers/execTool.js";
import { FileToolHandler } from "@/tools/handlers/fileTools.js";
import { SystemInfoTool } from "@/tools/handlers/systemInfoTool.js";
import { ProcessTool } from "@/tools/handlers/processTool.js";

export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();
  private handlers: Map<
    string,
    (args: Record<string, unknown>) => Promise<{
      content: Array<{ type: string; text: string }>;
    }>
  > = new Map();

  constructor(executor: ShellExecutor) {
    this.registerTools(executor);
  }

  private registerTools(executor: ShellExecutor): void {
    // Exec tool
    const execTool = new ExecTool(executor);
    this.tools.set("exec", execTool.definition());
    this.handlers.set("exec", (args) => execTool.handle(args));

    // File tools
    const fileTools = new FileToolHandler(executor);
    fileTools.getDefinitions().forEach((def) => {
      this.tools.set(def.name, def);
    });
    fileTools.getHandlers().forEach((handler, name) => {
      this.handlers.set(name, (args) => handler(args));
    });

    // System info tool
    const sysInfo = new SystemInfoTool(executor);
    this.tools.set("getSystemInfo", sysInfo.definition());
    this.handlers.set("getSystemInfo", (args) => sysInfo.handle(args));

    // Process tool
    const procTool = new ProcessTool(executor);
    this.tools.set("listProcesses", procTool.definition());
    this.handlers.set("listProcesses", (args) => procTool.handle(args));
  }

  getAllTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ content: Array<{ type: string; text: string }> }> {
    const handler = this.handlers.get(name);
    if (!handler) {
      throw new Error(`Tool not found: ${name}`);
    }
    return await handler(args);
  }
}

export default ToolRegistry;
