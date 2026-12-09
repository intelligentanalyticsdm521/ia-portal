// Codex money-loop r5 (9 Dec 2026): Inbox zero has a way out; a duplicate bill is asked about before it is saved.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findDuplicateBill, duplicateBillWords } from "../src/pages/stella/StellaBillsPage.tsx";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const OPEN = { bill_id: "b1", counterparty_id: "ABC", vendor_name: "Shell", total: 120, due_date: "2026-12-23T00:00:00.000Z", status: "open" };

test("m5-1. Inbox zero says what to do next: See all bank lines / Connect a bank", () => {
  const s = rd("src/pages/stella/StellaLedgerInboxPage.tsx");
  assert.match(s, /data-inbox-see-all-lines/); assert.match(s, /data-inbox-connect-bank/);
  assert.match(s, /See all bank lines/); assert.match(s, /Connect a bank/);
  assert.match(s, /emptyAction=\{!search\.trim\(\)/);
});
test("m5-2. a duplicate is the same supplier, amount and due date on an OPEN bill", () => {
  assert.equal(findDuplicateBill([OPEN], "abc", 120, "2026-12-23")?.bill_id, "b1");
  assert.equal(findDuplicateBill([OPEN], "abc", 120.01, "2026-12-23"), null);
  assert.equal(findDuplicateBill([OPEN], "abc", 120, "2026-12-24"), null);
  assert.equal(findDuplicateBill([OPEN], "other", 120, "2026-12-23"), null);
  assert.equal(findDuplicateBill([{ ...OPEN, status: "paid" }], "abc", 120, "2026-12-23"), null);
  assert.equal(findDuplicateBill([OPEN], "abc", 120, ""), null);
});
test("m5-3. the warning reads like QuickBooks and Record the bill asks before saving", () => {
  assert.equal(duplicateBillWords("Shell", 120, "2026-12-23"), "A $120.00 Shell bill due Dec 23 is already open. Save anyway?");
  const s = rd("src/pages/stella/StellaBillsPage.tsx");
  assert.match(s, /onClick=\{saveChecked\}/); assert.match(s, /confirmLabel: "Save anyway"/);
  assert.match(s, /<ConfirmDialog ask=\{dupAsk\}/);
});
test("m5-4. How To names the duplicate warning and the Inbox zero paths", () => {
  assert.ok(rd("src/help/howto/stella-basics.ts").includes("asks Save anyway?): Go back to fix it"));
  assert.match(rd("src/help/howto/bank-inbox.ts"), /See all bank lines .* and Connect a bank/);
});
