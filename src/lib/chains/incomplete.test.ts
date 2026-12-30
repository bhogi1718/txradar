import { createEthereumAdapter } from "./ethereum";
import { createTronAdapter, decodeTronCursor } from "./tron";

const ETH = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";
const TRX = "TDU9XChzYjzgR6tuS27Wtgbu45kYyWFEYy";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe("partial pages", () => {
  it("flags a Tron page whose token list failed and keeps it retryable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) =>
        String(input).includes("/trc20")
          ? json({}, 429)
          : json({ success: true, data: [], meta: {} }),
      ),
    );
    const page = await createTronAdapter(undefined, {
      spacingMs: 0,
    }).fetchTransactions(TRX);

    expect(page.incomplete).toEqual(["tokens"]);
    // "" = retry the newest token page; null would mean there's nothing more.
    expect(decodeTronCursor(page.nextCursor!)).toEqual({ native: null, trc20: "" });
  });

  it("names every Ethereum list that failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) =>
        String(input).includes("action=txlist&")
          ? json({ status: "0", message: "No transactions found", result: [] })
          : json({}, 500),
      ),
    );
    const page = await createEthereumAdapter("KEY").fetchTransactions(ETH);

    expect(page.incomplete).toEqual(["tokens", "internal"]);
  });
});
