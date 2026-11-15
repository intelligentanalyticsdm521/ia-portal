// test/report-run-status-pill.test.mjs: Report history says "failed" only for a run that
// failed (demo videos 14 Nov 2026, MASTER_DEFECT_REGISTER 23:51Z: every run on Scheduled
// reports read "failed").
//
// Found: the demo generator wrote status 'completed' (oliver-api writes 'ok' or 'failed';
// the column's default is 'pending'), and the Status column drew anything not 'ok' as a red
// "failed". The data is the generator's; the screen calling an unknown or still-running
// status a failure is the screen's.
//
// MUTATION CHECK (run by hand when written, RED): runStatusPill back to "not ok = failed";
// either page back to the inline r.status === "ok" ternary.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runStatusPill } from "../src/pages/stella/reporting/scheduledDelivery.ts";

test("ok is good, failed is bad, and nothing else is called a failure", () => {
  assert.deepEqual(runStatusPill("ok"), { tone: "good", label: "ok" });
  assert.deepEqual(runStatusPill("failed"), { tone: "bad", label: "failed" });
  assert.deepEqual(runStatusPill("pending"), { tone: "neutral", label: "running" });
  assert.deepEqual(runStatusPill("completed"), { tone: "neutral", label: "completed" });
  assert.deepEqual(runStatusPill(null), { tone: "neutral", label: "unknown" });
  for (const s of ["pending", "running", "completed", "", null, undefined, "weird"]) {
    assert.notEqual(runStatusPill(s).label, "failed", String(s));
    assert.notEqual(runStatusPill(s).tone, "bad", String(s));
  }
});

test("Scheduled reports and Exports both draw the Status pill from runStatusPill", () => {
  for (const f of ["ScheduledReportsPage.tsx", "ExportsPage.tsx"]) {
    const src = readFileSync(new URL(`../src/pages/stella/reporting/${f}`, import.meta.url), "utf8");
    assert.match(src, /<Pill tone=\{runStatusPill\(r\.status\)\.tone\}>\{runStatusPill\(r\.status\)\.label\}<\/Pill>/, f);
    assert.doesNotMatch(src, /r\.status === "ok"\s*\n?\s*\? <Pill tone="good">ok<\/Pill>/, f);
  }
});
