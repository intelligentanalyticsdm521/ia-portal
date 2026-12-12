// OLIVER > Invoices shows the whole business (video series batch 2, 13 Nov 2026).
//
// Prairie Edge has 2,240 invoices, 15 of them late ($4,080 on Reminders). The
// Invoices page showed 25 rows, "Paid all-time $870, 4 paid" and "Overdue $0":
// it fetched `/invoices` once (the API's first page of 25), totalled that page
// in the browser, and called an invoice late only when its status was 'sent'.
// Now the list pages on the server, the cards are `/invoices/summary`, and a
// row is late when the server says so (oliver-api lib/lateInvoices.js).
//
// MUTATION CHECK (13 Nov 2026): put the page's `rows.filter(isOverdue)` card
// back -> "the cards read the summary" RED; make isLateRow read
// `r.status === "sent"` -> "late is the server's answer" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  invoiceListQuery, invoiceSummaryQuery, normalizeInvoiceSummary, invoicePillCounts,
  invoicePageLabel, isLateRow, INVOICE_PAGE_SIZE,
} from "../src/lib/invoiceList.ts";

const page = readFileSync(new URL("../src/pages/oliver/OliverInvoicesPage.tsx", import.meta.url), "utf8");

test("the list asks for a page of 100 with the pill and the search, and the summary for the same filter", () => {
  assert.equal(INVOICE_PAGE_SIZE, 100);
  const q = new URLSearchParams(invoiceListQuery({ status: "paid", search: " INV-12 ", page: 3 }));
  assert.equal(q.get("status"), "paid");
  assert.equal(q.get("search"), "INV-12");
  assert.equal(q.get("page"), "3");
  assert.equal(q.get("per_page"), "100");
  assert.equal(invoiceSummaryQuery({ status: "", search: "" }), "");
  assert.match(page, /`\/invoices\?\$\{invoiceListQuery\(\{ status: filter, search: searchSent, page, sort \}\)\}`/);
  assert.match(page, /`\/invoices\/summary\?\$\{invoiceSummaryQuery\(\{ status: filter, search: searchSent \}\)\}`/);
});

test("the cards read the summary: 2,240 invoices, 15 late for $4,080, not the first page's totals", () => {
  const s = normalizeInvoiceSummary({
    total: 2240, counts: { paid: 2100, sent: 125, past_due: 10, partially_paid: 5 },
    paid: 196400, paid_count: 2100, outstanding: 19080, outstanding_count: 140,
    overdue: 4080, overdue_count: 15, matching: 2240,
  });
  assert.equal(s.overdue, 4080);
  assert.equal(s.overdue_count, 15);
  assert.equal(invoicePillCounts(s)[""], 2240, "All counts every invoice");
  assert.equal(invoicePageLabel(1, s.matching), `1-100 of ${(2240).toLocaleString()}`);
  assert.equal(invoicePageLabel(1, 40), null, "no pager when one page holds them");
  assert.doesNotMatch(page, /rows\.filter\(isOverdue\)/, "no card is totalled from the rows on screen");
  assert.match(page, /overdue: summary\.overdue,/);
  assert.match(page, /overdueCount: summary\.overdue_count,/);
  assert.match(page, /paid: summary\.paid,/);
  assert.match(page, /testId="invoice-pager"/); // 28 Nov 2026: drawn by the shared Pager, which sets data-testid
});

test("late is the server's answer (the one late rule), never a 'sent' status guess", () => {
  assert.equal(isLateRow({ isLate: true }), true);
  assert.equal(isLateRow({ is_late: true }), true);
  assert.equal(isLateRow({ isLate: false }), false);
  assert.equal(isLateRow({ status: "sent", dueDate: "2020-01-01" }), false, "a status and a date are not the rule");
  assert.doesNotMatch(page, /status === "sent" && (r|inv)\.(dueDate|due_date)/, "no local overdue guess on the row or the drawer");
  assert.match(page, /invoiceStatusWord\(r\.status, isLateRow\(r\)\)/);
  assert.match(page, /const overdue = isLateRow\(inv\);/);
});
