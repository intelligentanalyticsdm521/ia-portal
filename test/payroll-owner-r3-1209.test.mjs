// Codex r3 (8 Dec 2026): bring-in-old-payroll (effort 3, layout 3) and faster-deposits-and-promise (effort 3).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r3-1. Plan & Pricing's STELLA Payroll summary carries deposit speed and the promise with its cap", () => {
  const s = rd("src/components/stella/StellaPayrollAddon.tsx");
  assert.match(s, /data-stella-payroll-deposits-promise/);
  assert.match(s, /data-stella-payroll-deposit-row/);
  assert.match(s, /plans\.deposits\.faster_words/);
  assert.match(s, /data-stella-payroll-promise/);
  assert.match(s, /penaltyLead\(plans\.penalty\.words\)/);
  assert.match(s, /plans\.penalty\.cap_words/);
});
test("r3-4. the Tour and How To name the summary's deposits and promise and the Fix link", () => {
  assert.match(rd("src/journeys/content/accountPages.ts"), /data-stella-payroll-deposits-promise/);
  const h = rd("src/help/howto/stella-payroll.ts");
  assert.match(h, /deposits and the promise are on the summary itself/);
  assert.match(h, /one compact grid/);
  assert.match(h, /Enter <name>.s totals, on each person/);
});
