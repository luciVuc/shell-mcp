import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { readFile, writeFile, unlink, mkdir } from "fs/promises";
import { ShellExecutor } from "@/executors/shellExecutor.js";

export class FileToolHandler {
  constructor(private executor: ShellExecutor) {}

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
    const path = args.path as string;
    if (!path) {
      throw new Error("path parameter is required");
    }
    try {
      const content = await readFile(path, "utf-8");
      return {
        content: [{ type: "text", text: content }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      const message = "Failed to read file: " + err.message;
      throw new Error(message);
    }
  }

  private async writeFile(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const path = args.path as string;
    const content = args.content as string;

    if (!path) {
      throw new Error("path parameter is required");
    }
    if (content === undefined) {
      throw new Error("content parameter is required");
    }

    try {
      await writeFile(path, content, "utf-8");
      const message = "File written successfully: " + path;
      return {
        content: [{ type: "text", text: message }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      const message = "Failed to write file: " + err.message;
      throw new Error(message);
    }
  }

  private async deleteFile(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const path = args.path as string;
    if (!path) {
      throw new Error("path parameter is required");
    }
    try {
      await unlink(path);
      const message = "File deleted: " + path;
      return {
        content: [{ type: "text", text: message }],
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      const message = "Failed to delete file: " + err.message;
      throw new Error(message);
    }
  }

  private async listDir(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    const path = args.path as string;
    if (!path) {
      throw new Error("path parameter is required");
    }

    const command = 'ls -lah "' + path + '"';
    const result = await this.executor.execute(command);
    if (result.exitCode !== 0) {
      const message = "Failed to list directory: " + result.stderr;
      throw new Error(message);
    }
    return {
      content: [{ type: "text", text: result.stdout }],
    };
  }
}

export default FileToolHandler;
