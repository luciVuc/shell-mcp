import { Logger } from "./logger.js";

export interface RateLimiterConfig {
  maxRequests: number; // Maximum requests per window
  windowMs: number; // Time window in milliseconds
}

interface RequestRecord {
  count: number;
  windowStart: number;
}

export class RateLimiter {
  private logger: Logger;
  private config: RateLimiterConfig;
  private requests: Map<string, RequestRecord> = new Map();

  constructor(config: RateLimiterConfig) {
    this.logger = new Logger("RateLimiter");
    this.config = config;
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
   * Clean up expired entries (call periodically to prevent memory leaks)
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.requests.entries()) {
      if (now - record.windowStart >= this.config.windowMs) {
        this.requests.delete(key);
      }
    }
  }
}

// Default rate limiter for command execution
// 60 commands per minute by default
export const defaultRateLimiter = new RateLimiter({
  maxRequests: 60,
  windowMs: 60 * 1000,
});

export default RateLimiter;
