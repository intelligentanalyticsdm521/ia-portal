// Codex payroll r10 -> r11 (9 Dec 2026): bring-in clarity - one three-word status vocabulary, plain words for payroll terms.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { needStatusWord, NEED_LEGEND } from "../src/lib/stellaPayroll.ts";
import { OPENING_TERMS, ALSO_ASKS_TERMS } from "../src/pages/stella/payroll/EarlierPayEditor.tsx";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SW = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx"), ED = rd("src/pages/stella/payroll/EarlierPayEditor.tsx");

test("r11-1: every What IDA needs row says exactly Have it, Need it or Optional, with a legend above the list", () => {
  assert.equal(needStatusWord({ status: "read", group: "needed" }), "Have it");
  assert.equal(needStatusWord({ status: "needed", group: "needed" }), "Need it");
  assert.equal(needStatusWord({ status: "unreadable", group: "replace", blocks_save: true }), "Need it");
  assert.equal(needStatusWord({ status: "needed", group: "optional" }), "Optional");
  assert.equal(needStatusWord({ status: "read", group: "optional" }), "Have it");
  assert.match(NEED_LEGEND, /Have it =.*Need it =.*Optional =/);
  assert.ok(SW.includes("{needStatusWord(n)}</span>") && SW.includes("data-need-legend>{NEED_LEGEND}"));
  assert.ok(SW.indexOf("data-need-legend") < SW.indexOf("data.needs.map"), "the legend sits above the list");
  assert.ok(!SW.includes("{n.status_words}"), "the server's mixed words are no longer shown");
});
test("r11-2: each payroll term in More totals has a plain line of 12 words or fewer, visible, not a tooltip", () => {
  const nine = ["social_security_wages", "medicare_wages", "futa_wages", "iowa_unemployment_wages", "federal_income_wages", "iowa_income_wages", "retirement_401k", "futa_exempt_wages"];
  for (const k of nine) { assert.ok(OPENING_TERMS[k], k); assert.ok(OPENING_TERMS[k].split(/\s+/).length <= 12, `${k}: ${OPENING_TERMS[k]}`); }
  assert.match(OPENING_TERMS.futa_wages, /FUTA: federal unemployment tax/);
  assert.match(OPENING_TERMS.social_security_wages, /Wage base: the pay/);
  assert.ok(ED.includes("data-opening-term={k}>{OPENING_TERMS[k]}</span>"));
  assert.ok(ED.includes("data-also-asks-terms>{ALSO_ASKS_TERMS}") && /FUTA is federal unemployment tax/.test(ALSO_ASKS_TERMS) && /wage base is the pay that tax is figured on/.test(ALSO_ASKS_TERMS));
});
