import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { FileToolHandler } from "@/tools/handlers/fileTools";
import { writeFileSync, unlinkSync, mkdirSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

describe("FileToolHandler", () => {
  let handler: FileToolHandler;
  const testDir = join(tmpdir(), "shell-mcp-test-" + Date.now());
  const testFile = join(testDir, "test.txt");

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    handler = new FileToolHandler();
    mkdirSync(testDir, { recursive: true });
    writeFileSync(testFile, "hello world", "utf-8");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    try {
      unlinkSync(testFile);
    } catch {
      /* file may already be deleted */
    }
    try {
      // Clean up any written files
      const extra = join(testDir, "written.txt");
      unlinkSync(extra);
    } catch {
      /* ignore */
    }
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  });

  describe("getDefinitions", () => {
    it("should return 4 tool definitions", () => {
      const defs = handler.getDefinitions();
      expect(defs).toHaveLength(4);
      const names = defs.map((d: { name: string }) => d.name);
      expect(names).toContain("readFile");
      expect(names).toContain("writeFile");
      expect(names).toContain("deleteFile");
      expect(names).toContain("listDir");
    });
  });

  describe("getHandlers", () => {
    it("should return handlers for all 4 tools", () => {
      const handlers = handler.getHandlers();
      expect(handlers.size).toBe(4);
      expect(handlers.has("readFile")).toBe(true);
      expect(handlers.has("writeFile")).toBe(true);
      expect(handlers.has("deleteFile")).toBe(true);
      expect(handlers.has("listDir")).toBe(true);
    });
  });

  describe("readFile handler", () => {
    it("should read a file and return its content", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      const result = await readHandler({ path: testFile });
      expect(result.content[0]?.text).toBe("hello world");
    });

    it("should throw for non-existent file", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "/tmp/nonexistent-file.txt" })).rejects.toThrow(
        /Failed to read file/
      );
    });

    it("should reject empty path", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "" })).rejects.toThrow(/Validation error/);
    });
  });

  describe("writeFile handler", () => {
    it("should write content to a file", async () => {
      const writeHandler = handler.getHandlers().get("writeFile")!;
      const outFile = join(testDir, "written.txt");
      const result = await writeHandler({ path: outFile, content: "test data" });
      expect(result.content[0]?.text).toContain("File written successfully");

      // Verify by reading back
      const readHandler = handler.getHandlers().get("readFile")!;
      const readResult = await readHandler({ path: outFile });
      expect(readResult.content[0]?.text).toBe("test data");
    });
  });

  describe("deleteFile handler", () => {
    it("should delete a file", async () => {
      const deleteHandler = handler.getHandlers().get("deleteFile")!;
      const result = await deleteHandler({ path: testFile });
      expect(result.content[0]?.text).toContain("File deleted");

      // Verify it's gone
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: testFile })).rejects.toThrow(/Failed to read file/);
    });

    it("should throw for non-existent file", async () => {
      const deleteHandler = handler.getHandlers().get("deleteFile")!;
      await expect(deleteHandler({ path: "/tmp/nonexistent.txt" })).rejects.toThrow(
        /Failed to delete file/
      );
    });
  });

  describe("listDir handler", () => {
    it("should list directory contents", async () => {
      const listHandler = handler.getHandlers().get("listDir")!;
      const result = await listHandler({ path: testDir });
      expect(result.content[0]?.text).toContain("test.txt");
      expect(result.content[0]?.text).toContain("Type");
    });

    it("should throw for non-existent directory", async () => {
      const listHandler = handler.getHandlers().get("listDir")!;
      await expect(listHandler({ path: "/tmp/nonexistent-dir-xyz" })).rejects.toThrow(
        /Failed to list directory/
      );
    });
  });

  describe("path traversal protection", () => {
    it("should block access to /etc/passwd", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "/etc/passwd" })).rejects.toThrow(/Access denied/);
    });

    it("should block path traversal to /etc/shadow", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "/tmp/../etc/shadow" })).rejects.toThrow(/Access denied/);
    });

    it("should block /proc paths", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "/proc/self/environ" })).rejects.toThrow(/Access denied/);
    });

    it("should block writes to /dev/", async () => {
      const writeHandler = handler.getHandlers().get("writeFile")!;
      await expect(writeHandler({ path: "/dev/null-evil", content: "data" })).rejects.toThrow(
        /Access denied/
      );
    });

    it("should block null bytes in path", async () => {
      const readHandler = handler.getHandlers().get("readFile")!;
      await expect(readHandler({ path: "/tmp/evil\0file" })).rejects.toThrow();
    });
  });
});
