import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor";
import os from "os";

/**
 * MCP tool handler that returns cross-platform system information
 * including CPU, memory, disk usage, uptime, and OS details.
 */
export class SystemInfoTool {
  /** @param executor - Used for platform-specific disk-usage commands. */
  constructor(private readonly executor: ShellExecutor) {}

  /** Return the MCP tool definition for `getSystemInfo`. */
  definition(): Tool {
    return {
      name: "getSystemInfo",
      description:
        "Retrieve comprehensive system information about the host machine. " +
        "Returns a structured text report containing: OS platform, type, and release version; " +
        "CPU model, speed (MHz), and core count; total, free, and used memory with percentage; " +
        "disk usage (via `df -h` on Unix or `wmic` on Windows); system uptime in days/hours/minutes; " +
        "and the machine hostname. " +
        "This tool takes no parameters. " +
        "Use it to assess available resources, diagnose environment issues, " +
        "or gather context about the system your commands will run on.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    };
  }

  /**
   * Gather and format system information.
   *
   * @param _args - Unused; the tool takes no input parameters.
   */
  async handle(_args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const platform = os.platform();

    let output = "=== SYSTEM INFORMATION ===\n\n";

    // OS Info (cross-platform)
    output += `Platform: ${platform}\n`;
    output += `OS Type: ${os.type()}\n`;
    output += `OS Release: ${os.release()}\n`;
    output += `Architecture: ${os.arch()}\n\n`;

    // CPU Info (cross-platform using Node.js)
    const cpus = os.cpus();
    output += `CPU Cores: ${cpus.length}\n`;
    output += `CPU Model: ${cpus[0]?.model || "Unknown"}\n`;
    output += `CPU Speed: ${cpus[0]?.speed || "Unknown"} MHz\n\n`;

    // Memory Info (cross-platform using Node.js)
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    output += `Total Memory: ${(totalMem / 1024 / 1024 / 1024).toFixed(2)} GB\n`;
    output += `Free Memory: ${(freeMem / 1024 / 1024 / 1024).toFixed(2)} GB\n`;
    output += `Used Memory: ${(usedMem / 1024 / 1024 / 1024).toFixed(2)} GB\n`;
    output += `Memory Usage: ${((usedMem / totalMem) * 100).toFixed(2)}%\n\n`;

    // Disk Usage (using shell commands with platform detection)
    try {
      const diskCmd =
        platform === "win32" ? "wmic logicaldisk get size,freespace,caption" : "df -h";
      const diskResult = await this.executor.execute(diskCmd);
      if (diskResult.exitCode === 0) {
        output += `Disk Usage:\n${diskResult.stdout}\n\n`;
      }
    } catch {
      output += `Disk Usage: Unable to retrieve\n\n`;
    }

    // Uptime (cross-platform using Node.js)
    const uptimeSeconds = os.uptime();
    const days = Math.floor(uptimeSeconds / 86400);
    const hours = Math.floor((uptimeSeconds % 86400) / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    output += `Uptime: ${days}d ${hours}h ${minutes}m\n`;

    // Hostname
    output += `Hostname: ${os.hostname()}\n`;

    return {
      content: [{ type: "text", text: output }],
    };
  }
}

export default SystemInfoTool;
