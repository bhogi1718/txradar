import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { buildCsp, createNonce } from "@/lib/security/csp";
import { clientKey, RateLimiter } from "@/lib/security/rate-limit";

let limiter: RateLimiter | undefined;

/** Every API call can spend upstream quota, so each client gets a budget. */
function limitApi(request: NextRequest): NextResponse {
  const { RATE_LIMIT_PER_MINUTE: limit, TRUST_PROXY_HOPS: hops } = env();
  if (limit === 0) return NextResponse.next();

  limiter ??= new RateLimiter(limit);
  const { allowed, retryAfter } = limiter.check(
    clientKey(request.headers.get("x-forwarded-for"), hops),
  );
  if (allowed) return NextResponse.next();

  return NextResponse.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please slow down.",
        retryAfter,
      },
    },
    {
      status: 429,
      headers: { "retry-after": String(retryAfter), "cache-control": "no-store" },
    },
  );
}

/**
 * Attach a per-request CSP nonce. Next reads the nonce from the request's
 * Content-Security-Policy header and stamps it on its own scripts; the
 * layout reads x-nonce for next-themes' inline theme script.
 */
function isDecodable(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return true;
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) return limitApi(request);
  // Next's router throws (500) on a malformed %-escape; it's just a bad URL.
  if (!isDecodable(pathname)) return new NextResponse("Bad Request", { status: 400 });

  const nonce = createNonce();
  const csp = buildCsp(nonce, { dev: process.env.NODE_ENV === "development" });

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    // Health checks are excluded so a probe can never be throttled.
    "/api/((?!health).*)",
    {
      // Pages only: API responses are JSON and static assets carry no scripts.
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon|apple-icon).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
