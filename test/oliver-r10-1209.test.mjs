// Codex money-loop r10 (9 Dec 2026, schedule-a-job): Home's + New job opens the customer step; a Full day offers Next open beside Book anyway. Each goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("1. Home's + New job and the mobile quick add open the New job customer step directly (?new=job), once", () => {
  assert.match(src("src/pages/command/CommandDashboard.tsx"), /to="\/app\/services\/oliver_job_board\?new=job"[^>]*>\+ New job/);
  assert.match(src("src/components/mobile/quickActions.ts"), /oliver_job_board\?new=job/);
  const b = src("src/pages/oliver/OliverJobBoardPage.tsx");
  assert.match(b, /searchParams\.get\("new"\) !== "job"\) return;\s+setLauncherOpen\(true\);/);
  assert.match(b, /next\.delete\("new"\);/);
});

test("2. a tapped Full day shows Book anyway? Yes beside Next open: <day time>, one tap that fills that day and time", () => {
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /data-slot-picker-full-confirm/);
  assert.match(p, /data-slot-picker-strip-yes/);
  assert.match(p, /data-slot-picker-next-open-fill/);
  assert.match(p, /Next open: \{new Date\(nextOpen\.startUtc\)/);
  assert.match(p, /applyTyped\(localInput\(nextOpen\.startUtc\), localInput\(nextOpen\.endUtc\)\)/);
  assert.match(p, /k\.slice\(0, 10\) > confirmFull/);
});
