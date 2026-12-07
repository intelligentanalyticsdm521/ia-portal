// Codex re-run fixes, 7 Dec 2026 (fix/codex-rerun-1207). Run: node --import ./scripts/test-ts-loader.mjs --test test/codex-rerun-1207.test.mjs
//   1 Invoices search keeps typed letters (no page swap per keystroke, debounced)
//   2 one past-due rule: a stored past_due with nothing to be late against reads "sent", never "past due"
//   3 New invoice says the due date the saved draft gets
//   4 Inbox: a line in a closed month says so, with no refused button
//   5 Close a period dialog lists what is left for the dates in its own boxes
//   6 Day Detail help above the hour grid
//   7 + Record menu closes on Escape / outside press, has Record a bill
//   8 customer window invoices are DataTable (phone cards)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { invoiceStatusWord } from "../src/lib/invoiceList.ts";
import { CLOSED_MONTH_WORDS } from "../src/pages/stella/inboxWords.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), rel), "utf8").replace(/\r\n/g, "\n");

test("1 the search box keeps what is typed", () => {
  const s = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(s, /setTimeout\(\(\) => setSearchSent\(search\), 300\)/);
  assert.match(s, /search: searchSent, page/);
  assert.match(s, /loading=\{loading && !loadedOnce\.current\}/);
});

test("2 past due means late by the one rule", () => {
  assert.equal(invoiceStatusWord("past_due", false), "sent");
  assert.equal(invoiceStatusWord("past_due", true), "overdue");
  assert.equal(invoiceStatusWord("sent", true), "overdue");
  assert.equal(invoiceStatusWord("paid", false), "paid");
  assert.match(read("src/pages/oliver/OliverInvoicesPage.tsx"), /invoiceStatusWord\(r\.status, isLateRow\(r\)\)/);
  assert.match(read("src/pages/oliver/OliverInvoicesPage.tsx"), /invoiceStatusWord\(inv\.status, overdue\)/);
  assert.match(read("src/components/oliver/customer/CustomerModal.tsx"), /invoiceStatusWord\(i\.status, isLateRow\(i\)\)/);
});

test("3 New invoice says the due date of the saved draft", () => {
  const s = read("src/pages/oliver/InvoiceCreateForm.tsx");
  assert.match(s, /dueIfSentToday/);
  assert.match(s, /if you send it today\. Leave it empty to use that/);
});

test("4 a closed-month line says so and offers no refused action", () => {
  const s = read("src/pages/stella/StellaLedgerInboxPage.tsx");
  const closed = s.indexOf("if (r.in_closed_period)");
  assert.ok(closed > 0);
  assert.ok(closed < s.indexOf("if (r.match_hint) {"), "the closed note comes before Match");
  assert.match(CLOSED_MONTH_WORDS.note("November 2026"), /^November 2026 is closed/);
  assert.match(CLOSED_MONTH_WORDS.what, /Month end/);
});

test("5 the close dialog reads what is left for its own dates", () => {
  const s = read("src/pages/stella/accounting/PeriodClosePage.tsx");
  assert.match(s, /\/ledger\/month-end\?start=\$\{form\.period_start\}&end=\$\{form\.period_end\}/);
  assert.match(s, /dialogReady\.items\.map/);
});

test("6 Day Detail says how to book above the grid", () => {
  const s = read("src/components/oliver/DaySchedulePanel.tsx");
  const help = s.indexOf("data-day-help");
  assert.ok(help > 0 && help < s.indexOf("Free: click to select"), "help sits before the hour grid");
  assert.equal((s.match(/Click a free time to select it/g) || []).length, 1);
});

test("7 the Record menu closes like the others and has Record a bill", () => {
  const s = read("src/pages/stella/StellaShell.tsx");
  assert.match(s, /e\.key === "Escape"/);
  assert.match(s, /addEventListener\("mousedown", away\)/);
  assert.doesNotMatch(s, /zIndex: 900/);
  assert.match(s, /item\("Record a bill"/);
  assert.match(read("src/pages/stella/StellaBillsPage.tsx"), /useQuickAddParam\("bill"/);
});

test("8 the customer window invoices are the base DataTable", () => {
  const s = read("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(s, /<DataTable\s+rows=\{shownInvoices\}/);
  assert.doesNotMatch(s, /<th>Invoice #<\/th><th>Status<\/th>/);
});
