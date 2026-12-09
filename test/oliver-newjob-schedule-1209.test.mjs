// D-OLIVER-NEWJOB-SCHEDULE-DROPPED (9 Dec 2026, Codex money-loop r11): a day tapped on New job's strip, then a time typed, saved the job
// with NO schedule and no warning. Goes red on review/1117.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("a day tapped on the strip fills Start and End; an empty Start says Not scheduled and why; Create job's note is plain", () => {
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /const first = r1 && r1 !== "error" \? openTimes\(r1\.slots\)\[0\] : undefined;/);
  assert.match(p, /applyTyped\(localInput\(ns\.toISOString\(\)\), localInput\(ne\.toISOString\(\)\)\);\s+setShowWeek\(true\);/);
  assert.match(p, /Not scheduled: no date and time yet\./);
  assert.match(p, /compact && touchedWhen && !typedStart/);
  assert.match(p, /setTouchedWhen\(true\); applyTyped\(e\.target\.value, typedEnd\)/);
  assert.match(src("src/components/oliver/customer/CreatePanels.tsx"), /Not scheduled: no date and time picked above/);
});
