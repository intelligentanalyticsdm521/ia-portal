// "Your subscriptions" on Settings > Plan & Pricing (Brandon, 20 Oct 2026:
// "They should be able to see their full history of subscriptions ... They
// are the same client under my agency and just have 2 subscriptions, an
// inactive one and an active one").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { longDate, money, periodLine, priceLine, sortHistory, stateWord } from "../src/lib/subscriptionHistory.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const ANNUAL = {
  subscription_id: "sub_annual", status: "active", state: "active",
  products: ["ARION Pro", "OLIVER - Pro", "SPARK - Standard 5k", "SPARK - Pro", "SPARK Leads - Essentials 50", "Build Your Brand"],
  amount_cents: 250000, net_cents: 0, currency: "usd", interval: "year",
  discount: { percent_off: 100, amount_off: null, name: "Friends & Family 100 - Life Time" },
  started_at: "2026-06-17T22:48:57.000Z", period_start: "2026-06-17T22:48:57.000Z", period_end: "2027-06-17T22:48:57.000Z", ended_at: null,
};
const MONTHLY = {
  subscription_id: "sub_monthly", status: "canceled", state: "ended", products: ["SPARK - Standard 10k", "SPARK - Pro"],
  amount_cents: 14900, net_cents: 14900, currency: "usd", interval: "month", discount: null,
  started_at: "2026-06-30T10:00:00.000Z", period_start: null, period_end: null, ended_at: "2026-07-24T00:00:00.000Z",
};

test("an active one and a cancelled one, in plain words", () => {
  assert.equal(priceLine(ANNUAL), "$0.00 a year ($2,500.00 before 100% off, Friends & Family 100 - Life Time)");
  assert.equal(periodLine(ANNUAL), "Started June 17, 2026, renews June 17, 2027");
  assert.equal(stateWord(ANNUAL.state), "Active");
  assert.equal(priceLine(MONTHLY), "$149.00 a month");
  assert.equal(periodLine(MONTHLY), "Started June 30, 2026, cancelled July 24, 2026");
  assert.equal(stateWord(MONTHLY.state), "Cancelled");
  assert.equal(periodLine({ ...ANNUAL, state: "ending" }), "Started June 17, 2026, ends June 17, 2027");
  assert.equal(periodLine({ ...MONTHLY, started_at: null }), "Cancelled July 24, 2026");
});

test("live ones first, then the newest", () => {
  assert.deepEqual(sortHistory([MONTHLY, ANNUAL]).map((r) => r.subscription_id), ["sub_annual", "sub_monthly"]);
  assert.deepEqual(sortHistory([]), []);
});

test("dates are the UTC day, money is dollars", () => {
  assert.equal(longDate("2026-07-24T00:00:00.000Z"), "July 24, 2026");
  assert.equal(longDate(null), null);
  assert.equal(money(4900, "usd"), "$49.00");
});

test("Plan & Pricing: the cards are Your products, and Your subscriptions lists every one from the billing read", () => {
  const page = read("src/pages/settings/TenantSettings.tsx");
  assert.match(page, /title="Your products"/);
  assert.match(page, /title="Your subscriptions"[\s\S]*?<SubscriptionHistoryList rows=\{data\?\.history\} loading=\{loading\} \/>/);
  const list = read("src/components/SubscriptionHistoryList.tsx");
  assert.match(list, /No subscriptions yet\./);
  const code = (t) => t.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.doesNotMatch(code(list) + code(read("src/lib/subscriptionHistory.ts")), /\btenant\b/i, "never 'tenant' on the screen");
  assert.match(read("src/lib/billingApi.ts"), /history\?: SubscriptionHistoryRow\[\];/);
});
