// Codex OLIVER phone r11: no stale "Sent (44)" pill on a phone, Needs scheduling labels, "this week" must hold today,
// Job Board "No date yet" filter, compact Paid history in the customer window.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const pr = await import("../src/lib/oliver/phoneRows.ts").catch(() => ({}));
const wt = await import("../src/lib/oliver/wantedTime.ts").catch(() => ({}));
const d = (s) => new Date(`${s}T12:00:00`);

test("1. on a phone the Filters panel has no Sent pill beside the two chips", () => {
  const page = rd("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(page, /statusPills\.filter\(\(p\) => !\(isPhoneQ && p\.key === "sent"\)\)/);
  assert.match(page, /const isPhoneQ = useIsPhone\(\)/);
});

test("2a. Needs scheduling reads customer · job title and No date yet", () => {
  assert.equal(pr.needsSchedulingLine("Pat Lee", "Hedge trimming"), "Pat Lee · Hedge trimming");
  assert.equal(pr.needsSchedulingLine(null, ""), "Untitled job");
  const rail = rd("src/components/oliver/NeedsSchedulingRail.tsx");
  assert.match(rail, /needsSchedulingLine\(/);
  assert.match(rail, /data-needs-scheduling-nodate/);
  assert.doesNotMatch(rail, /plainCode\(j\.status\)/);
  // GET /jobs sends customerName and jobNumber (camelCase); the rail must read them.
  assert.match(rail, /j\.customer_name \|\| j\.contact_name \|\| j\.customerName/);
  assert.match(rail, /j\.job_number \|\| j\.jobNumber/);
});

test("2b. 'this week' is only the week that holds today", () => {
  const today = d("2026-12-09"); // Wednesday
  assert.equal(pr.weekWord(d("2026-12-06"), today, "Dec 6-12"), "this week");
  assert.equal(pr.weekWord(d("2026-12-13"), today, "Dec 13-19"), "Dec 13-19");
  assert.equal(wt.bestDayLine([d("2026-12-15")], 15, "Dec 13-19"), "Best day Dec 13-19: Tue (15 open)");
  assert.equal(wt.bestDayLine([d("2026-12-08")], 13), "Best day this week: Tue (13 open)");
  assert.equal(pr.relWeekPrefix(d("2026-12-13"), today), "Next week, ");
  assert.equal(pr.relWeekPrefix(d("2026-12-20"), today), "");
  assert.equal(pr.relWeekPrefix(d("2026-12-06"), today), "This week, ");
  assert.equal(pr.relWeekPrefix(d("2026-11-29"), today), "Previous week, ");
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /weekWord\(cal\.visible\[0\], today/);
});

test("2c. Job Board Filters has a No date yet option", () => {
  const b = rd("src/pages/oliver/OliverJobBoardPage.tsx");
  assert.match(b, /data-job-no-date-filter/);
  assert.match(b, /if \(noDateOnly\) list = list\.filter\(\(j\) => !j\.scheduledDate\)/);
});

test("4. the customer window's Paid history is a compact list of 3, not collapsed", () => {
  assert.equal(pr.PHONE_PAID_ROWS, 3);
  assert.equal(pr.firstRows([1, 2, 3, 4, 5], false, pr.PHONE_PAID_ROWS).length, 3);
  const m = rd("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(m, /data-invoice-paid-compact/);
  assert.match(m, /data-invoice-paid-show-all/);
});
