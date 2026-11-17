// HESTIA Phase 3, stream R — Organization Setup's two shaped values (2026-10-10).
// Clearing the receipt prefix used to send NULL into a NOT NULL column (a 500
// on Save) and any text was accepted as the EIN. These are the same rules the
// API and the database enforce, checked as the person types.
//
// MUTATION-TESTED:
//   · checkReceiptPrefix accepting a blank -> "the receipt prefix is never blank and is letters and numbers"
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEin, checkReceiptPrefix } from "../src/pages/forge/forgeOrgRules.ts";

test("an EIN is nine digits, stored NN-NNNNNNN; blank is not entered yet", () => {
  assert.deepEqual(checkEin("470000001"), { ok: true, value: "47-0000001" });
  assert.deepEqual(checkEin(" 47-0000001 "), { ok: true, value: "47-0000001" });
  assert.deepEqual(checkEin(""), { ok: true, value: null });
  for (const bad of ["47-00", "4700000011", "AB-CDEFGHI"]) {
    const r = checkEin(bad);
    assert.equal(r.ok, false, bad);
    assert.match(r.message, /nine digits, written like 12-3456789/);
  }
});

test("the receipt prefix is never blank and is letters and numbers", () => {
  assert.deepEqual(checkReceiptPrefix(" HHF "), { ok: true, value: "HHF" });
  for (const bad of ["", "  ", null, "H-F", "ABCDEFGHIJKLM"]) {
    const r = checkReceiptPrefix(bad);
    assert.equal(r.ok, false, String(bad));
    assert.match(r.message, /then save again\.$/);
  }
});
