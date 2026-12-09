// Codex money-loop r7 (9 Dec 2026, schedule-a-job): the New job form's When section. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { typedStatus } from "../src/lib/oliver/typedTimeCheck.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const d = (h, m = 0) => new Date(2026, 11, 15, h, m);
const base = { typedStart: "2026-12-15T09:00", typedEnd: "2026-12-15T11:00", range: { start: d(9), end: d(11) }, checking: false, problems: [], anyway: false, fullJobs: null };

test("1. a typed Start and End say what they are at once, or say what to fix", () => {
  assert.deepEqual(typedStatus({ ...base }), { tone: "ok", text: "Tue, Dec 15, 9:00 AM – 11:00 AM" });
  assert.equal(typedStatus({ ...base, typedStart: "" }).tone, "hint");
  const bad = typedStatus({ ...base, typedEnd: "2026-12-15T08:00", range: null });
  assert.equal(bad.tone, "error");
  assert.equal(bad.text, "End is before start. Pick an end after 9:00 AM.");
  const hours = typedStatus({ ...base, problems: ["Outside working hours (7:30 AM to 5:00 PM)"] });
  assert.equal(hours.tone, "hold");
  assert.match(hours.text, /not saved yet\. Outside working hours \(7:30 AM to 5:00 PM\)\. Pick a nearby open time or tick Book it anyway\./);
  assert.match(typedStatus({ ...base, problems: ["x"], anyway: true }).text, /11:00 AM, booked anyway\.$/);
  assert.match(typedStatus({ ...base, checking: true }).text, /checking it against/);
});

test("2. a Full day says how to go on right there: Full: 7 jobs, nearby times, Book it anyway", () => {
  const s = typedStatus({ ...base, problems: ["Overlaps Dana's 9:00 AM job"], fullJobs: 7 });
  assert.match(s.text, /Full: 7 jobs\. Pick a nearby open time or tick Book it anyway\./);
  assert.match(typedStatus({ ...base, problems: ["x"], fullJobs: 1 }).text, /Full: 1 job\./);
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /data-slot-picker-full-line/);
  assert.match(p, /Pick a nearby open time or tick Book it anyway\./);
  assert.match(p, /data-slot-picker-full-nearest/);
  assert.match(p, /data-slot-picker-book-anyway-full/);
  assert.match(p, /typedFullJobs/);
});

test("3. When is compact in New job: one row (How long, Start, End, See the week), the week behind the button", () => {
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /compact\?: boolean/);
  assert.match(p, /data-slot-picker-see-week/);
  assert.match(p, /\(!typed \|\| \(compact && showWeek\)\)/);
  assert.match(p, /compact && showDuration/);
  assert.match(p, /order: 3/);
  assert.match(src("src/components/oliver/customer/CreatePanels.tsx"), /allowNone\s+compact\s*\/>/);
});

test("4. a time picked on the week fills Start and End without un-ticking Book it anyway", () => {
  const p = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(p, /typedRange\.start\.toISOString\(\) === value\.startUtc && typedRange\.end\.toISOString\(\) === value\.endUtc\) return;/);
  assert.match(p, /pendingAnyway/);
});
