// Codex OLIVER phone r10: two explicit quote chips, booked-time chips, best-day line, "No date yet",
// Home money links on top, chase dialog first 5 rows.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const pr = await import("../src/lib/oliver/phoneRows.ts").catch(() => ({}));
const wt = await import("../src/lib/oliver/wantedTime.ts").catch(() => ({}));
const home = await import("../src/pages/command/CommandDashboard.tsx").catch(() => ({}));

test("1. two separate chips: Waiting for answer (N) and Expired (N)", () => {
  const page = rd("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(page, /\["waiting", "Waiting for answer"\], \["expired", "Expired"\]/);
  assert.match(page, /data-quotes-phone-chip/);
  assert.doesNotMatch(page, /data-quotes-sent-chip/);
});

test("2. a booked asked time says so and offers the closest open times; best-day line; No date yet", () => {
  assert.equal(pr.bookedAskLine("10:00 AM", true), "10:00 AM is booked. Closest open:");
  assert.equal(pr.bookedAskLine("10:00 AM", false), "10:00 AM is booked. No other time is open that day.");
  const d = (s) => new Date(`${s}T12:00:00`);
  assert.equal(wt.bestDayLine([d("2026-12-08")], 13), "Best day this week: Tue (13 open)");
  assert.equal(wt.bestDayLine([d("2026-12-08"), d("2026-12-10")], 13), "Best days this week: Tue, Thu (13 open each)");
  assert.equal(pr.jobStatusWord("inquiry", false), "No date yet");
  assert.equal(pr.jobStatusWord("inquiry", true), "inquiry");
  assert.equal(pr.jobStatusWord("in_progress", false), "in progress");
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /data-slot-picker-best-day-line/);
  assert.match(sp, /data-slot-picker-closest-open/);
  const board = rd("src/pages/oliver/OliverJobBoardPage.tsx");
  assert.match(board, /undated=\{!j\.scheduledDate\}/);
  assert.match(board, /"No date yet"/);
});

test("3. Reschedule times are one sideways row of chips, with Save in the pinned footer", () => {
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /"grid grid-cols-4 gap-1\.5 pb-1"\} data-slot-picker-times-row/);
  assert.match(rd("src/components/oliver/ScheduleJobModal.tsx"), /footer=\{/);
});

test("4. Home puts Overdue invoices and Who to chase on top at 390", () => {
  const l = home.phoneMoneyLinks({ overdue_invoices: 13, overdue_amount: 7534.54 }, { outstanding: 11935.45 });
  assert.deepEqual(l.map((x) => x.key), ["overdue", "chase", "quotes"]);
  assert.match(l[0].label, /^Overdue invoices: 13/);
  assert.match(l[1].href, /view=chase/);
  const src = rd("src/pages/command/CommandDashboard.tsx");
  assert.match(src, /data-home-phone-money/);
  assert.match(src, /md:hidden/);
});

test("5. the customer dialog's unpaid list shows 5 rows then Show all N on a phone", () => {
  assert.equal(pr.firstRows([1, 2, 3, 4, 5, 6, 7], false).length, 5);
  assert.equal(pr.firstRows([1, 2, 3, 4, 5, 6, 7], true).length, 7);
  assert.equal(pr.showAllLabel(7), "Show all 7");
  assert.equal(pr.showAllLabel(5), null);
  assert.match(rd("src/components/oliver/customer/CustomerModal.tsx"), /data-invoice-show-all/);
});
