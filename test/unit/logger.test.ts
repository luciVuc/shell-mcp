import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Logger, LogLevel } from "@/utils/logger";

describe("Logger", () => {
  let stderrSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    stderrSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    // Reset to DEBUG so all levels are visible
    Logger.setLogLevel(LogLevel.DEBUG);
  });

  afterEach(() => {
    stderrSpy.mockRestore();
  });

  it("should log debug messages when level is DEBUG", () => {
    const logger = new Logger("TestCtx");
    logger.debug("hello");
    expect(stderrSpy).toHaveBeenCalledOnce();
    expect(stderrSpy.mock.calls[0]?.[0]).toContain("[TestCtx] DEBUG: hello");
  });

  it("should log info messages", () => {
    const logger = new Logger("App");
    logger.info("started");
    expect(stderrSpy).toHaveBeenCalledOnce();
    expect(stderrSpy.mock.calls[0]?.[0]).toContain("INFO: started");
  });

  it("should log warn messages", () => {
    const logger = new Logger("App");
    logger.warn("careful");
    expect(stderrSpy).toHaveBeenCalledOnce();
    expect(stderrSpy.mock.calls[0]?.[0]).toContain("WARN: careful");
  });

  it("should log error messages", () => {
    const logger = new Logger("App");
    logger.error("failed");
    expect(stderrSpy).toHaveBeenCalledOnce();
    expect(stderrSpy.mock.calls[0]?.[0]).toContain("ERROR: failed");
  });

  it("should suppress debug when level is INFO", () => {
    Logger.setLogLevel(LogLevel.INFO);
    const logger = new Logger("App");
    logger.debug("hidden");
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("should suppress debug and info when level is WARN", () => {
    Logger.setLogLevel(LogLevel.WARN);
    const logger = new Logger("App");
    logger.debug("hidden");
    logger.info("hidden");
    expect(stderrSpy).not.toHaveBeenCalled();
    logger.warn("visible");
    expect(stderrSpy).toHaveBeenCalledOnce();
  });

  it("should only show errors when level is ERROR", () => {
    Logger.setLogLevel(LogLevel.ERROR);
    const logger = new Logger("App");
    logger.debug("no");
    logger.info("no");
    logger.warn("no");
    expect(stderrSpy).not.toHaveBeenCalled();
    logger.error("yes");
    expect(stderrSpy).toHaveBeenCalledOnce();
  });

  it("should include ISO timestamp in output", () => {
    const logger = new Logger("App");
    logger.info("time check");
    const output = stderrSpy.mock.calls[0]?.[0] as string;
    // Matches ISO 8601 pattern like [2024-01-01T00:00:00.000Z]
    expect(output).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it("should serialize data payload as JSON", () => {
    const logger = new Logger("App");
    logger.info("data test", { key: "value" });
    const output = stderrSpy.mock.calls[0]?.[0] as string;
    expect(output).toContain('"key": "value"');
  });
});
