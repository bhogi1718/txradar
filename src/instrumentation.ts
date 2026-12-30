import type { Instrumentation } from "next";

import { env } from "@/lib/env";
import { log } from "@/lib/log";

/** Runs once at server start: fail loudly on bad config, warn on gaps. */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ETHERSCAN_API_KEY, TRUST_PROXY_HOPS, RATE_LIMIT_PER_MINUTE } = env();
  if (!ETHERSCAN_API_KEY) {
    log.warn("config.missing", {
      variable: "ETHERSCAN_API_KEY",
      effect: "Ethereum lookups will fail",
    });
  }
  log.info("server.start", {
    rateLimitPerMinute: RATE_LIMIT_PER_MINUTE,
    trustedProxyHops: TRUST_PROXY_HOPS,
  });
}

export const onRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  log.error("request.error", {
    error,
    method: request.method,
    path: context.routePath,
  });
};
