# Contributing to Shell MCP

Thank you for considering contributing to Shell MCP! This document provides guidelines and instructions for contributing.

## Code of Conduct

- Be respectful and constructive
- Welcome newcomers and help them get started
- Focus on what is best for the community
- Show empathy towards other community members

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

- **Clear title and description**
- **Steps to reproduce** the issue
- **Expected behavior** vs actual behavior
- **Environment details** (OS, Node.js version, etc.)
- **Relevant logs** or error messages
- **Minimal reproduction** if possible

### Suggesting Enhancements

Enhancement suggestions are welcome! Please provide:

- **Clear use case** for the enhancement
- **Expected behavior** and benefits
- **Possible implementation** approach (optional)
- **Alternative solutions** you've considered

### Pull Requests

1. **Fork the repository** and create your branch from `main`
2. **Make your changes** following our coding standards
3. **Add tests** if applicable
4. **Update documentation** for any changed functionality
5. **Ensure tests pass** (`npm test`)
6. **Submit your pull request** with a clear description

## Development Setup

```bash
# Clone your fork
git clone https://github.com/luciVuc/shell-mcp.git
cd shell-mcp

# Install dependencies
npm install

# Build the project
npm run build

# Run unit tests
npm run test:unit

# Run integration tests
npm test

# Watch mode for development
npm run watch
```

## Coding Standards

### TypeScript Guidelines

- Use **strict TypeScript** (already configured)
- Prefer **explicit types** over `any`
- Use **async/await** over callbacks
- Follow **functional programming** principles where appropriate
- Add **JSDoc comments** for public APIs

### Code Style

- Use **2 spaces** for indentation
- Use **semicolons**
- Use **double quotes** for strings
- Maximum line length: **100 characters**
- Use **meaningful variable names**

### Example:

```typescript
/**
 * Executes a shell command with timeout protection
 * @param command - The shell command to execute
 * @returns Promise resolving to execution result
 */
async execute(command: string): Promise<ExecutionResult> {
  this.validateCommand(command);
  // Implementation...
}
```

## Project Structure

```
src/
├── main.ts                # Entry point, env var parsing
├── server.ts              # MCP server with multi-transport support
├── executors/             # Command execution logic
│   ├── index.ts
│   └── shellExecutor.ts
├── tools/                 # MCP tool implementations
│   ├── index.ts
│   ├── toolRegistry.ts
│   └── handlers/
│       ├── index.ts
│       ├── execTool.ts
│       ├── fileTools.ts
│       ├── systemInfoTool.ts
│       └── processTool.ts
├── types/
│   └── index.ts           # TypeScript interfaces
└── utils/                 # Shared utilities
    ├── index.ts
    ├── logger.ts           # Logging (DEBUG env var)
    ├── validation.ts       # Zod schemas, path validation
    ├── rateLimiter.ts      # Sliding-window rate limiter
    └── auditLogger.ts      # Persistent audit logging

test/
├── integration.test.ts     # Integration tests (tsx)
├── client.test.ts
├── debug.test.ts
└── unit/                   # Unit tests (vitest)
    ├── auditLogger.test.ts
    ├── execTool.test.ts
    ├── fileTools.test.ts
    ├── logger.test.ts
    ├── processTool.test.ts
    ├── rateLimiter.test.ts
    ├── server.test.ts
    ├── shellExecutor.test.ts
    ├── systemInfoTool.test.ts
    ├── toolRegistry.test.ts
    └── validation.test.ts
```

## Adding New Tools

To add a new MCP tool:

1. **Create a handler** in `src/tools/handlers/`:

```typescript
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { ShellExecutor } from "../../executors/shellExecutor.js";

export class MyNewTool {
  constructor(private executor: ShellExecutor) {}

  definition(): Tool {
    return {
      name: "myTool",
      description: "Description of what the tool does",
      inputSchema: {
        type: "object",
        properties: {
          param: {
            type: "string",
            description: "Parameter description",
          },
        },
        required: ["param"],
        additionalProperties: false,
      },
    };
  }

  async handle(args: Record<string, unknown>): Promise<{
    content: Array<{ type: string; text: string }>;
  }> {
    // Implementation
    return {
      content: [{ type: "text", text: "Result" }],
    };
  }
}
```

2. **Register the tool** in `src/tools/toolRegistry.ts`:

```typescript
import { MyNewTool } from "./handlers/myNewTool.js";

// In registerTools method:
const myTool = new MyNewTool(executor);
this.tools.set("myTool", myTool.definition());
this.handlers.set("myTool", (args) => myTool.handle(args));
```

3. **Add tests** for the new tool
4. **Update documentation** in README.md

## Testing

- Write tests for new functionality
- Add unit tests in `test/unit/` using vitest
- Ensure existing tests pass
- Test cross-platform compatibility (macOS, Linux, Windows)
- Consider edge cases and error conditions

```bash
# Run unit tests (vitest)
npm run test:unit

# Run unit tests in watch mode
npm run test:unit:watch

# Run integration tests
npm test

# Run client test
npm run test:client

# Run debug test
npm run test:debug
```

## Security Considerations

When contributing, always consider security:

- **Never trust user input** - validate and sanitize
- **Avoid shell injection** vulnerabilities
- **Document security implications** of changes
- **Follow principle of least privilege**
- **Test with malicious inputs**

See [SECURITY.md](SECURITY.md) for detailed guidelines.

## Documentation

- Update README.md for user-facing changes
- Update CLAUDE_SETUP.md if configuration changes
- Add JSDoc comments for new public APIs
- Update CHANGELOG.md with your changes

## Git Commit Messages

- Use present tense ("Add feature" not "Added feature")
- Use imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit first line to 72 characters
- Reference issues and pull requests when relevant

### Examples:

```
Add rate limiting to shell executor

Implement rate limiting to prevent command execution abuse.
Includes configurable limits and time windows.

Fixes #123
```

## Release Process

1. Update version in package.json
2. Update CHANGELOG.md
3. Create a git tag
4. Push to repository
5. Create GitHub release

## Questions?

Feel free to open an issue with the `question` label or reach out to the maintainers.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Shell MCP! 🎉
