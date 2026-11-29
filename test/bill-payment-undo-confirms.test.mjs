// test/bill-payment-undo-confirms.test.mjs - D-BILL-PAYMENT-UNDO-NO-CONFIRM (live since September): Ledger &
// Reporting > Bills > a bill > Payments > undo deleted the payment at once. It now opens the shared ConfirmDialog
// naming the payment; the delete runs only from that dialog's onConfirm.
// MUTATION-TESTED: undo button calling undoPayment directly -> test 1 red; onConfirm not calling it -> test 2 red;
// dialog not rendered -> test 3 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/stella/StellaBillsPage.tsx", import.meta.url), "utf8");

test("the undo button asks first; it never calls the delete itself", () => {
  assert.match(src, /onClick=\{\(\) => askUndoPayment\(p\)\}/);
  assert.doesNotMatch(src, /onClick=\{\(\) => undoPayment\(/);
});
test("the question names the amount, supplier and day, and uses the shared wording", () => {
  assert.match(src, /title: "Undo this payment\?"/);
  assert.match(src, /body: `Undo the \$\{fmtMoney\(p\.amount\)\} payment to \$\{bill\.vendor_name \|\| "this supplier"\} on \$\{shortDay\(p\.paid_on\)\}\? The bill goes back to owing that amount\.`/);
  assert.match(src, /confirmLabel: "Yes, undo it"/);
  // the delete (undoPayment) is only reached from onConfirm
  assert.match(src, /onConfirm: \(\) => \{ void undoPayment\(p\.bill_payment_id\); \}/);
  const calls = src.match(/undoPayment\(/g) || [];
  assert.equal(calls.length, 2, "one definition, one call (inside onConfirm)");
});
test("the window renders ConfirmDialog (eyebrow Just checking / Not now are its defaults)", () => {
  assert.match(src, /import \{ ConfirmDialog, type ConfirmAsk \} from "..\/..\/components\/ConfirmDialog"/);
  assert.match(src, /<ConfirmDialog ask=\{confirmAsk\} product="stella" onClose=\{\(\) => setConfirmAsk\(null\)\}/);
  const dlg = readFileSync(new URL("../src/components/ConfirmDialog.tsx", import.meta.url), "utf8");
  assert.match(dlg, /ask\.eyebrow \|\| "Just checking"/);
  assert.match(dlg, /ask\.cancelLabel \|\| "Not now"/);
  assert.doesNotMatch(src.slice(src.indexOf("function askUndoPayment"), src.indexOf("async function undoPayment")), /cancelLabel/);
});
