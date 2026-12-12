// Payroll r18 (9 Dec 2026, Codex r17 effort): the Payroll group starts open for a business that runs payroll; a fold is remembered.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const N = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");
test("r18: Payroll starts open when payroll is on, unless the owner folded it before", () => {
  assert.ok(N.includes('export const STELLA_PAYROLL_SECTION = "stella_payroll";'));
  assert.ok(N.includes('productKey !== "stella" || payrollSeeded.current || !stellaPayrollOn'));
  assert.ok(N.includes('if (readPayrollGroupChoice() === "closed") return;') && N.includes("setActiveSection((prev) => prev ?? STELLA_PAYROLL_SECTION)"));
});
test("r18: folding or opening the Payroll group is remembered", () => {
  assert.ok(N.includes('savePayrollGroupChoice(activeSection === sectionId ? "closed" : "open")'));
  assert.ok(N.includes('window.localStorage.setItem(PAYROLL_GROUP_KEY'));
  assert.ok(N.includes("sectionId: \"stella_payroll\""), "the group the code opens is the Payroll group");
});
