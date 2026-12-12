// your-pay-folded-parity.test.mjs - Gate D for decision D5 (Brandon, 7 Dec 2026): the public "Your pay" page
// (/p/your-pay/:token) folds into the crew app's Pay tab. Every feature of the old page is a row of
// src/lib/yourPayParity.ts (where it is now, ported / replaced with why); this test blocks the retire when a row is
// missing, and the crew app's own test/pay-area-parity.test.mjs checks each row's marker is in its code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const P = await import("../src/lib/yourPayParity.ts");

test("every old feature has a row; nothing is dropped without his yes", () => {
  const rows = P.YOUR_PAY_PARITY;
  for (const k of P.OLD_YOUR_PAY_KEYS) assert.ok(rows.some((r) => r.old === k), `old Your pay feature "${k}" has a parity row`);
  for (const route of ["route:/p/your-pay", "route:/p/your-pay/:token"]) assert.ok(rows.some((r) => r.old === route), route);
  for (const r of rows) {
    assert.ok(["ported", "replaced"].includes(r.status), `${r.old}: ${r.status} (a drop needs Brandon's yes)`);
    if (r.status === "replaced") assert.ok(r.why && /Decision D[57]/.test(r.why), `${r.old}: a replacement names its decision`);
    assert.ok(r.marker && r.now, r.old);
  }
});

test("both old addresses redirect to the crew app's Pay tab", () => {
  const app = read("App.tsx");
  assert.match(app, /<Route path="\/p\/your-pay" element=\{<YourPayPage \/>\} \/>/);
  assert.match(app, /<Route path="\/p\/your-pay\/:token" element=\{<YourPayPage \/>\} \/>/);
  const page = read("pages/public/YourPayPage.tsx");
  assert.match(page, /if \(to\) window\.location\.replace\(to\)/);
  assert.equal(P.crewPayUrl("summit-lawn", "https://crew.ia-dm.com"), "https://crew.ia-dm.com/summit-lawn/pay");
  assert.equal(P.crewPayUrl("Summit-Lawn", "http://localhost:5186/"), "http://localhost:5186/summit-lawn/pay");
  assert.equal(P.crewPayUrl(null, "https://crew.ia-dm.com"), null, "never crew.ia-dm.com/pay: the crew app would read 'pay' as a business");
  assert.equal(P.crewPayUrl("../x", "https://crew.ia-dm.com"), null);
  assert.match(page, /YOUR_PAY_MOVED_WORDS\.noBusiness/);
  assert.doesNotMatch(page, /Check/, "Check is dropped (D7)");
});
