import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SystemInfoTool } from "@/tools/handlers/systemInfoTool";
import { ShellExecutor } from "@/executors/shellExecutor";

describe("SystemInfoTool", () => {
  let tool: SystemInfoTool;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    tool = new SystemInfoTool(executor);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("definition", () => {
    it("should return a valid tool definition", () => {
      const def = tool.definition();
      expect(def.name).toBe("getSystemInfo");
      expect(def.description).toBeDefined();
    });
  });

  describe("handle", () => {
    it("should return system information string", async () => {
      const result = await tool.handle({});
      const text = result.content[0]?.text ?? "";
      expect(text).toContain("SYSTEM INFORMATION");
      expect(text).toContain("Platform:");
      expect(text).toContain("CPU Cores:");
      expect(text).toContain("Total Memory:");
      expect(text).toContain("Uptime:");
      expect(text).toContain("Hostname:");
    });
  });
});
