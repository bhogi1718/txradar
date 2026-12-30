import type { NextRequest } from "next/server";

import { transactionsQuerySchema, type TransactionsResponse } from "@/lib/api/contracts";
import { handleError, ok, parseQuery } from "@/lib/api/response";
import { sharedCache } from "@/lib/cache";
import { getAdapter } from "@/lib/chains";
import { annotateListed, loadTokenList } from "@/lib/tokens/token-list";

/** On-chain history only grows; 5 minutes is plenty fresh for a tracker. */
const TTL_MS = 5 * 60 * 1000;
/** A page missing a list is kept only long enough to absorb a burst. */
const INCOMPLETE_TTL_MS = 15 * 1000;

type CachedResult = {
  transactions: TransactionsResponse["transactions"];
  nextCursor: string | null;
  incomplete?: TransactionsResponse["incomplete"];
  fetchedAt: string;
};

// Bounded by rows, not just pages: one page can be 1,000 rows (~700 KB).
const cache = sharedCache<CachedResult>("transactions", {
  maxEntries: 500,
  maxWeight: 100_000,
  weigh: (result) => (result as CachedResult).transactions.length,
});

const ttlFor = (result: CachedResult) => (result.incomplete ? INCOMPLETE_TTL_MS : TTL_MS);

export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams, transactionsQuerySchema);
  if (!query.ok) return query.response;

  const { chain, address, limit, cursor } = query.value;
  const key = `${chain}:${address}:${limit}:${cursor ?? ""}`;

  try {
    const { value, hit } = await cache.getOrLoad(key, ttlFor, async () => {
      const [page, list] = await Promise.all([
        getAdapter(chain).fetchTransactions(address, { limit, cursor, revalidate: 0 }),
        // Spam detection is enrichment: an unavailable list just leaves tokens "unknown".
        loadTokenList(chain).catch(() => null),
      ]);
      return {
        transactions: annotateListed(page.transactions, list),
        nextCursor: page.nextCursor,
        ...(page.incomplete && { incomplete: page.incomplete }),
        fetchedAt: new Date().toISOString(),
      };
    });

    const body: TransactionsResponse = { chain, address, ...value, cached: hit };
    return ok(body, {
      request,
      maxAge: value.incomplete ? 0 : 60,
      headers: { "x-cache": hit ? "HIT" : "MISS" },
    });
  } catch (err) {
    return handleError(err);
  }
}
