// Codex payroll r11 -> r12 (9 Dec 2026): bring-in clarity - a replace-only row is Optional, Need it says what it is for and the next step, one-line legend.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { needStatusWord, NEED_LEGEND, NEED_NEXT } from "../src/lib/stellaPayroll.ts";
const SW = readFileSync(new URL("../src/pages/stella/payroll/PayrollSwitchPage.tsx", import.meta.url), "utf8");

test("r12: replace-only rows are Optional, Need it rows say what for and what next, the legend is one line", () => {
  assert.equal(needStatusWord({ status: "unreadable", group: "replace", blocks_save: false }), "Optional", "saving is not blocked, so never Need it");
  assert.equal(needStatusWord({ status: "unreadable", group: "replace", blocks_save: true }), "Need it", "only when saving is blocked");
  assert.equal(needStatusWord({ status: "needed", group: "needed" }), "Need it");
  assert.equal(needStatusWord({ status: "read", group: "needed" }), "Have it");
  assert.ok(SW.includes('{n.blocks_save ? "Upload CSV" : "Replace with a CSV (optional)"}'));
  assert.ok(SW.includes('needStatusWord(n) === "Need it" && <div') && SW.includes("data-need-next>{NEED_NEXT[n.key] || NEED_NEXT_FALLBACK}"));
  assert.match(NEED_NEXT.ytd_summary, /^Need it: year-to-date taxes for W-2s\. Upload /);
  assert.match(NEED_NEXT.payroll_register, /^Need it: .* Upload /);
  assert.equal(NEED_LEGEND, "Have it = IDA read it. Need it = upload before your first payroll; you can save now. Optional = only if you want it.");
  assert.ok(!NEED_LEGEND.includes("\n"));
});
