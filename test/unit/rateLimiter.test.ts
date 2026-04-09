import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { RateLimiter } from "@/utils/rateLimiter";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ maxRequests: 3, windowMs: 1000 });
  });

  afterEach(() => {
    limiter.dispose();
  });

  it("should allow requests within the limit", () => {
    expect(limiter.isAllowed("key1")).toBe(true);
    expect(limiter.isAllowed("key1")).toBe(true);
    expect(limiter.isAllowed("key1")).toBe(true);
  });

  it("should deny requests exceeding the limit", () => {
    limiter.isAllowed("key1");
    limiter.isAllowed("key1");
    limiter.isAllowed("key1");
    expect(limiter.isAllowed("key1")).toBe(false);
  });

  it("should track keys independently", () => {
    limiter.isAllowed("a");
    limiter.isAllowed("a");
    limiter.isAllowed("a");
    // Key "a" is exhausted
    expect(limiter.isAllowed("a")).toBe(false);
    // Key "b" is still fresh
    expect(limiter.isAllowed("b")).toBe(true);
  });

  it("should reset after window expires", async () => {
    const shortLimiter = new RateLimiter({ maxRequests: 1, windowMs: 50 });
    try {
      shortLimiter.isAllowed("k");
      expect(shortLimiter.isAllowed("k")).toBe(false);

      // Wait for window to expire
      await new Promise((r) => setTimeout(r, 60));
      expect(shortLimiter.isAllowed("k")).toBe(true);
    } finally {
      shortLimiter.dispose();
    }
  });

  it("checkOrThrow should throw when rate limit exceeded", () => {
    limiter.isAllowed("x");
    limiter.isAllowed("x");
    limiter.isAllowed("x");
    expect(() => limiter.checkOrThrow("x")).toThrow(/Rate limit exceeded/);
  });

  it("checkOrThrow should not throw when under limit", () => {
    expect(() => limiter.checkOrThrow("x")).not.toThrow();
  });

  it("getRemaining should return correct count", () => {
    expect(limiter.getRemaining("key")).toBe(3);
    limiter.isAllowed("key");
    expect(limiter.getRemaining("key")).toBe(2);
    limiter.isAllowed("key");
    expect(limiter.getRemaining("key")).toBe(1);
    limiter.isAllowed("key");
    expect(limiter.getRemaining("key")).toBe(0);
  });

  it("getRemaining should return max for unknown keys", () => {
    expect(limiter.getRemaining("unknown")).toBe(3);
  });
});
