// Codex desktop r2 + money-loop r2 (9 Dec 2026). Each test goes red when its fix is reverted.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { daysToAsk, mergeDayAnswers } from "../src/lib/oliver/slotPicker.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("scheduler: changing the day twice keeps that day's times (no second ask, no error over good data)", () => {
  const key = (d) => `${d}|60`;
  const week = ["2026-12-09", "2026-12-10"].map(key);
  let cache = {}; const inflight = new Set();
  // open: the week is asked
  let ask = daysToAsk(week, cache, inflight); assert.deepEqual(ask, week); ask.forEach((k) => inflight.add(k));
  // Thursday picked while the week is still on the way: nothing is asked twice
  assert.deepEqual(daysToAsk(week, cache, inflight), []);
  // the answers land
  cache = mergeDayAnswers(cache, [[week[0], { slots: [1, 2] }], [week[1], { slots: [3] }]]); ask.forEach((k) => inflight.delete(k));
  // Wednesday picked again, then Thursday again: still nothing to ask, both days keep their times
  assert.deepEqual(daysToAsk(week, cache, inflight), []);
  assert.deepEqual(cache[week[0]].slots, [1, 2]);
  // a late failed read never empties a day that had times
  cache = mergeDayAnswers(cache, [[week[0], "error"]]);
  assert.deepEqual(cache[week[0]].slots, [1, 2]);
  // a day that only ever failed is asked again when picked
  cache = mergeDayAnswers({}, [[week[1], "error"]]);
  assert.deepEqual(daysToAsk([week[1]], cache, inflight, true), [week[1]]);
  assert.deepEqual(daysToAsk([week[1]], cache, inflight, false), []);
});

test("scheduler: SlotPicker uses them, clears the summary on a day change and shows booked times with the why", () => {
  const s = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(s, /daysToAsk\(/); assert.match(s, /mergeDayAnswers\(/);
  assert.match(s, /void loadDays\(\[day\], true\)/);
  assert.match(s, /onPickDay=\{\(d\) => \{ if \(!typed && !compact && value && !sameDay\(d, new Date\(value\.startUtc\)\)\) onChange\(null\)/);
  assert.match(s, /taken: dayFull,/); assert.match(s, /\{dayFull \? "Full" : "Booked"\}/);
  assert.match(s, /outside your working hours/);
});

test("Home: Overdue invoices opens the unpaid filter, Draft invoices the draft filter, Active jobs the scheduled list", () => {
  const h = src("src/pages/command/CommandDashboard.tsx");
  assert.match(h, /oliver_invoices\?filter=unpaid/);
  assert.match(h, /oliver_invoices\?filter=draft/);
  assert.match(h, /oliver_job_board\?view=list&status=scheduled/);
  const i = src("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(i, /searchParams\.get\("filter"\)[\s\S]*UNPAID_PILL_STATUS/);
});

test("Quotes & Proposals: one Sent quotes button is first in the Type row", () => {
  const q = src("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(q, /data-quotes-awaiting[\s\S]{0,300}>Quotes waiting for an answer<\/button>/);
  assert.ok(q.indexOf("data-quotes-kind-filter") < q.indexOf("data-quotes-awaiting "), "Codex r6: the Type chips (All, Quotes, Proposals) sit above the status row");
});

test("Contacts: 'name added' notice opens the new customer; the list pages at 50", () => {
  const c = src("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(c, /added to your customers\./);
  assert.match(c, /data-testid="customer-saved-open"/);
  assert.match(c, /const PER_PAGE = 50;/);
});

test("quote customer search: a business matches its people and says who (matched_contact)", () => {
  const p = src("src/components/customers/CustomerLocationPicker.tsx");
  assert.match(p, /data-picker-row-type[\s\S]{0,120}pickerRowTypeLabel\(row\)/);
});

test("Invoices: only the latest read fills the list, so an Unpaid landing never shows an older All read", () => {
  const i = src("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(i, /const readSeq = useRef\(0\)/);
  assert.match(i, /if \(mine !== readSeq\.current\) return;/);
});
