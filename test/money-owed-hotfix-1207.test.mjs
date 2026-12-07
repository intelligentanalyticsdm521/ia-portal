// 7 Dec 2026 money-loop hotfix (Codex run, Claude confirmed on DEV Summit Lawn):
//   D-CODEX-AR-COLLECTIONS-STALE      Receivables aging total read the Insights metrics, not live invoices
//   D-CODEX-WHO-TO-CHASE-UNDER250     "0 in Under $250" while $107 was overdue; the paid INV-00135 still listed
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/money-owed-hotfix-1207.test.mjs
// MUTATION CHECKS (run by hand, each went red):
//   - deepReport band count read from the left again (it.series?.[m])          -> "under $250 counts now" red
//   - withLiveReceivables keeps the metrics' oliver_overdue_invoices             -> "a failed live read drops both" red
//   - liveAgingReport keeps the metrics' last point                              -> "aging total = owed" red
//   - the hook stops calling withLiveReceivables                                 -> "hook reads live" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

// What the Insights metrics read said on DEV (before the $45 check on INV-00135).
const stale = {
  oliver_overdue_invoices: {
    id: "oliver_overdue_invoices", section: "revenue_cash.collections", label: "Overdue Invoices - Who To Chase",
    itemLabel: "Invoice", primaryLabel: "Owed", format: "currency", higherIsBetter: false,
    items: [
      { name: "INV-00135", series: [45], extra: { who: "(unknown)", days: 3, due: "2026-12-04", status: "sent" } },
      { name: "PW2-OPEN-S", series: [107], extra: { who: "Prewalk Books", days: 206, due: "2026-05-15", status: "past_due" } },
    ],
  },
  oliver_invoice_aging: {
    id: "oliver_invoice_aging", section: "revenue_cash.collections", label: "Receivables Aging",
    itemLabel: "Bucket", primaryLabel: "Outstanding", format: "currency", higherIsBetter: false,
    items: ["Current", "1-30 days", "31-60 days", "61-90 days", "90+ days"].map((name, i) => ({
      name, series: Array.from({ length: 12 }, () => [976, 1200, 45, 0, 12800][i]),
    })),
  },
};

// What GET /invoices/owed answers (live).
const owed = {
  as_of: "2026-12-07", owed: 1253.9, overdue: 682.9, invoice_count: 3,
  invoices: [
    { invoice_id: "a", invoice_number: "PW2-OPEN-S", status: "past_due", total: 107, balance_due: 107, due_date: "2026-05-15", is_late: true, days_late: 206, customer_label: "Prewalk Books" },
    { invoice_id: "b", invoice_number: "SBP-INV-1044", status: "sent", total: 575.9, balance_due: 575.9, due_date: "2026-10-27", is_late: true, days_late: 41, customer_label: "No customer on file" },
    { invoice_id: "c", invoice_number: "DEMO-INV-1078", status: "sent", total: 571, balance_due: 571, due_date: "2026-12-20", is_late: false, days_late: 0, customer_label: "Lakeside Dental (Emerson Gallagher)" },
  ],
};

test("Who to chase lists live late invoices only: the paid INV-00135 is gone, names are never blank", async () => {
  const { withLiveReceivables } = await import("../src/analytics/liveReceivables.ts");
  const d = withLiveReceivables(stale, owed);
  const names = d.oliver_overdue_invoices.items.map((i) => i.name);
  assert.deepEqual(names, ["PW2-OPEN-S", "SBP-INV-1044"]);
  assert.ok(!names.includes("INV-00135"));
  assert.ok(d.oliver_overdue_invoices.items.every((i) => String(i.extra.who).trim() && i.extra.who !== "(unknown)"));
});

test("Receivables aging total = what is owed, to the cent; earlier months kept for the trend", async () => {
  const { withLiveReceivables } = await import("../src/analytics/liveReceivables.ts");
  const d = withLiveReceivables(stale, owed);
  const items = d.oliver_invoice_aging.items;
  const now = items.reduce((s, it) => s + it.series[it.series.length - 1], 0);
  assert.equal(Math.round(now * 100) / 100, owed.owed);
  assert.equal(items[0].series.length, 12);
  assert.equal(items[0].series[0], 976, "the trend's earlier months are the metrics' own");
  assert.equal(items[2].series.at(-1), 575.9, "41 days late sits in 31-60");
  assert.equal(items[4].series.at(-1), 107, "206 days late sits in 90+");
});

test("a failed live read drops both reports rather than showing the old number", async () => {
  const { withLiveReceivables } = await import("../src/analytics/liveReceivables.ts");
  const d = withLiveReceivables({ ...stale, other: { id: "other", items: [] } }, null);
  assert.equal(d.oliver_overdue_invoices, undefined);
  assert.equal(d.oliver_invoice_aging, undefined);
  assert.ok(d.other);
});

test("under $250 counts NOW for one-point reports, with no made-up year-ago comparison", async () => {
  const { withLiveReceivables } = await import("../src/analytics/liveReceivables.ts");
  const { deriveDeepReport } = await import("../src/analytics/deepReport.ts");
  const { DEEP_CONFIGS } = await import("../src/analytics/deepConfigs.ts");
  const d = withLiveReceivables(stale, owed);
  const deep = deriveDeepReport(d.oliver_overdue_invoices, DEEP_CONFIGS.oliver_overdue_invoices);
  const under = deep.stats.find((s) => s.label === "Under $250");
  assert.equal(under?.value, "1", "PW2-OPEN-S $107 is under $250 and overdue");
  assert.equal(under?.sub, undefined);
  assert.doesNotMatch(deep.narrative, /vs a year ago/);
  assert.match(deep.narrative, /1 in Under \$250/);
});

test("the OLIVER insights read merges the live receivables (one definition of owed)", () => {
  const hook = read("src/hooks/useProductInsightsPayload.ts");
  assert.match(hook, /oliverApi\.get<OwedPayload>\("\/invoices\/owed"\)/);
  assert.match(hook, /detail = withLiveReceivables\(detail, owed\)/);
  assert.match(hook, /payload: \{ metrics, benchmarks: p\.benchmarks, detail \}/);
});
