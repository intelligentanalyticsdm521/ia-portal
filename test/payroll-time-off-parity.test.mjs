// payroll-time-off-parity.test.mjs - Gate D (WORK_PROCESS section 9) for STELLA Payroll paid time off (approved 7 Dec 2026,
// D17). The approved mockup's "Nothing dropped" table (walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html) lists what exists today
// for time off and where each piece goes; src/lib/payrollTimeOffParity.ts holds its 6 rows with markers in the code. This test
// fails when a row is missing or a marker is gone, so nothing that exists today is dropped by the time-off build or later.
// Proved by hand (8 Dec 2026): taking data-tour="worker-final-pay-pto-reason" off the final-pay window turned test 3 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAYROLL_TIME_OFF_PARITY, NOTHING_DROPPED_ROWS } from "../src/lib/payrollTimeOffParity.ts";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Gate D 1. every row of the mockup's Nothing dropped table is here, once, in order", () => {
  assert.equal(PAYROLL_TIME_OFF_PARITY.length, NOTHING_DROPPED_ROWS);
  assert.deepEqual(PAYROLL_TIME_OFF_PARITY.map((r) => r.n), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(PAYROLL_TIME_OFF_PARITY.map((r) => r.status), ["gains", "changes", "changes", "gains", "gains", "gains"]);
});

test("Gate D 2. every row says where it goes and what happens, with at least one marker; nothing is dropped", () => {
  for (const r of PAYROLL_TIME_OFF_PARITY) {
    assert.ok(["same", "gains", "changes"].includes(r.status), `${r.n} status`);
    assert.ok(r.today.length > 5 && r.where.length > 5 && r.what.length > 5, `${r.n} words`);
    assert.ok(r.markers.length >= 1, `${r.n} has no marker`);
  }
});

test("Gate D 3. every row's marker is still in the code", () => {
  const missing = [];
  for (const r of PAYROLL_TIME_OFF_PARITY) for (const m of r.markers) {
    let src = "";
    try { src = read(m.file); } catch { missing.push(`${r.n}: ${m.file} is gone`); continue; }
    if (!src.includes(m.text)) missing.push(`${r.n} ${r.today} (${r.status}): ${m.file} no longer has ${m.text}`);
  }
  assert.deepEqual(missing, []);
});

test("Gate D 4. a business with no time-off rules keeps today's final-pay question and typed hours", () => {
  const fp = read("components/stella/PayrollFinalPay.tsx");
  assert.match(fp, /p\.pto && !p\.pto\.tracked/, "the untracked window still asks the policy question");
  assert.match(fp, /body\.policy_pays = policy/);
  assert.match(fp, /prompt\?\.pto\?\.tracked/, "tracked: the hours come from the balance, typed is an override");
});
