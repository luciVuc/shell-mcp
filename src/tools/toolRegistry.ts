import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors";
import { ExecTool, FileToolHandler, SystemInfoTool, ProcessTool } from "@/tools/handlers";
import { auditLogger } from "@/utils";

/**
 * Central registry that collects all tool definitions, routes
 * `tools/call` requests to the appropriate handler, and integrates
 * audit logging for every invocation.
 */
export class ToolRegistry {
  private readonly tools: Map<string, Tool> = new Map();
  private readonly handlers: Map<
    string,
    (args: Record<string, unknown>) => Promise<{
      content: Array<{ type: string; text: string }>;
    }>
  > = new Map();

  /** @param executor - Shared shell executor injected into tool handlers. */
  constructor(executor: ShellExecutor) {
    this.registerTools(executor);
  }

  /** Instantiate and register all built-in tools. */
  private registerTools(executor: ShellExecutor): void {
    // Exec tool
    const execTool = new ExecTool(executor);
    this.tools.set("exec", execTool.definition());
    this.handlers.set("exec", (args) => execTool.handle(args));

    // File tools
    const fileTools = new FileToolHandler();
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

  /** Return all registered tool definitions for the MCP `tools/list` response. */
  getAllTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  /**
   * Dispatch a `tools/call` request to the registered handler.
   *
   * @param name - The tool name to invoke.
   * @param args - The raw arguments forwarded to the handler.
   * @returns The MCP-formatted content array.
   * @throws {Error} If the tool name is not registered.
   */
  async callTool(
    name: string,
    args: Record<string, unknown>
  ): Promise<{ content: Array<{ type: string; text: string }> }> {
    const handler = this.handlers.get(name);
    if (!handler) {
      throw new Error(`Tool not found: ${name}`);
    }

    const startTime = Date.now();
    try {
      const result = await handler(args);

      // Log successful tool call
      await auditLogger.logToolCall(name, args, startTime, { success: true });

      return result;
    } catch (error) {
      // Log failed tool call
      const errorMessage = error instanceof Error ? error.message : String(error);
      await auditLogger.logToolCall(name, args, startTime, {
        success: false,
        error: errorMessage,
      });

      throw error;
    }
  }
}

export default ToolRegistry;
