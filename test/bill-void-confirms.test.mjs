// test/bill-void-confirms.test.mjs - D-BILL-VOID-NO-CONFIRM: Ledger & Reporting > Bills > a bill > "Void this bill"
// voided at once. It now opens the shared ConfirmDialog naming the bill; the void runs only from onConfirm.
// MUTATION-TESTED: button calling voidBill directly -> test 1 red; onConfirm not calling it -> test 2 red;
// wording changed -> test 2 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/stella/StellaBillsPage.tsx", import.meta.url), "utf8");
const ask = src.slice(src.indexOf("function askVoidBill"), src.indexOf("async function undoPayment"));

test("the Void this bill button asks first; it never calls the void itself", () => {
  assert.match(src, /onClick=\{askVoidBill\} disabled=\{busy\}>Void this bill/);
  assert.doesNotMatch(src, /onClick=\{voidBill\}/);
});
test("the question names the bill, supplier and total, and the void runs only from onConfirm", () => {
  assert.match(ask, /title: "Void this bill\?"/);
  assert.match(ask, /body: `Void bill \$\{bill\.bill_number \|\| "\(no number\)"\} from \$\{bill\.vendor_name \|\| "this supplier"\} for \$\{fmtMoney\(bill\.total\)\}\? It stays on record as void and no longer counts as owed\.`/);
  assert.match(ask, /confirmLabel: "Yes, void it"/);
  assert.doesNotMatch(ask, /cancelLabel/);
  assert.match(ask, /onConfirm: \(\) => \{ void voidBill\(\); \}/);
  const calls = src.match(/voidBill\(/g) || [];
  assert.equal(calls.length, 2, "one definition, one call (inside onConfirm)");
});
test("the wording is true: the server keeps the row as status void and only refuses paid bills", () => {
  const api = "../../int-oliver/routes/stellaBills.js";
  let route = null;
  try { route = readFileSync(new URL(api, import.meta.url), "utf8"); } catch { /* API repo not beside this one */ }
  if (route) {
    assert.match(route, /SET status='void'/);
    assert.match(route, /Remove its payments first/);
  }
  assert.match(src, /bill\.status !== "void" && Number\(bill\.amount_paid\) === 0/);
});
