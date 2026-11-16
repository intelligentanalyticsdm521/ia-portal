// D-REPORT-YEAR-FIRES-PER-KEYSTROKE (Brandon, 16 Nov 2026, Insights > Reports > 1099): "when I try and
// type 2025 into the dates bar it dynamically calls while I'm typing so it errors out. It needs to wait
// until I've finished typing in the filter panel". A month / date box reports 0002-11, 0020-11 and
// 0202-11 on the way to 2025-11; each one used to be a request.
//
// MUTATION CHECKS (16 Nov 2026): isCompleteYear accepting any digits -> "typing 2,20,202,2025" RED;
// change() committing without isComplete -> "a partial value never calls" RED; send() without the
// repeat guard -> "the value already on screen is not asked again" RED; filter box pointed back at
// the raw onChange -> "every typed period box in the Insights Reports pages is settled" RED. Restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSettledCommitter, isCompleteYear, isCompleteMonth, isCompleteDate, SETTLE_MS } from "../src/lib/settledInput.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function fakeTimers() {
  let now = 0, id = 0; const q = new Map();
  return {
    timers: { set: (fn, ms) => { q.set(++id, { at: now + ms, fn }); return id; }, clear: (h) => q.delete(h) },
    advance(ms) { now += ms; for (const [k, t] of [...q]) if (t.at <= now) { q.delete(k); t.fn(); } },
  };
}
function box(opts = {}) {
  const f = fakeTimers(); const sent = [];
  const c = createSettledCommitter({ isComplete: (r) => isCompleteMonth(r, { maxMonth: "2026-11" }), commit: (r) => sent.push(r), committed: "2026-11", timers: f.timers, ...opts });
  return { c, f, sent };
}

test("typing 2, 20, 202, 2025 into the year of a month box makes exactly one request, for 2025", () => {
  const { c, f, sent } = box();
  for (const v of ["0002-11", "0020-11", "0202-11", "2025-11"]) { c.change(v); f.advance(100); }
  assert.deepEqual(sent, [], "nothing while typing");
  f.advance(SETTLE_MS);
  assert.deepEqual(sent, ["2025-11"]);
});

test("a partial value never calls, even after a long pause, and never reports an error", () => {
  const { c, f, sent } = box();
  for (const v of ["0002-11", "0020-11", "0202-11", "", "2025-13", "2027-01"]) { c.change(v); f.advance(5000); assert.equal(c.flush(v), false); }
  assert.deepEqual(sent, []);
});

test("Enter or leaving the box asks at once for a complete value", () => {
  const { c, sent } = box();
  assert.equal(c.flush("2025-11"), true);
  assert.deepEqual(sent, ["2025-11"]);
});

test("a pending request is dropped when the box goes partial again", () => {
  const { c, f, sent } = box();
  c.change("2025-11"); f.advance(300); c.change("0202-11"); f.advance(5000);
  assert.deepEqual(sent, []);
});

test("the value already on screen is not asked again", () => {
  const { c, f, sent } = box();
  c.change("2026-11"); f.advance(SETTLE_MS * 2); c.flush("2026-11");
  assert.deepEqual(sent, []);
});

test("year, month and date completeness", () => {
  for (const y of ["2", "20", "202", "", "20250", "abcd", "1999"]) assert.equal(isCompleteYear(y, { max: 2026 }), false, y);
  for (const y of ["2025", 2026]) assert.equal(isCompleteYear(y, { max: 2026 }), true);
  assert.equal(isCompleteYear("2030", { max: 2026 }), false);
  assert.equal(isCompleteMonth("2025-02"), true);
  assert.equal(isCompleteMonth("0002-02"), false);
  assert.equal(isCompleteMonth("2026-12", { maxMonth: "2026-11" }), false);
  assert.equal(isCompleteDate("2025-02-28"), true);
  assert.equal(isCompleteDate("2025-02-30"), false);
  assert.equal(isCompleteDate("0202-02-02"), false);
});

test("every typed period box in the Insights Reports pages is settled, not per keystroke", () => {
  const pages = read("src/pages/insights/ProductInsightsPages.tsx");
  assert.match(pages, /useSettledInput\(month,/);
  assert.match(pages, /\{\.\.\.monthProps\}/);
  assert.doesNotMatch(pages, /type="month"[^>]*onChange/);
  const overview = read("src/pages/stella/StellaOverviewPage.tsx");
  assert.match(overview, /useSettledInput\(month, setMonth/);
  // No other typed date / number / month box lives in the Insights Reports pages of any product.
  for (const f of ["src/components/insights/InsightsBI.tsx", "src/components/insights/InsightsPage.tsx", "src/components/insights/ReportGroupModal.tsx", "src/components/insights/InsightsReportsCatalog.tsx", "src/pages/stella/StellaReportActions.tsx"]) {
    assert.doesNotMatch(read(f), /type="(date|month|number)"/, f);
  }
});
