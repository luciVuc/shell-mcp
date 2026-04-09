import { Logger } from "./logger";
import { IRateLimiterConfig, IRequestRecord } from "@/types";

/**
 * Sliding-window rate limiter that tracks request counts per key.
 *
 * Each key (e.g. tool name, client ID) gets its own independent window.
 * Old entries are automatically purged every `windowMs` to avoid unbounded
 * memory growth.
 */
export class RateLimiter {
  private readonly logger: Logger;
  private readonly config: IRateLimiterConfig;
  private readonly requests: Map<string, IRequestRecord> = new Map();
  private cleanupTimer: ReturnType<typeof setInterval> | undefined;

  /**
   * @param config - Maximum requests and window duration.
   */
  constructor(config: IRateLimiterConfig) {
    this.logger = new Logger("RateLimiter");
    this.config = config;

    // Auto-cleanup expired entries to prevent memory leaks.
    this.cleanupTimer = setInterval(() => this.cleanup(), this.config.windowMs);
    // Allow the process to exit even if the timer is active.
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  /**
   * Check if a request is allowed under the rate limit
   * @param key - Identifier for the rate limit bucket (e.g., tool name, client ID)
   * @returns true if request is allowed, false if rate limited
   */
  isAllowed(key: string): boolean {
    const now = Date.now();
    const record = this.requests.get(key);

    if (!record) {
      // First request for this key
      this.requests.set(key, { count: 1, windowStart: now });
      return true;
    }

    const windowElapsed = now - record.windowStart;

    if (windowElapsed >= this.config.windowMs) {
      // Window expired, reset
      this.requests.set(key, { count: 1, windowStart: now });
      return true;
    }

    if (record.count >= this.config.maxRequests) {
      // Rate limit exceeded
      const remainingMs = this.config.windowMs - windowElapsed;
      this.logger.debug(`Rate limit exceeded for "${key}". Reset in ${remainingMs}ms`);
      return false;
    }

    // Increment count
    record.count++;
    return true;
  }

  /**
   * Check rate limit and throw if exceeded
   * @param key - Identifier for the rate limit bucket
   * @throws Error if rate limit exceeded
   */
  checkOrThrow(key: string): void {
    if (!this.isAllowed(key)) {
      const record = this.requests.get(key);
      const remainingMs = record ? this.config.windowMs - (Date.now() - record.windowStart) : 0;
      throw new Error(
        `Rate limit exceeded for "${key}". ` +
          `Maximum ${this.config.maxRequests} requests per ${this.config.windowMs / 1000}s. ` +
          `Try again in ${Math.ceil(remainingMs / 1000)}s.`
      );
    }
  }

  /**
   * Get remaining requests for a key
   */
  getRemaining(key: string): number {
    const record = this.requests.get(key);
    if (!record) {
      return this.config.maxRequests;
    }

    const windowElapsed = Date.now() - record.windowStart;
    if (windowElapsed >= this.config.windowMs) {
      return this.config.maxRequests;
    }

    return Math.max(0, this.config.maxRequests - record.count);
  }

  /**
   * Purge expired entries from the request map to prevent memory leaks.
   * Called automatically by the internal cleanup timer.
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.requests.entries()) {
      if (now - record.windowStart >= this.config.windowMs) {
        this.requests.delete(key);
      }
    }
  }

  /**
   * Stop the automatic cleanup timer. Call this during graceful shutdown
   * or in tests to avoid leaked timers.
   */
  dispose(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
  }
}

export default RateLimiter;
