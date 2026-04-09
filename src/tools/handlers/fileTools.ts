import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { readFile, writeFile, unlink, readdir, stat } from "fs/promises";
import { join } from "path";
import { pathSchema, writeFileSchema, validateArgs, validatePath } from "@/utils/validation";

/**
 * Handler for file-system tool operations: read, write, delete, and list.
 *
 * Every path is validated through {@link validatePath} before use to prevent
 * path-traversal attacks against sensitive system directories.
 */
export class FileToolHandler {
  /** Return MCP tool definitions for all file operations. */
  getDefinitions(): Tool[] {
    return [
      {
        name: "readFile",
        description:
          "Read the entire contents of a file and return it as UTF-8 text. " +
          "Use this to inspect configuration files, source code, logs, or any text-based file. " +
          "Returns the raw file content as a single text block. " +
          "Throws an error if the file does not exist or cannot be read. " +
          "Paths targeting sensitive system directories (e.g. /etc/shadow, /proc/, /dev/) are blocked.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "Absolute or relative path to the file to read. " +
                "Relative paths are resolved from the server's working directory. " +
                "Must not be empty or contain null bytes. " +
                "Examples: `/home/user/config.json`, `./src/index.ts`, `../README.md`.",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
      {
        name: "writeFile",
        description:
          "Write text content to a file, creating it if it does not exist or " +
          "overwriting it if it does. The file is written atomically as UTF-8. " +
          "Use this to create new files, update configuration, save generated code, " +
          "or persist any text data. Parent directories must already exist. " +
          "Returns a confirmation message with the resolved file path on success. " +
          "Paths targeting sensitive system directories (e.g. /etc/shadow, /proc/, /dev/) are blocked.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "Absolute or relative path to the file to write. " +
                "Relative paths are resolved from the server's working directory. " +
                "Must not be empty or contain null bytes. " +
                "Examples: `/tmp/output.txt`, `./results.json`.",
            },
            content: {
              type: "string",
              description:
                "The full text content to write to the file. " +
                "This completely replaces any existing file content. " +
                "Can be an empty string to create/truncate a file.",
            },
          },
          required: ["path", "content"],
          additionalProperties: false,
        },
      },
      {
        name: "deleteFile",
        description:
          "Permanently delete a single file from the filesystem. " +
          "This operation is irreversible. Only regular files can be deleted — " +
          "use the `exec` tool with `rmdir` for directories. " +
          "Returns a confirmation message on success. " +
          "Throws an error if the file does not exist. " +
          "Paths targeting sensitive system directories (e.g. /etc/shadow, /proc/, /dev/) are blocked.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "Absolute or relative path to the file to delete. " +
                "Relative paths are resolved from the server's working directory. " +
                "Must not be empty or contain null bytes. " +
                "Example: `/tmp/temp-file.txt`.",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
      {
        name: "listDir",
        description:
          "List the contents of a directory with metadata for each entry. " +
          "Returns a formatted table with columns: Type (d=directory, l=symlink, -=file), " +
          "Size (bytes), Modified (ISO datetime), and Name. " +
          "Use this to explore the filesystem, discover files, or verify directory structure. " +
          "Does not recurse into subdirectories — call again on child directories for deeper exploration. " +
          "Paths targeting sensitive system directories (e.g. /proc/, /sys/, /dev/) are blocked.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "Absolute or relative path to the directory to list. " +
                "Relative paths are resolved from the server's working directory. " +
                "Must not be empty or contain null bytes. " +
                "Examples: `.`, `/home/user/projects`, `./src`.",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
      },
    ];
  }

  /** Return a map of tool-name → handler function for router registration. */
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
    const safePath = validatePath(path);
    try {
      const content = await readFile(safePath, "utf-8");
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
    const safePath = validatePath(path);

    try {
      await writeFile(safePath, content, "utf-8");
      const message = "File written successfully: " + safePath;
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
    const safePath = validatePath(path);
    try {
      await unlink(safePath);
      const message = "File deleted: " + safePath;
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
    const safePath = validatePath(dirPath);

    try {
      const entries = await readdir(safePath);

      const results = await Promise.all(
        entries.map(async (entry) => {
          try {
            const fullPath = join(safePath, entry);
            const stats = await stat(fullPath);
            const type = stats.isDirectory() ? "d" : stats.isSymbolicLink() ? "l" : "-";
            const size = stats.size.toString().padStart(10);
            const mtime = stats.mtime.toISOString().slice(0, 19).replace("T", " ");
            return `${type} ${size} ${mtime} ${entry}`;
          } catch {
            return `? ${entry} (unable to stat)`;
          }
        })
      );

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
