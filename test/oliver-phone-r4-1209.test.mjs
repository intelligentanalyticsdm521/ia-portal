// Codex OLIVER phone r9: Sent groups + Sent chip, open-count words, one-line phone rows, state on invoice rows,
// Reschedule footer pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const qv = await import("../src/lib/oliver/quoteValidity.ts").catch(() => ({}));
const pr = await import("../src/lib/oliver/phoneRows.ts").catch(() => ({}));

test("1. Sent splits into Waiting for an answer then Expired, never answered, each with its count", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");
  const rows = [
    { status: "sent", validUntil: "2027-01-01" },
    { status: "sent", validUntil: "2027-01-05" },
    { status: "sent", validUntil: "2026-11-01" },
    { status: "accepted", validUntil: null },
  ];
  const g = qv.splitSent(rows, now);
  assert.deepEqual(g.map((x) => x.header), ["Waiting for an answer (2)", "Expired, never answered (1)"]);
  const page = rd("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(page, /data-quotes-sent-group/);
  assert.match(page, /phoneChips=/);
  assert.match(page, /data-quotes-phone-chip/);
  const fb = rd("src/components/oliver/ui/FilterBar.tsx");
  assert.match(fb, /\{phoneChips\}/);
});

test("2. the day strip count says what it counts, from the same slots as the chips", () => {
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /data-slot-picker-count-line/);
  assert.match(sp, /open start \{openCountOfDay\(dayResp\) === 1 \? "time" : "times"\}/);
});

test("3. phone rows are one line; the filter bar is pinned on top; the Reschedule footer is pinned", () => {
  assert.equal(pr.chaseOneLine("Pat Lee", "$45.00", 2, 12), "Pat Lee · $45.00 · 12 days late");
  assert.equal(pr.chaseOneLine("Pat Lee", "$45.00", 0, 0), "Pat Lee · $45.00 · not late");
  assert.match(rd("src/components/oliver/ui/DataTable.tsx"), /phoneLine\?: \(row: T\) => ReactNode/);
  assert.match(rd("src/pages/oliver/WhoToChasePanel.tsx"), /phoneLine=\{/);
  assert.match(rd("src/pages/oliver/OliverInvoicesPage.tsx"), /phoneLine=\{/);
  assert.match(rd("src/components/oliver/ui/FilterBar.tsx"), /position: "sticky", top: 0/);
  const m = rd("src/components/oliver/ScheduleJobModal.tsx");
  assert.match(m, /footer=\{/);
  assert.match(m, /confirmLabel\(isMove, emailCustomer\)/);
});

test("4. an invoice row carries its state without opening it", () => {
  assert.equal(pr.invoiceStateLine("sent", false), "Sent · unpaid");
  assert.equal(pr.invoiceStateLine("sent", true), "Overdue · unpaid");
  assert.equal(pr.invoiceStateLine("partially_paid", false), "Partially paid · unpaid");
  assert.equal(pr.invoiceStateLine("paid", false), "Paid");
  assert.equal(pr.invoiceStateLine("void", false), "Void");
  assert.match(rd("src/pages/oliver/OliverInvoicesPage.tsx"), /data-invoice-state/);
});
