// Codex r6 (9 Dec 2026, find-open-days-and-schedule): a job card opens THE JOB, not the customer. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("1. a job window exists: job number and title on top, the job's own panel, the customer as a separate link", () => {
  assert.ok(existsSync(new URL("../src/components/oliver/customer/JobModal.tsx", import.meta.url)));
  const m = src("src/components/oliver/customer/JobModal.tsx");
  assert.match(m, /<JobDetailPanel/);
  assert.match(m, /onOpenCustomer=/);
  assert.match(m, /<CustomerModal customerId=\{head\.contactId\}/);
  assert.doesNotMatch(m, /focusJobId/);
});

test("2. Job Board, Schedule (and its Day panel), Calendar window and Dashboard cards open the job window, never the customer's", () => {
  for (const [f, v] of [["src/pages/oliver/OliverJobBoardPage.tsx", "detailId"], ["src/pages/oliver/OliverSchedulePage.tsx", "focusJobId"],
    ["src/pages/oliver/OliverDashboardPage.tsx", "focusJobId"], ["src/components/oliver/customer/CalendarModal.tsx", "focusJobId"]]) {
    const s = src(f);
    assert.match(s, new RegExp(String.raw`<JobModal\s+jobId=\{${v}\}`), f);
    assert.doesNotMatch(s, new RegExp(String.raw`<CustomerModal[^>]*focusJobId=\{${v}\}`), f);
  }
});

test("3. an undated job leads with Schedule it; the customer name is a link", () => {
  const p = src("src/components/oliver/customer/JobDetailPanel.tsx");
  assert.match(p, /!job\.scheduledDate && job\.status !== "cancelled" && \(\s*<Button variant="primary" data-job-schedule-it onClick=\{\(\) => p\.setSchedulingOpen\(true\)\}>Schedule it/);
  assert.match(p, /data-job-customer-link onClick=\{p\.onOpenCustomer\}/);
});
