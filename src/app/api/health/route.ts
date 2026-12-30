import { ok } from "@/lib/api/response";
import { env } from "@/lib/env";

/** Liveness + which providers are configured. Never echoes secret values. */
// Read the environment per request, not once at build time.
export const dynamic = "force-dynamic";

export function GET() {
  const e = env();
  return ok({
    status: "ok",
    time: new Date().toISOString(),
    providers: {
      etherscan: Boolean(e.ETHERSCAN_API_KEY),
      trongrid: Boolean(e.TRONGRID_API_KEY),
      coingecko: Boolean(e.COINGECKO_API_KEY),
      // A custom URL may be private infrastructure; say only that one is set.
      esplora: e.ESPLORA_BASE_URL ? "custom" : "default",
    },
  });
}
