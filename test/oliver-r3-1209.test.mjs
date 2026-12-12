// Codex rel-oliver-r3 (9 Dec 2026), branch rv/oliver-r3-1209. Each test goes red when its fix is reverted.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { daySlotsPath, fetchDayAvailability, openCountOfDay } from "../src/lib/oliver/dayAvailability.ts";
import { nearestOpenTimes } from "../src/lib/oliver/slotPicker.ts";
import { splitInvoiceGroups } from "../src/lib/oliver/customerInvoiceFilter.ts";
import { cardFor } from "../src/lib/customers/duplicateModel.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

const slot = (h, m, available = true) => { const s = new Date(2026, 11, 17, h, m); return { startUtc: s.toISOString(), endUtc: new Date(s.getTime() + 3600000).toISOString(), available }; };

test("1. one shared availability function: month counts and the dialog's week counts agree for the same week", async () => {
  const week = ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"];
  const seen = [];
  const get = async (path) => { seen.push(path); const d = path.match(/date=([\d-]+)/)[1]; const n = Number(d.slice(-2)) % 5; return { slots: Array.from({ length: 9 }, (_, i) => slot(8 + i, 0, i < n + 3)) }; };
  // the Schedule page's month counts and SlotPicker's week counts both go through these two functions
  const month = await Promise.all(week.map(async (d) => openCountOfDay(await fetchDayAvailability(get, d, 60))));
  const dialog = await Promise.all(week.map(async (d) => openCountOfDay(await fetchDayAvailability(get, new Date(`${d}T12:00:00`), 60))));
  assert.deepEqual(month, dialog);
  assert.ok(month.some((n) => n > 0));
  assert.match(daySlotsPath("2026-12-17", 60), /^\/schedule\/slots\?date=2026-12-17&duration_minutes=60&tz_offset=-?\d+$/);
  const page = src("src/pages/oliver/OliverSchedulePage.tsx"), picker = src("src/components/oliver/scheduling/SlotPicker.tsx");
  for (const s of [page, picker]) { assert.match(s, /fetchDayAvailability\(/); assert.match(s, /openCountOfDay|fetchDayAvailability/); }
  assert.doesNotMatch(page, /\/schedule\/slots\?date=/);
  assert.doesNotMatch(picker, /\/schedule\/slots\?date=/);
  assert.match(picker, /the Schedule month counts one-hour times/);
});

test("1b. a taken time offers the nearest open times on that day in one click", () => {
  const day = [slot(9, 0), slot(9, 30, false), slot(10, 0, false), slot(10, 30), slot(11, 0), slot(12, 0), slot(15, 0)];
  const asked = slot(10, 0).startUtc;
  const near = nearestOpenTimes(day, asked, 3).map((s) => new Date(s.startUtc).getHours() * 60 + new Date(s.startUtc).getMinutes());
  assert.deepEqual(near, [9 * 60, 10 * 60 + 30, 11 * 60]);
  assert.deepEqual(nearestOpenTimes([slot(10, 0, false)], asked), []);
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /data-slot-picker-nearest/); assert.match(p, /if \(booked\) \{ setAskedTaken\(k\); return; \}/);
  // the shared calendar file (pinned by hash in three repos) is left alone
  assert.doesNotMatch(src("src/components/oliver/scheduling/SchedulingCalendar.tsx"), /onTakenPick/);
});

