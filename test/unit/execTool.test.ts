import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ExecTool } from "@/tools/handlers/execTool";
import { ShellExecutor } from "@/executors/shellExecutor";

describe("ExecTool", () => {
  let tool: ExecTool;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    tool = new ExecTool(executor);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("definition", () => {
    it("should return a valid tool definition", () => {
      const def = tool.definition();
      expect(def.name).toBe("exec");
      expect(def.description).toBeDefined();
      expect(def.inputSchema.properties).toHaveProperty("command");
      expect(def.inputSchema.required).toContain("command");
    });
  });

  describe("handle", () => {
    it("should execute a command and return formatted output", async () => {
      const result = await tool.handle({ command: "echo hello" });
      expect(result.content).toHaveLength(1);
      expect(result.content[0]?.type).toBe("text");
      expect(result.content[0]?.text).toContain("Exit Code: 0");
      expect(result.content[0]?.text).toContain("hello");
    });

    it("should reject missing command argument", async () => {
      await expect(tool.handle({})).rejects.toThrow(/Validation error/);
    });

    it("should reject empty command", async () => {
      await expect(tool.handle({ command: "" })).rejects.toThrow(/Validation error/);
    });
  });
});
