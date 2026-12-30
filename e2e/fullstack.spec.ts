import { expect, test } from "@playwright/test";

import { BTC_WALLET } from "./mock-api";

/**
 * No API mocking: browser → Next → adapter → (fake) Esplora. This is the only
 * spec that sees what the server actually puts on the wire.
 */
test("a real API response reaches the wallet table", async ({ page }) => {
  // Prices would reach the public internet, so only they are stubbed.
  await page.route("**/api/price**", (route) => route.abort());
  const response = page.waitForResponse((r) => r.url().includes("/api/transactions"));

  await page.goto(`/bitcoin/${BTC_WALLET}`);

  const res = await response;
  expect(res.status()).toBe(200);
  expect((await res.json()).data.transactions.length).toBeGreaterThan(0);
  await expect(page.locator("tbody tr").first()).toBeVisible();
});
