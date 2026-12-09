// Rest r2 (Codex regrade, 9 Dec 2026): What IDA did reaches older entries; the Insights month stays picked across
// the Overview, Trends and Reports screens; the Income-a-month cards say what they are averaged over.
// Each test goes red when its fix is taken out (mutations run 9 Dec 2026, see the commit message).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DO_PATHS, createArgusDoApi } from "../src/lib/argusDo.ts";
import { readHistoryPage, historyQueryFor, historyFiltering, NO_IDA_HISTORY_FILTER, whenWords } from "../src/lib/idaSettings.ts";
import { kpiAverageNote, kpiPeriodNote, kpiTileName } from "../src/analytics/insightsBI.ts";
import { readStellaPeriod, saveStellaPeriod, searchWithPeriod } from "../src/lib/stellaPeriod.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

// -- 1. What IDA did ---------------------------------------------------------------------------------

test("the history address carries the cursor, the day range, Failed only and the words; with none it is the old one", () => {
  assert.equal(DO_PATHS.historyFor(), DO_PATHS.history);
  const url = DO_PATHS.historyFor({ before: "2026-11-07T00:24:42.501Z", from: "2026-11-06T06:00:00.000Z", to: "2026-11-07T06:00:00.000Z", failedOnly: true, q: " flyer " });
  const q = new URL(`http://x${url.slice(url.indexOf("/actions"))}`).searchParams;
  assert.equal(q.get("before"), "2026-11-07T00:24:42.501Z");
  assert.equal(q.get("from"), "2026-11-06T06:00:00.000Z");
  assert.equal(q.get("to"), "2026-11-07T06:00:00.000Z");
  assert.equal(q.get("status"), "failed");
  assert.equal(q.get("q"), "flyer");
});

test("the api asks with the filters it is given", async () => {
  const asked = [];
  const api = createArgusDoApi({ get: async (p) => { asked.push(p); return { data: { rows: [] } }; }, post: async () => ({}), put: async () => ({}) });
  await api.history();
  await api.history({ failedOnly: true });
  assert.ok(!asked[0].includes("status="));
  assert.ok(asked[1].includes("status=failed"));
});

test("a page of the log keeps hasMore and the cursor only when older ones are left", () => {
  const rows = [{ id: "a", at: "2026-12-09T10:00:00Z", what: "Did a thing", status: "done" }];
  assert.deepEqual(readHistoryPage({ data: { rows, hasMore: true, next: "2026-12-09T10:00:00.000Z" } }).next, "2026-12-09T10:00:00.000Z");
  const last = readHistoryPage({ data: { rows, hasMore: false, next: "2026-12-09T10:00:00.000Z" } });
  assert.equal(last.hasMore, false);
  assert.equal(last.next, null);
  assert.equal(readHistoryPage({ data: { rows } }).hasMore, false, "an older server with no paging answers one page");
});

test("From day and To day are whole days on the person's clock, To day inclusive", () => {
  const q = historyQueryFor({ ...NO_IDA_HISTORY_FILTER, from: "2026-11-06", to: "2026-11-06", failedOnly: true, text: " x " }, "2026-11-01T00:00:00.000Z");
  assert.equal(new Date(q.from).getTime(), new Date(2026, 10, 6).getTime());
  assert.equal(new Date(q.to).getTime(), new Date(2026, 10, 7).getTime());
  assert.deepEqual([q.failedOnly, q.q, q.before], [true, "x", "2026-11-01T00:00:00.000Z"]);
  assert.equal(historyQueryFor(NO_IDA_HISTORY_FILTER).from, null);
  assert.equal(historyFiltering(NO_IDA_HISTORY_FILTER), false);
  assert.equal(historyFiltering({ ...NO_IDA_HISTORY_FILTER, failedOnly: true }), true);
});

test("an entry from another year says its year", () => {
  assert.equal(whenWords("2025-11-06T15:00:00Z", new Date(2026, 11, 9)).includes("2025"), true);
  assert.equal(whenWords("2026-11-06T15:00:00Z", new Date(2026, 11, 9)).includes("2026"), false);
});

test("the page has the search, Failed only, the two days, Clear and Load older", () => {
  const src = read("src/pages/ida/IdaSettingsPage.tsx");
  for (const k of ["data-ida-history-search", "data-ida-history-status", "Failed only", "data-ida-history-from", "data-ida-history-to", "data-ida-history-clear", "data-ida-history-older", "Load older", "historyQueryFor(asked, more.next)"]) assert.ok(src.includes(k), k);
});

// -- 2. the Insights month stays picked --------------------------------------------------------------

test("a picked month and basis are kept per business and put back on a screen that opens without one", () => {
  const s = store();
  saveStellaPeriod(s, "t1", { month: "2026-11", basis: "accrual" });
  assert.deepEqual(readStellaPeriod(s, "t1"), { month: "2026-11", basis: "accrual" });
  assert.equal(readStellaPeriod(s, "t2"), null, "another business has its own");
  assert.equal(searchWithPeriod("", readStellaPeriod(s, "t1")), "month=2026-11&basis=accrual");
  assert.equal(searchWithPeriod("report=x", readStellaPeriod(s, "t1")), "report=x&month=2026-11&basis=accrual");
  assert.equal(searchWithPeriod("month=2026-10&basis=cash", readStellaPeriod(s, "t1")), null, "an address with a month wins");
  assert.equal(searchWithPeriod("", null), null);
});

test("a bad kept value is ignored", () => {
  const s = store();
  s.setItem("ida.insightsPeriod.t", JSON.stringify({ month: "garbage" }));
  assert.equal(readStellaPeriod(s, "t"), null);
  saveStellaPeriod(s, "t", { month: "2026-13", basis: "cash" });
  assert.equal(readStellaPeriod(s, "t"), null);
});

test("STELLA Insights reads and saves the period (the Overview, Trends and Reports rows open with no month)", () => {
  const src = read("src/pages/insights/ProductInsightsPages.tsx");
  const at = src.indexOf("export function StellaIAInsights");
  const body = src.slice(at, at + 2400);
  for (const k of ["readStellaPeriod(", "saveStellaPeriod(", "searchWithPeriod(", "kept?.month"]) assert.ok(body.includes(k), k);
});

// -- 3. the cards say what they average --------------------------------------------------------------

const income = { key: "income", format: "currency", area: null, unmeasured: null };
test("a monthly card over three months says it is a 3-month average; one month, a size and a forecast say nothing", () => {
  assert.equal(kpiTileName({ ...income, label: "Income" }, { range: 3 }), "Income a month");
  assert.equal(kpiAverageNote(income, { range: 3 }), "Average, last 3 months");
  assert.equal(kpiAverageNote(income, { range: 12 }), "Average, last 12 months");
  assert.equal(kpiAverageNote(income, { range: 1 }), null);
  assert.equal(kpiAverageNote({ ...income, area: { group: "intelligence" } }, { range: 3 }), null);
  assert.equal(kpiAverageNote({ ...income, unmeasured: "not connected" }, { range: 3 }), null);
});

test("the line beside the cards says what an averaged card is and where one month's numbers are", () => {
  const words = kpiPeriodNote({ range: 3 });
  assert.match(words, /average month over the last 3 months/);
  assert.match(words, /not one month's total/);
  assert.match(words, /Latest month/);
  const src = read("src/components/insights/InsightsBI.tsx");
  for (const k of ["data-bi-period-note", "kpiPeriodNote(a, ", "data-bi-kpi-note", "data-bi-kpi-average", "kpiAverageNote(k, a, "]) assert.ok(src.includes(k), k);
});
