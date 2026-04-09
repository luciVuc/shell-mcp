import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AuditLogger } from "@/utils/auditLogger";
import * as fs from "fs/promises";

vi.mock("fs/promises", () => ({
  appendFile: vi.fn().mockResolvedValue(undefined),
  mkdir: vi.fn().mockResolvedValue(undefined),
}));

describe("AuditLogger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("when disabled", () => {
    it("should not write to disk", async () => {
      const logger = new AuditLogger({ enabled: false });
      await logger.log({
        timestamp: new Date().toISOString(),
        tool: "exec",
        args: { command: "ls" },
        result: "success",
      });
      expect(fs.appendFile).not.toHaveBeenCalled();
    });
  });

  describe("when enabled", () => {
    it("should create directory and write log entry", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test-audit/audit.log",
      });
      await logger.log({
        timestamp: "2024-01-01T00:00:00.000Z",
        tool: "exec",
        args: { command: "ls" },
        result: "success",
      });
      expect(fs.mkdir).toHaveBeenCalledWith("/tmp/test-audit", { recursive: true });
      expect(fs.appendFile).toHaveBeenCalledOnce();
      const written = (fs.appendFile as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as string;
      expect(written).toContain('"tool":"exec"');
      expect(written).toContain('"pid":');
      expect(written).toMatch(/\n$/);
    });

    it("should cache directory creation after first log", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test-audit/audit.log",
      });
      await logger.log({
        timestamp: "2024-01-01T00:00:00.000Z",
        tool: "a",
        args: {},
        result: "success",
      });
      await logger.log({
        timestamp: "2024-01-01T00:00:01.000Z",
        tool: "b",
        args: {},
        result: "success",
      });
      // mkdir should only be called once
      expect(fs.mkdir).toHaveBeenCalledOnce();
      expect(fs.appendFile).toHaveBeenCalledTimes(2);
    });
  });

  describe("logToolCall", () => {
    it("should build entry with duration", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test/audit.log",
      });
      const start = Date.now() - 100;
      await logger.logToolCall("exec", { command: "echo" }, start, { success: true });
      const written = (fs.appendFile as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as string;
      const parsed = JSON.parse(written) as Record<string, unknown>;
      expect(parsed["tool"]).toBe("exec");
      expect(parsed["result"]).toBe("success");
      expect(typeof parsed["duration"]).toBe("number");
      expect((parsed["duration"] as number) >= 100).toBe(true);
    });

    it("should record error for failed calls", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test/audit.log",
      });
      await logger.logToolCall("exec", { command: "bad" }, Date.now(), {
        success: false,
        error: "Something broke",
        exitCode: 1,
      });
      const written = (fs.appendFile as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as string;
      const parsed = JSON.parse(written) as Record<string, unknown>;
      expect(parsed["result"]).toBe("error");
      expect(parsed["error"]).toBe("Something broke");
      expect(parsed["exitCode"]).toBe(1);
    });
  });

  describe("sanitizeArgs (via logToolCall)", () => {
    it("should redact sensitive keys", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test/audit.log",
      });
      await logger.logToolCall(
        "exec",
        { command: "ls", password: "secret123", apiToken: "abc" },
        Date.now(),
        { success: true }
      );
      const written = (fs.appendFile as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as string;
      const parsed = JSON.parse(written) as Record<string, { args: Record<string, string> }>;
      const args = (parsed as unknown as { args: Record<string, string> }).args;
      expect(args["password"]).toBe("[REDACTED]");
      expect(args["apiToken"]).toBe("[REDACTED]");
      expect(args["command"]).toBe("ls");
    });

    it("should truncate very long string values", async () => {
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test/audit.log",
      });
      const longContent = "x".repeat(2000);
      await logger.logToolCall("writeFile", { content: longContent }, Date.now(), {
        success: true,
      });
      const written = (fs.appendFile as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as string;
      const parsed = JSON.parse(written) as { args: Record<string, string> };
      expect(parsed.args["content"]?.length).toBeLessThan(2000);
      expect(parsed.args["content"]).toContain("[truncated]");
    });
  });

  describe("isEnabled", () => {
    it("should return true when enabled", () => {
      const logger = new AuditLogger({ enabled: true });
      expect(logger.isEnabled()).toBe(true);
    });

    it("should return false when disabled", () => {
      const logger = new AuditLogger({ enabled: false });
      expect(logger.isEnabled()).toBe(false);
    });
  });

  describe("error handling", () => {
    it("should not throw when appendFile fails", async () => {
      (fs.appendFile as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("disk full"));
      const stderrSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const logger = new AuditLogger({
        enabled: true,
        logPath: "/tmp/test/audit.log",
      });
      // Should not throw
      await logger.log({
        timestamp: new Date().toISOString(),
        tool: "exec",
        args: {},
        result: "success",
      });
      expect(stderrSpy).toHaveBeenCalledWith(
        expect.stringContaining("[AuditLogger]"),
        expect.any(Error)
      );
      stderrSpy.mockRestore();
    });
  });
});
