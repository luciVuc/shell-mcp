import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ShellExecutor } from "@/executors/shellExecutor";

describe("ShellExecutor", () => {
  let executor: ShellExecutor;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("command validation - always blocked", () => {
    beforeEach(() => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    });

    it("should block rm -rf /", async () => {
      await expect(executor.execute("rm -rf /")).rejects.toThrow(/Blocked dangerous command/);
    });

    it("should block rm -fr /", async () => {
      await expect(executor.execute("rm -fr /")).rejects.toThrow(/Blocked dangerous command/);
    });

    it("should block mkfs commands", async () => {
      await expect(executor.execute("mkfs.ext4 /dev/sda")).rejects.toThrow(
        /Blocked dangerous command/
      );
    });

    it("should block dd if= commands", async () => {
      await expect(executor.execute("dd if=/dev/zero of=/dev/sda")).rejects.toThrow(
        /Blocked dangerous command/
      );
    });

    it("should block writing to /dev/sda", async () => {
      await expect(executor.execute("echo x > /dev/sda")).rejects.toThrow(
        /Blocked dangerous command/
      );
    });
  });

  describe("command validation - sandbox mode", () => {
    beforeEach(() => {
      executor = new ShellExecutor({ sandboxed: true, timeout: 5000, allowSudo: false });
    });

    it("should block curl in sandbox mode", async () => {
      await expect(executor.execute("curl https://example.com")).rejects.toThrow(
        /blocked in sandbox/
      );
    });

    it("should block wget in sandbox mode", async () => {
      await expect(executor.execute("wget https://example.com")).rejects.toThrow(
        /blocked in sandbox/
      );
    });

    it("should block rm -rf in sandbox mode", async () => {
      await expect(executor.execute("rm -rf mydir")).rejects.toThrow(/blocked in sandbox/);
    });

    it("should block piping to bash in sandbox mode", async () => {
      await expect(executor.execute("echo test | bash")).rejects.toThrow(/blocked in sandbox/);
    });

    it("should block kill in sandbox mode", async () => {
      await expect(executor.execute("kill -9 1234")).rejects.toThrow(/blocked in sandbox/);
    });

    it("should block npm install in sandbox mode", async () => {
      await expect(executor.execute("npm install malware")).rejects.toThrow(/blocked in sandbox/);
    });

    it("should block ssh in sandbox mode", async () => {
      await expect(executor.execute("ssh user@host")).rejects.toThrow(/blocked in sandbox/);
    });

    it("should allow harmless commands in sandbox mode", async () => {
      const result = await executor.execute("echo hello");
      expect(result.exitCode).toBe(0);
      expect(result.stdout.trim()).toBe("hello");
    });
  });

  describe("command validation - sudo", () => {
    it("should block sudo by default", async () => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
      await expect(executor.execute("sudo ls")).rejects.toThrow(/Sudo commands are disabled/);
    });

    it("should allow sudo when ALLOW_SUDO is true", async () => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: true });
      // This actually runs -- we test a simple command that doesn't need a password
      // On CI this might fail, so we just verify it doesn't throw the "disabled" error
      try {
        await executor.execute("sudo echo test");
      } catch (e) {
        // If it fails, it should NOT be the "Sudo commands are disabled" error
        expect((e as Error).message).not.toContain("Sudo commands are disabled");
      }
    });
  });

  describe("command validation - empty commands", () => {
    beforeEach(() => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    });

    it("should reject empty command", async () => {
      await expect(executor.execute("")).rejects.toThrow(/cannot be empty/);
    });

    it("should reject whitespace-only command", async () => {
      await expect(executor.execute("   ")).rejects.toThrow(/cannot be empty/);
    });
  });

  describe("execute", () => {
    beforeEach(() => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
    });

    it("should execute a simple command", async () => {
      const result = await executor.execute("echo test");
      expect(result.exitCode).toBe(0);
      expect(result.stdout.trim()).toBe("test");
      expect(result.timedOut).toBe(false);
    });

    it("should capture stderr", async () => {
      const result = await executor.execute("echo error >&2");
      expect(result.stderr.trim()).toBe("error");
    });

    it("should return non-zero exit code for failing commands", async () => {
      const result = await executor.execute("exit 42");
      expect(result.exitCode).not.toBe(0);
    });

    it("should handle timeout", async () => {
      const shortExecutor = new ShellExecutor({
        sandboxed: false,
        timeout: 200,
        allowSudo: false,
      });
      const result = await shortExecutor.execute("sleep 10");
      expect(result.timedOut).toBe(true);
    });
  });

  describe("rate limiting", () => {
    it("should reject commands when rate limit is exceeded", async () => {
      executor = new ShellExecutor({
        sandboxed: false,
        timeout: 5000,
        allowSudo: false,
        rateLimit: { maxRequests: 2, windowMs: 60000 },
      });
      await executor.execute("echo 1");
      await executor.execute("echo 2");
      await expect(executor.execute("echo 3")).rejects.toThrow(/Rate limit exceeded/);
    });
  });

  describe("getExecutionMode", () => {
    it("should return 'unrestricted' with defaults", () => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: false });
      expect(executor.getExecutionMode()).toBe("unrestricted");
    });

    it("should return 'sandboxed' when sandboxed", () => {
      executor = new ShellExecutor({ sandboxed: true, timeout: 5000, allowSudo: false });
      expect(executor.getExecutionMode()).toBe("sandboxed");
    });

    it("should return 'sudo-enabled' when sudo is allowed", () => {
      executor = new ShellExecutor({ sandboxed: false, timeout: 5000, allowSudo: true });
      expect(executor.getExecutionMode()).toBe("sudo-enabled");
    });

    it("should return 'sandboxed, sudo-enabled' when both", () => {
      executor = new ShellExecutor({ sandboxed: true, timeout: 5000, allowSudo: true });
      expect(executor.getExecutionMode()).toBe("sandboxed, sudo-enabled");
    });
  });
});
