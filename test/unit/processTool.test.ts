import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ProcessTool } from "@/tools/handlers/processTool";
import { ShellExecutor } from "@/executors/shellExecutor";

describe("ProcessTool", () => {
  let tool: ProcessTool;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    tool = new ProcessTool(executor);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("definition", () => {
    it("should return a valid tool definition", () => {
      const def = tool.definition();
      expect(def.name).toBe("listProcesses");
      expect(def.description).toBeDefined();
      expect(def.inputSchema.properties).toHaveProperty("filter");
    });
  });

  describe("handle", () => {
    it("should list processes without filter", async () => {
      const result = await tool.handle({});
      expect(result.content).toHaveLength(1);
      expect(result.content[0]?.text.length).toBeGreaterThan(0);
    });

    it("should list processes with a valid filter", async () => {
      const result = await tool.handle({ filter: "node" });
      expect(result.content).toHaveLength(1);
      // Might return results or "No processes found"
      expect(result.content[0]?.text).toBeDefined();
    });

    it("should reject invalid filter characters", async () => {
      await expect(tool.handle({ filter: "; rm -rf /" })).rejects.toThrow(/Validation error/);
    });

    it("should reject backtick injection in filter", async () => {
      await expect(tool.handle({ filter: "`whoami`" })).rejects.toThrow(/Validation error/);
    });
  });
});
