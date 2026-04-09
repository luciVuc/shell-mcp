import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { readFile, writeFile, unlink, readdir, stat } from "fs/promises";
import { join } from "path";
import { pathSchema, writeFileSchema, validateArgs } from "@/utils/validation.js";

export class FileToolHandler {
  getDefinitions(): Tool[] {
    return [
      {
        name: "readFile",
        description: "Read the contents of a file",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
      {
        name: "writeFile",
        description: "Write content to a file",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file",
            },
            content: {
              type: "string",
              description: "Content to write",
            },
          },
          required: ["path", "content"],
          additionalProperties: false,
        },
      },
      {
        name: "deleteFile",
        description: "Delete a file",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
      {
        name: "listDir",
        description: "List contents of a directory",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the directory",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
    ];
  }

  getHandlers(): Map<
    string,
    (args: Record<string, unknown>) => Promise<{
      content: Array<{ type: string; text: string }>;
    }>
  > {
    return new Map([
      ["readFile", (args) => this.readFile(args)],
      ["writeFile", (args) => this.writeFile(args)],
      ["deleteFile", (args) => this.deleteFile(args)],
      ["listDir", (args) => this.listDir(args)],
    ]);
  }

  private async readFile(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { path } = validateArgs(pathSchema, args);
    try {
      const content = await readFile(path, "utf-8");
      return {
        content: [{ type: "text", text: content }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      throw new Error("Failed to read file: " + err.message, { cause: error });
    }
  }

  private async writeFile(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { path, content } = validateArgs(writeFileSchema, args);

    try {
      await writeFile(path, content, "utf-8");
      const message = "File written successfully: " + path;
      return {
        content: [{ type: "text", text: message }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      throw new Error("Failed to write file: " + err.message, { cause: error });
    }
  }

  private async deleteFile(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { path } = validateArgs(pathSchema, args);
    try {
      await unlink(path);
      const message = "File deleted: " + path;
      return {
        content: [{ type: "text", text: message }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      throw new Error("Failed to delete file: " + err.message, { cause: error });
    }
  }

  private async listDir(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const { path: dirPath } = validateArgs(pathSchema, args);

    try {
      const entries = await readdir(dirPath);
      const results: string[] = [];

      for (const entry of entries) {
        try {
          const fullPath = join(dirPath, entry);
          const stats = await stat(fullPath);
          const type = stats.isDirectory() ? "d" : stats.isSymbolicLink() ? "l" : "-";
          const size = stats.size.toString().padStart(10);
          const mtime = stats.mtime.toISOString().slice(0, 19).replace("T", " ");
          results.push(`${type} ${size} ${mtime} ${entry}`);
        } catch {
          results.push(`? ${entry} (unable to stat)`);
        }
      }

      const header = "Type       Size Modified            Name";
      const output = [header, "-".repeat(60), ...results].join("\n");

      return {
        content: [{ type: "text", text: output }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      throw new Error("Failed to list directory: " + err.message, { cause: error });
    }
  }
}

export default FileToolHandler;
