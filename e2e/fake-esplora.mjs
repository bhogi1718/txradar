/**
 * Stand-in for Blockstream's Esplora, so one e2e spec can drive the real API
 * routes (every other spec mocks /api in the browser).
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const rows = readFileSync(
  new URL("../src/lib/chains/__fixtures__/esplora-address-txs.json", import.meta.url),
);

createServer((req, res) => {
  const body = req.url.includes("/txs/chain/") ? "[]" : rows;
  res.writeHead(200, { "content-type": "application/json" });
  res.end(req.url === "/health" ? "ok" : body);
}).listen(Number(process.env.PORT ?? 3101), "127.0.0.1");
