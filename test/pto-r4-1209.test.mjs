// PTO r4 (9 Dec 2026, Codex payroll-walk-b r3): Assign on someone who is off asks BEFORE writing, with no "Assigning...", and says what happened.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const S = readFileSync(new URL("../src/components/oliver/customer/JobDetailPanel.tsx", import.meta.url), "utf8");
test("pto-r4: the question comes first (no Assigning...), Book anyway saves then says booked, Cancel says Not booked", () => {
  assert.ok(S.includes("const r = await onAssign(workerId, { saving: () => setBusy(workerId), name: full });"));
  assert.ok(S.includes("hooks?.saving();") && S.indexOf("if (!(await askFirst(off))) return \"not_booked\"") < S.indexOf("hooks?.saving();"), "Assigning... only after Book anyway");
  assert.ok(S.includes("disabled={busy === w.id || checking === w.id}"));
  assert.ok(S.includes("{busy === w.id ? \"Assigning…\" : `Assign ${w.name.split(\" \")[0]}`}"), "the label is tied to busy, which is set only once a save starts");
  assert.ok(!/setBusy\(workerId\); setErr\(null\);\s*try \{\s*await onAssign/.test(S), "busy is no longer set before the question");
  assert.ok(S.includes("`Not booked. ${first} stays off this job.`") && S.includes("setAdded({ workerId, name: hooks?.name"));
  assert.ok(S.includes("data-assign-outcome"));
});
