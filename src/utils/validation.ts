import { z } from "zod";

// Schema for exec tool
export const execArgsSchema = z.object({
  command: z.string().min(1, "Command cannot be empty"),
});

// Schema for file operations
export const pathSchema = z.object({
  path: z.string().min(1, "Path cannot be empty"),
});

export const writeFileSchema = z.object({
  path: z.string().min(1, "Path cannot be empty"),
  content: z.string(),
});

// Schema for process listing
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

// Helper to validate and parse args with better error messages
export function validateArgs<T>(schema: z.ZodSchema<T>, args: Record<string, unknown>): T {
  const result = schema.safeParse(args);
  if (!result.success) {
    const errors = result.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
    throw new Error(`Validation error: ${errors}`);
  }
  return result.data;
}

export type ExecArgs = z.infer<typeof execArgsSchema>;
export type PathArgs = z.infer<typeof pathSchema>;
export type WriteFileArgs = z.infer<typeof writeFileSchema>;
export type ListProcessesArgs = z.infer<typeof listProcessesSchema>;
