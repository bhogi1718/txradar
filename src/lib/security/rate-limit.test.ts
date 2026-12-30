import { clientKey, RateLimiter } from "./rate-limit";

describe("RateLimiter", () => {
  it("blocks past the limit and recovers in the next window", () => {
    let now = 0;
    const limiter = new RateLimiter(2, 60_000, 100, () => now);
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);
    now = 45_000;
    expect(limiter.check("a")).toEqual({ allowed: false, retryAfter: 15 });
    expect(limiter.check("b").allowed).toBe(true);
    now = 60_000;
    expect(limiter.check("a").allowed).toBe(true);
  });

  it("evicts the oldest client instead of growing without bound", () => {
    const limiter = new RateLimiter(1, 60_000, 2, () => 0);
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    expect(limiter.check("a").allowed).toBe(true);
  });
});

describe("clientKey", () => {
  it("ignores X-Forwarded-For unless a proxy is trusted", () => {
    expect(clientKey("1.1.1.1", 0)).toBe("direct");
  });

  it("takes the entry the trusted proxy appended, not the spoofable ones", () => {
    expect(clientKey("6.6.6.6, 203.0.113.9", 1)).toBe("203.0.113.9");
    expect(clientKey("6.6.6.6, 203.0.113.9, 10.0.0.1", 2)).toBe("203.0.113.9");
    expect(clientKey("203.0.113.9", 3)).toBe("direct");
  });
});
