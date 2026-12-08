// Codex re-run fixes, 7 Dec 2026 (hotfix/codex-rerun-1207, the live subset). Run: node --import ./scripts/test-ts-loader.mjs --test test/codex-rerun-1207.test.mjs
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
});

test("3 New invoice says the due date of the saved draft", () => {
  const s = read("src/pages/oliver/InvoiceCreateForm.tsx");
  assert.match(s, /dueIfSentToday/);
  assert.match(s, /if you send it today\. Leave it empty to use that/);
});

test("7 the Record menu closes like the others and has Record a bill", () => {
  const s = read("src/pages/stella/StellaShell.tsx");
  assert.match(s, /e\.key === "Escape"/);
  assert.match(s, /addEventListener\("mousedown", away\)/);
  assert.doesNotMatch(s, /zIndex: 900/);
  assert.match(s, /item\("Record a bill"/);
  assert.match(read("src/pages/stella/StellaBillsPage.tsx"), /useQuickAddParam\("bill"/);
});

