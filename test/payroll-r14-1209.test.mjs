// D-PAYROLL-ENTER-TOTALS-DEAD (9 Dec 2026, Codex r13): clicking a person's row (not just the small button) opens the totals sheet, focused on the first box; a row that cannot open shows a disabled button with the reason.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const P = readFileSync(new URL("../src/pages/stella/payroll/PayrollSwitchPage.tsx", import.meta.url), "utf8");
const D = readFileSync(new URL("../src/pages/stella/payroll/EarlierPayDrawer.tsx", import.meta.url), "utf8");
test("r14: the whole person row opens the totals sheet", () => {
  assert.ok(/data-switch-person=\{p\.key\}[\s\S]{0,200}onClick=\{\(e\) => \{ if \(p\.worker_id && !\(e\.target as HTMLElement\)\.closest\("button,a,input,select,textarea"\)\) setTotalsFor/.test(P));
  assert.ok(P.includes('cursor: "pointer"'));
});
test("r14: a row that cannot open has a disabled button with the reason beside it", () => {
  assert.ok(P.includes("data-switch-enter-totals-disabled") && P.includes("data-switch-enter-totals-why"));
});
test("r14: the sheet scrolls to and focuses the first box", () => {
  assert.ok(D.includes('querySelector<HTMLInputElement>("input")') && D.includes("scrollIntoView") && D.includes("f.focus()"));
});
const J = readFileSync(new URL("../src/components/oliver/customer/JobDetailPanel.tsx", import.meta.url), "utf8");
test("r14: each Assign button says whose it is, and each row is one clickable band with a clear separator", () => {
  assert.ok(J.includes("`Assign ${w.name.split(\" \")[0]}`") && J.includes("aria-label={`Assign ${w.name}`}"));
  assert.ok(J.includes("data-assign-row={w.id}") && J.includes("void assign(w.id)") && J.includes('borderBottom: "1px solid #CBD5E1"'));
  assert.ok(J.includes("e.stopPropagation(); void assign(w.id)"), "the button and the band never both fire");
});
test("r14: after assigning, the line says 'Avery Rasmussen added to this job · Undo' and Undo releases the assignment", () => {
  assert.ok(J.includes("{p.added.name} added to this job") && J.includes("data-assign-undo") && J.includes("setAdded({ workerId, name: hooks?.name"));
  assert.ok(J.includes("/dispatch/unassign") && J.includes("onUndoAdded"));
});
