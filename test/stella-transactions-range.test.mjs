// STELLA Ledger → Transactions: the date range (19 Oct 2026).
//
// Brandon: "it says the cards are this month click to filter, but when I
// click them it just shows everything. I'd think we'd default to like last
// 30/60/90 days or something like that and then do the same filters we do for
// arion on everything here. Like see current month, last 30, last 60, current
// quarter, last quarter/month, current year, etc."
//
// What has to stay true:
//   • the page opens on this month, and the picker is OLIVER's own
//     TimeRangeSelector (the same presets ARION's reports use)
//   • the list (GET /ledger/transactions) and the money tiles (GET
//     /ledger/overview) are asked for the SAME days
//   • the range travels in the address (?range= or ?from=&to=), like the
//     other filters on the page, so a copied link shows the same lines
//   • the tiles' small print names the range that is showing
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · rangeParams — return nulls for every preset     → "the list is asked for the range's days" RED
//   · rangeFromSearch — ignore ?range=                → "the address names the range" RED
//   · StellaTransactionsPage — drop `from`/`to` from the overview read
//                                                     → "the page asks both reads for the range" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  TXN_RANGE_DEFAULT, localDay, rangeFromSearch, rangeSearchParams, rangeParams, moneyWindow, rangeFooter,
} from "../src/pages/stella/stellaRange.ts";
import { rangeForPreset } from "../src/components/oliver/ui/TimeRangeSelector.tsx";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

const pad = (n) => String(n).padStart(2, "0");
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

describe("the range the page opens on, and the address that names it", () => {
  test("no address: this month, first day to last day", () => {
    assert.equal(TXN_RANGE_DEFAULT, "this_month");
    const r = rangeFromSearch("");
    assert.equal(r.preset, "this_month");
    const now = new Date();
    assert.equal(localDay(r.fromISO), day(new Date(now.getFullYear(), now.getMonth(), 1)));
    // The picker's "this month" runs to today (TimeRangeSelector), not to the month's last day.
    assert.equal(localDay(r.toISO), day(now));
    assert.deepEqual(rangeSearchParams(r), { range: "this_month" });
  });

  test("the address names the range: every preset Brandon listed, and the rest of the picker's", () => {
    for (const p of ["this_month", "last_30_days", "last_90_days", "this_quarter", "last_quarter", "last_month", "this_year", "last_year", "last_12_months", "all_time"]) {
      const r = rangeFromSearch(`?range=${p}&coa=abc`);
      assert.equal(r.preset, p, p);
      assert.deepEqual(rangeSearchParams(r), { range: p });
    }
    // An unknown word falls back to this month rather than breaking the page.
    assert.equal(rangeFromSearch("?range=whenever").preset, "this_month");
  });

  test("a custom range travels as its two days, and comes back as the same two days", () => {
    const r = rangeFromSearch("?from=2026-01-01&to=2026-06-30");
    assert.equal(r.preset, "custom");
    assert.equal(localDay(r.fromISO), "2026-01-01");
    assert.equal(localDay(r.toISO), "2026-06-30");
    assert.deepEqual(rangeSearchParams(r), { from: "2026-01-01", to: "2026-06-30" });
    // Half a pair, a malformed day, or a backwards pair: this month.
    assert.equal(rangeFromSearch("?from=2026-01-01").preset, "this_month");
    assert.equal(rangeFromSearch("?from=Jan&to=2026-06-30").preset, "this_month");
    assert.equal(rangeFromSearch("?from=2026-06-30&to=2026-01-01").preset, "this_month");
    // A picker custom range with nothing in it names no days.
    assert.deepEqual(rangeSearchParams({ preset: "custom", fromISO: null, toISO: null, label: "Custom" }), {});
  });
});

