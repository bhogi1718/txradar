import { NextRequest } from "next/server";

import { proxy } from "./proxy";

const api = () => new NextRequest("http://localhost/api/prices");

describe("proxy", () => {
  it("rate limits API calls with the standard error envelope", async () => {
    // Default budget is 240 a minute, shared when no proxy is trusted.
    for (let i = 0; i < 240; i += 1) expect(proxy(api()).status).toBe(200);
    const blocked = proxy(api());

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    await expect(blocked.json()).resolves.toMatchObject({
      error: { code: "RATE_LIMITED" },
    });
  });

  it("answers a malformed URL escape with 400, not a crash", () => {
    const res = proxy(new NextRequest("http://localhost/ethereum/%E0%A4%A"));
    expect(res.status).toBe(400);
  });

  it("still serves pages with a CSP while the API is throttled", () => {
    const page = proxy(new NextRequest("http://localhost/"));
    expect(page.status).toBe(200);
    expect(page.headers.get("content-security-policy")).toContain("nonce-");
  });
});
