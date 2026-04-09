import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ToolRegistry } from "@/tools/toolRegistry";
import { ShellExecutor } from "@/executors/shellExecutor";

describe("ToolRegistry", () => {
  let registry: ToolRegistry;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    registry = new ToolRegistry(executor);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("getAllTools", () => {
    it("should return all registered tool definitions", () => {
      const tools = registry.getAllTools();
      expect(tools.length).toBeGreaterThanOrEqual(6);
      const names = tools.map((t) => t.name);
      expect(names).toContain("exec");
      expect(names).toContain("readFile");
      expect(names).toContain("writeFile");
      expect(names).toContain("deleteFile");
      expect(names).toContain("listDir");
      expect(names).toContain("getSystemInfo");
      expect(names).toContain("listProcesses");
    });
  });

  describe("callTool", () => {
    it("should call exec tool and return result", async () => {
      const result = await registry.callTool("exec", { command: "echo registry-test" });
      expect(result.content[0]?.text).toContain("registry-test");
    });

    it("should throw for unknown tool name", async () => {
      await expect(registry.callTool("nonexistent", {})).rejects.toThrow(/Tool not found/);
    });

    it("should propagate handler errors", async () => {
      await expect(registry.callTool("exec", {})).rejects.toThrow(/Validation error/);
    });
  });
});