test("2. customer window All view: Unpaid (with total) first, Paid (with total) and Drafts folded below", () => {
  const inv = (id, status, total, bal, late = 0) => ({ invoice_id: id, invoice_number: id, status, total, amount_paid: total - bal, balance_due: bal, is_owed: bal > 0 && status !== "draft", is_late: late > 0, days_late: late, created_at: "2026-12-01" });
  const rows = [inv("A", "paid", 100, 0), inv("B", "sent", 250.5, 250.5), inv("C", "draft", 80, 80), inv("D", "past_due", 100, 100, 9), inv("E", "paid", 50, 0)];
  const g = splitInvoiceGroups(rows);
  assert.deepEqual(g.unpaid.map((r) => r.invoice_id), ["D", "B"]);
  assert.deepEqual(g.paid.map((r) => r.invoice_id).sort(), ["A", "E"]);
  assert.deepEqual(g.other.map((r) => r.invoice_id), ["C"]);
  assert.equal(g.unpaidTotal, 350.5); assert.equal(g.paidTotal, 150);
  assert.equal(g.unpaid.length + g.paid.length + g.other.length, rows.length);
  const m = src("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(m, /splitInvoiceGroups\(shownInvoices\)/); assert.match(m, /data-invoice-group-toggle=/); assert.match(m, /Unpaid \(\{g\.unpaid\.length\}\)/);
  assert.match(m, /This covers only the late invoices/);
});

test("3. Who to chase: total line above the filters, table pages at 10", () => {
  const w = src("src/pages/oliver/WhoToChasePanel.tsx");
  assert.match(w, /export const CHASE_PAGE_SIZE = 10;/);
  assert.match(w, /<Pager page=\{page\} total=\{rows\.length\} perPage=\{CHASE_PAGE_SIZE\}/);
  assert.match(w, /\.slice\(\(page - 1\) \* CHASE_PAGE_SIZE, page \* CHASE_PAGE_SIZE\)/);
  assert.ok(w.indexOf("data-chase-shown") < w.indexOf("<FilterBar"), "the total line sits above the filter bar");
});

test("4. Sent quotes: newest 10, Show more, search focused", () => {
  const q = src("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(q, /export const QUOTE_PAGE = 10;/);
  assert.match(q, /rows=\{rows\.slice\(0, shown\)\}/);
  assert.match(q, /data-quotes-show-more/); assert.match(q, />Show more<\/Button>/);
  assert.match(q, /setFocusSearch\(\(n\) => n \+ 1\)/);
  assert.match(src("src/components/oliver/ui/FilterBar.tsx"), /searchRef\.current\?\.focus\(\)/);
});

test("5a. the duplicate-email box says plainly the email belongs to a contact at a business, and offers the homeowner answer", () => {
  const m = { case: "already_customer", slot: "person", kind: "person", id: 1, name: "Casey Testperson", email: "casey.testperson@example.com", business: "Example", detail: "Working contact at Example" };
  const c = cardFor(m, { product: "oliver" });
  assert.match(c.sentence, /This email belongs to Casey Testperson, a contact at Example \(a business\)\./);
  assert.equal(c.buttons[0].label, "Make Casey a homeowner customer too");
  assert.equal(c.buttons[0].id, "use");
  assert.match(c.note, /One person, both ways/);
  // a customer with no business keeps the old box
  assert.equal(cardFor({ ...m, business: null }, { product: "oliver" }).heading, "Already a customer");
});

test("5c. the quote adds the missing service address inline", () => {
  const p = src("src/components/customers/CustomerLocationPicker.tsx");
  assert.match(p, /data-testid="inline-service-address"/);
  assert.match(p, /post\(`\/api\/v1\/customers\/\$\{customer\.kind\}\/\$\{customer\.id\}\/locations`/);
  assert.match(p, /\[customerId, get, ready, siteTick\]/);
  assert.doesNotMatch(src("src/components/oliver/customer/CreatePanels.tsx"), /Cancel, open Overview and add the service address/);
});

// ---- money-loop r3 additions (9 Dec 2026) ----
import { isPastValid, shownStatus } from "../src/lib/oliver/quoteValidity.ts";
import { checkTypedTime, insideWorkingHours } from "../src/lib/oliver/typedTimeCheck.ts";

test("6. a sent quote past its valid-until day is Expired, with Extend 30 days and Mark accepted anyway", () => {
  const now = Date.parse("2026-12-09T15:00:00Z");
  assert.equal(isPastValid("sent", "2026-08-22T00:00:00Z", now), true);
  assert.equal(shownStatus("sent", "2026-08-22T00:00:00Z", now), "expired");
  assert.equal(isPastValid("sent", "2026-12-09T00:00:00Z", now), false, "valid through its whole last day");
  assert.equal(isPastValid("accepted", "2026-08-22T00:00:00Z", now), false);
  assert.equal(isPastValid("draft", "2026-08-22T00:00:00Z", now), false);
  assert.equal(shownStatus("sent", null, now), "sent");
  const q = src("src/pages/oliver/OliverQuotesPage.tsx");
  assert.match(q, /Extend \{EXTEND_QUOTE_DAYS\} days/); assert.match(q, /"Mark accepted anyway"/);
  assert.match(q, /\/extend`, \{ days: EXTEND_QUOTE_DAYS \}/);
  assert.match(src("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /STATUS_PILL\[shownStatus\(r\.status, r\.validUntil\)\]/);
});

test("7. a typed job time is checked: names the overlapping job, flags outside hours, offers the nearest open times", () => {
  const at = (h, m = 0) => new Date(2026, 11, 10, h, m).toISOString();
  const mk = (h, m, ok = true) => ({ startUtc: at(h, m), endUtc: at(h + 1, m), available: ok });
  const slots = [8, 9, 10, 11, 12, 13, 14, 15, 16].flatMap((h) => [mk(h, 0, h !== 10), mk(h, 30, h !== 9 && h !== 10)]).filter((s) => new Date(s.endUtc) <= new Date(2026, 11, 10, 17));
  const bookings = [{ startUtc: at(10), endUtc: at(11), label: "Jordan" }];
  const clash = checkTypedTime(at(10), at(11), { slots, bookings });
  assert.deepEqual(clash.problems, ["Overlaps Jordan's 10:00 AM job"]);
  assert.equal(checkTypedTime(at(13), at(14), { slots, bookings }).problems.length, 0);
  assert.equal(checkTypedTime(at(22), at(23), { slots, bookings }).problems.length, 1); assert.match(checkTypedTime(at(22), at(23), { slots, bookings }).problems[0], /^Outside working hours \(.+ to .+\)$/);
  assert.match(checkTypedTime(at(16, 30), at(17, 30), { slots, bookings }).problems[0], /^Outside working hours \(/);
  assert.equal(insideWorkingHours([], 0, 1), false);
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /data-slot-picker-typed-warning/); assert.match(p, /Book it anyway, with this warning/);
  assert.match(p, /data-slot-picker-typed-nearest/);
  assert.match(p, /if \(typedCheck && typedCheck\.problems\.length && !anyway\) \{ onChange\(null\); return; \}/);
  assert.doesNotMatch(p, /A typed time is not checked/);
});
