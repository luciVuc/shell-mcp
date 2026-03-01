import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "@/executors/shellExecutor.js";
import os from "os";

export class SystemInfoTool {
  constructor(private executor: ShellExecutor) {}

  definition(): Tool {
    return {
      name: "getSystemInfo",
      description: "Get system information (CPU, memory, disk, OS)",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    };
  }

  async handle(args: Record<string, unknown>): Promise<{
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
        platform === "win32"
          ? "wmic logicaldisk get size,freespace,caption"
          : "df -h";
      const diskResult = await this.executor.execute(diskCmd);
      if (diskResult.exitCode === 0) {
        output += `Disk Usage:\n${diskResult.stdout}\n\n`;
      }
    } catch (error) {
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
