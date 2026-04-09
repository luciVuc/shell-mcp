import { describe, it, expect } from "vitest";
import {
  execArgsSchema,
  pathSchema,
  writeFileSchema,
  listProcessesSchema,
  validateArgs,
  validatePath,
} from "@/utils/validation";

describe("Validation Schemas", () => {
  describe("execArgsSchema", () => {
    it("should accept a valid command", () => {
      const result = execArgsSchema.safeParse({ command: "echo hello" });
      expect(result.success).toBe(true);
    });

    it("should reject an empty command", () => {
      const result = execArgsSchema.safeParse({ command: "" });
      expect(result.success).toBe(false);
    });

    it("should reject missing command", () => {
      const result = execArgsSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe("pathSchema", () => {
    it("should accept a valid path", () => {
      const result = pathSchema.safeParse({ path: "/tmp/test.txt" });
      expect(result.success).toBe(true);
    });

    it("should reject an empty path", () => {
      const result = pathSchema.safeParse({ path: "" });
      expect(result.success).toBe(false);
    });

    it("should reject a path with null bytes", () => {
      const result = pathSchema.safeParse({ path: "/tmp/evil\0file" });
      expect(result.success).toBe(false);
    });
  });

  describe("writeFileSchema", () => {
    it("should accept valid path and content", () => {
      const result = writeFileSchema.safeParse({ path: "/tmp/out.txt", content: "data" });
      expect(result.success).toBe(true);
    });

    it("should accept empty content", () => {
      const result = writeFileSchema.safeParse({ path: "/tmp/out.txt", content: "" });
      expect(result.success).toBe(true);
    });

    it("should reject missing content", () => {
      const result = writeFileSchema.safeParse({ path: "/tmp/out.txt" });
      expect(result.success).toBe(false);
    });

    it("should reject path with null bytes", () => {
      const result = writeFileSchema.safeParse({ path: "/tmp/f\0ile", content: "x" });
      expect(result.success).toBe(false);
    });
  });

  describe("listProcessesSchema", () => {
    it("should accept no filter", () => {
      const result = listProcessesSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it("should accept a valid filter", () => {
      const result = listProcessesSchema.safeParse({ filter: "node" });
      expect(result.success).toBe(true);
    });

    it("should accept alphanumeric with dots, dashes, underscores", () => {
      const result = listProcessesSchema.safeParse({ filter: "my-app_v1.2" });
      expect(result.success).toBe(true);
    });

    it("should reject special characters that could be shell-injected", () => {
      const result = listProcessesSchema.safeParse({ filter: "; rm -rf /" });
      expect(result.success).toBe(false);
    });

    it("should reject backtick injection", () => {
      const result = listProcessesSchema.safeParse({ filter: "`whoami`" });
      expect(result.success).toBe(false);
    });

    it("should reject filters longer than 100 characters", () => {
      const result = listProcessesSchema.safeParse({ filter: "a".repeat(101) });
      expect(result.success).toBe(false);
    });
  });
});

describe("validateArgs", () => {
  it("should return parsed data on success", () => {
    const result = validateArgs(execArgsSchema, { command: "ls" });
    expect(result).toEqual({ command: "ls" });
  });

  it("should throw a descriptive error on failure", () => {
    expect(() => validateArgs(execArgsSchema, {})).toThrow(/Validation error/);
  });
});

describe("validatePath", () => {
  it("should return resolved absolute path for relative input", () => {
    const result = validatePath("./test.txt");
    expect(result).toMatch(/\/test\.txt$/);
    expect(result).not.toContain("./");
  });

  it("should block /etc/passwd", () => {
    expect(() => validatePath("/etc/passwd")).toThrow(/Access denied/);
  });

  it("should block /etc/shadow", () => {
    expect(() => validatePath("/etc/shadow")).toThrow(/Access denied/);
  });

  it("should block /proc/ paths", () => {
    expect(() => validatePath("/proc/1/cmdline")).toThrow(/Access denied/);
  });

  it("should block /sys/ paths", () => {
    expect(() => validatePath("/sys/class/net")).toThrow(/Access denied/);
  });

  it("should block /dev/ paths", () => {
    expect(() => validatePath("/dev/sda")).toThrow(/Access denied/);
  });

  it("should block path traversal to restricted dirs", () => {
    expect(() => validatePath("/tmp/../etc/passwd")).toThrow(/Access denied/);
  });

  it("should allow normal paths", () => {
    const result = validatePath("/tmp/test.txt");
    expect(result).toBe("/tmp/test.txt");
  });

  it("should reject null bytes", () => {
    expect(() => validatePath("/tmp/f\0ile")).toThrow(/null bytes/);
  });
});