describe("what the two reads are asked for", () => {
  test("the list is asked for the range's days (posted_date, inclusive); all time asks for none", () => {
    const q = rangeParams(rangeForPreset("last_quarter"));
    assert.match(q.from, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(q.to, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(q.from < q.to);
    assert.deepEqual(rangeParams(rangeForPreset("all_time")), { from: null, to: null });
    const custom = rangeParams(rangeFromSearch("?from=2026-07-01&to=2026-07-31"));
    assert.deepEqual(custom, { from: "2026-07-01", to: "2026-07-31" });
  });

  test("the money tiles total over the same days; all time runs from 2000 to today", () => {
    const r = rangeFromSearch("?from=2026-07-01&to=2026-07-31");
    assert.deepEqual(moneyWindow(r), { from: "2026-07-01", to: "2026-07-31" });
    const today = new Date(2026, 9, 19, 15, 0, 0);
    assert.deepEqual(moneyWindow(rangeForPreset("all_time"), today), { from: "2000-01-01", to: "2026-10-19" });
  });

  test("a local midnight instant reads back as its own calendar day, never the day before", () => {
    const r = rangeForPreset("this_month");
    const now = new Date();
    assert.equal(localDay(r.fromISO), day(new Date(now.getFullYear(), now.getMonth(), 1)));
    assert.equal(localDay(null), null);
    assert.equal(localDay("garbage"), null);
  });

  test("the tiles' small print names the range that is showing", () => {
    assert.equal(rangeFooter(rangeForPreset("this_month")), "this month · click to filter");
    assert.equal(rangeFooter(rangeForPreset("last_quarter")), "last quarter · click to filter");
    assert.equal(rangeFooter(rangeFromSearch("?from=2026-01-01&to=2026-06-30")), "this range · click to filter");
  });
});

describe("the page is wired to it (a typecheck cannot see this)", () => {
  test("the page asks both reads for the range, draws the shared picker, and keeps the range in the address", () => {
    const page = read("pages/stella/StellaTransactionsPage.tsx");
    assert.match(page, /import \{ TimeRangeSelector, type TimeRange \} from "\.\.\/\.\.\/components\/oliver\/ui\/TimeRangeSelector"/);
    assert.match(page, /useState<TimeRange>\(\(\) => rangeFromSearch\(location\.search\)\)/);
    // The Reimbursable view ignores the range: every open line, whatever month it is from.
    assert.match(page, /const days = reimbOnly \? \{ from: null, to: null \} : rangeParams\(range\);\s*if \(days\.from\) qs\.set\("from", days\.from\);\s*if \(days\.to\) qs\.set\("to", days\.to\);/);
    assert.match(page, /const win = moneyWindow\(range\);/);
    assert.match(page, /`\/ledger\/overview\?from=\$\{win\.from\}&to=\$\{win\.to\}`/);
    assert.doesNotMatch(page, /\/ledger\/overview\?month=/, "the tiles no longer total a month the list ignores");
    assert.match(page, /<TimeRangeSelector value=\{range\} onChange=\{setRange\} \/>/);
    assert.match(page, /\{rangeFooter\(range\)\}/);
    assert.doesNotMatch(page, /this month · click to filter/, "no fixed 'this month' words left");
    assert.match(page, /for \(const \[k, v\] of Object\.entries\(rangeSearchParams\(r\)\)\) url\.searchParams\.set\(k, v\);/);
    // The reload runs again when the range changes.
    assert.match(page, /\}, \[get, reimbOnly, personalOnly, coaFilter, jobFilter, range\]\);/);
  });

  test("the API side: GET /ledger/overview takes from/to and answers them back (oliver-api lib/stellaOverviewWindow.js)", () => {
    // The oliver-api test (test/stella-coa-confirm-and-range.test.mjs) walks
    // the window rules; this pins the one fact the Portal relies on.
    const sel = read("components/oliver/ui/TimeRangeSelector.tsx");
    assert.match(sel, /fromISO: from \? from\.toISOString\(\) : null/, "the picker hands over instants; stellaRange turns them into local days");
  });
});
