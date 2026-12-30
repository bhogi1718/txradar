/**
 * Fixed-window request limiter. Process-local, like the caches: it protects
 * one server's upstream API quota. Behind several instances, rate limit at
 * the load balancer instead.
 */
export type RateLimitResult = { allowed: boolean; retryAfter: number };

type Window = { count: number; resetsAt: number };

export class RateLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(
    private readonly limit: number,
    private readonly windowMs = 60_000,
    private readonly maxClients = 10_000,
    private readonly now: () => number = Date.now,
  ) {}

  check(client: string): RateLimitResult {
    const t = this.now();
    let w = this.windows.get(client);
    if (!w || w.resetsAt <= t) {
      w = { count: 0, resetsAt: t + this.windowMs };
      this.windows.delete(client);
      this.windows.set(client, w);
      // Oldest first, so memory stays bounded even under address-spraying.
      if (this.windows.size > this.maxClients) {
        const oldest = this.windows.keys().next().value;
        if (oldest !== undefined) this.windows.delete(oldest);
      }
    }
    w.count += 1;
    return {
      allowed: w.count <= this.limit,
      retryAfter: Math.max(1, Math.ceil((w.resetsAt - t) / 1000)),
    };
  }
}

/**
 * Which client to count a request against. X-Forwarded-For is only meaningful
 * for the entries appended by proxies we run: with `trustedHops` of them, the
 * real client is that many from the right and anything further left is
 * attacker-controlled. With no trusted proxy, everyone shares one bucket.
 */
export function clientKey(forwardedFor: string | null, trustedHops: number): string {
  if (trustedHops <= 0 || !forwardedFor) return "direct";
  const chain = forwardedFor.split(",").map((s) => s.trim());
  return chain[chain.length - trustedHops] || "direct";
}
