// test/void-bill-owes-nothing.test.mjs - D-VOID-BILL-STILL-OWED (page-by-page pre-walk, third pass): Ledger &
// Reporting > Bills, a void bill's window showed "Still owed $12.00". A void bill owes nothing.
// Fix: billStillOwes() is null for a void bill; the window leaves out the Still owed figure and the list
// shows "--" in that column.
// MUTATION-TESTED: billStillOwes ignoring the void status -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { billStillOwes } from "../src/lib/billOwed.ts";

test("a void bill owes nothing; an open bill owes its balance", () => {
  assert.equal(billStillOwes({ status: "void", balance_due: 12 }), null);
  assert.equal(billStillOwes({ status: "open", balance_due: "12.00" }), 12);
  assert.equal(billStillOwes({ status: "paid", balance_due: 0 }), 0);
});
test("the Bills window and list draw still-owed through it", () => {
  const src = readFileSync(new URL("../src/pages/stella/StellaBillsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /billStillOwes\(bill\) !== null && <Fig label="Still owed"/);
  assert.match(src, /billStillOwes\(r\) === null \? "--"/);
  assert.doesNotMatch(src, /^\s*<Fig label="Still owed"/m);
});
