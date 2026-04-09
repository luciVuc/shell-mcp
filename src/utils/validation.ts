import { z } from "zod";
import { resolve, normalize } from "path";

/** Schema for the exec tool arguments. */
export const execArgsSchema = z.object({
  command: z.string().min(1, "Command cannot be empty"),
});

/**
 * Schema for file operations that accept a path.
 * Validates that the path is non-empty and rejects null bytes.
 */
export const pathSchema = z.object({
  path: z
    .string()
    .min(1, "Path cannot be empty")
    .refine((p) => !p.includes("\0"), "Path must not contain null bytes"),
});

/**
 * Schema for write-file operations.
 * Validates both the file path and the content to write.
 */
export const writeFileSchema = z.object({
  path: z
    .string()
    .min(1, "Path cannot be empty")
    .refine((p) => !p.includes("\0"), "Path must not contain null bytes"),
  content: z.string(),
});

/** Schema for process-listing arguments with an optional safe filter. */
export const listProcessesSchema = z.object({
  filter: z
    .string()
    .regex(
      /^[a-zA-Z0-9\s._-]*$/,
      "Filter can only contain alphanumeric characters, spaces, dots, dashes, and underscores"
    )
    .max(100, "Filter cannot exceed 100 characters")
    .optional(),
});

/**
 * Validate and parse tool arguments against a Zod schema.
 *
 * @typeParam T - The inferred output type of the schema.
 * @param schema - The Zod schema to validate against.
 * @param args   - The raw arguments to validate.
 * @returns The parsed and validated arguments.
 * @throws {Error} When validation fails, with a human-readable error message.
 */
export function validateArgs<T>(schema: z.ZodSchema<T>, args: Record<string, unknown>): T {
  const result = schema.safeParse(args);
  if (!result.success) {
    const errors = result.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
    throw new Error(`Validation error: ${errors}`);
  }
  return result.data;
}

/**
 * Sensitive path prefixes that file operations are never allowed to access.
 * Prevents path-traversal attacks targeting system-critical directories.
 */
const BLOCKED_PATH_PREFIXES = ["/etc/shadow", "/etc/passwd", "/proc/", "/sys/", "/dev/"];

/** Blocked path prefixes for Windows systems. */
const BLOCKED_WINDOWS_PREFIXES = ["C:\\Windows\\System32", "C:\\Windows\\system32"];

/**
 * Validate that a file path does not traverse into restricted system directories.
 *
 * Resolves the path to an absolute form, then checks it against a blocklist of
 * sensitive system paths to prevent path-traversal attacks.
 *
 * @param filePath - The path to validate.
 * @returns The resolved absolute path.
 * @throws {Error} If the path targets a restricted system directory.
 */
export function validatePath(filePath: string): string {
  const resolved = resolve(normalize(filePath));

  // Reject null bytes (already caught by Zod but defence-in-depth)
  if (resolved.includes("\0")) {
    throw new Error("Path must not contain null bytes");
  }

  const blocked = process.platform === "win32" ? BLOCKED_WINDOWS_PREFIXES : BLOCKED_PATH_PREFIXES;

  for (const prefix of blocked) {
    if (resolved.startsWith(prefix)) {
      throw new Error(`Access denied: operations on "${prefix}" paths are not permitted`);
    }
  }

  return resolved;
}

/** Parsed type for exec tool arguments. */
export type ExecArgs = z.infer<typeof execArgsSchema>;

/** Parsed type for single-path tool arguments. */
export type PathArgs = z.infer<typeof pathSchema>;

/** Parsed type for write-file tool arguments. */
export type WriteFileArgs = z.infer<typeof writeFileSchema>;

/** Parsed type for process-listing tool arguments. */
export type ListProcessesArgs = z.infer<typeof listProcessesSchema>;
