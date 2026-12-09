// Codex money-loop r9 (9 Dec 2026, schedule-a-job): New job's strip names its weeks, asks once on a Full day, shows the times as one row,
// and opens on the first week with an open day. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { weekRangeLabel, weekRangeLabelFrom, firstOpenDayFrom } = await import("../src/lib/oliver/weekRange.ts").catch(() => ({}));
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SP = "src/components/oliver/scheduling/SlotPicker.tsx";

test("1. the week arrows name their range (Dec 21-27, Dec 28-Jan 3)", () => {
  assert.equal(weekRangeLabel(new Date(2026, 11, 21)), "Dec 21-27");
  assert.equal(weekRangeLabel(new Date(2026, 11, 28)), "Dec 28-Jan 3");
  assert.equal(weekRangeLabelFrom(new Date(2026, 11, 14), 1), "Dec 21-27");
  assert.equal(weekRangeLabelFrom(new Date(2026, 11, 14), -1), "Dec 7-13");
  const p = src(SP);
  assert.match(p, /aria-label=\{`\$\{relWeekPrefix\(weekStartOf\(cal\.visible\[0\], 1\), today\)\}\$\{weekRangeLabelFrom\(cal\.visible\[0\], 1\)\}`\}/);
  assert.match(p, /aria-label=\{`\$\{relWeekPrefix\(weekStartOf\(cal\.visible\[0\], -1\), today\)\}\$\{weekRangeLabelFrom\(cal\.visible\[0\], -1\)\}`\}/);
  assert.match(p, /data-slot-picker-week-range/);
});

test("2. a Full day asks ONE inline question on the strip day itself (Yes), never a second box", () => {
  const p = src(SP);
  assert.match(p, /data-slot-picker-strip-confirm=\{ymd\(d\)\}/);
  assert.match(p, /aria-label="Book anyway on a full day\?"/);
  assert.match(p, /data-slot-picker-strip-yes/);
  assert.match(p, /function bookFullDay\(d: Date\)/);
  assert.match(p, /openCountOfDay\(r0\) === 0\) \{ cal\.setDay\(d\); setConfirmFull\(ymd\(d\)\); return; \}/);
  // the Yes sets the held-back "anyway" in the same step, so the warning's own tick box is already on (no second ask)
  assert.match(p, /pendingAnyway\.current = true; applyTyped\(s1, e1\)/);
  // compact never shows the second "Book it anyway (starts at ...)" checkbox of the full-day card
  assert.match(p, /\{allowTypedTime && !compact && allDaySlots\[0\] && \(/);
});

test("3. See open times is ONE sideways row of time buttons in New job, not a tall list; the extras that made it tall are Schedule-dialog only", () => {
  const p = src(SP);
  assert.match(p, /data-slot-picker-times-row/);
  assert.match(p, /overflow-x-auto/);
  assert.match(p, /data-slot-picker-time-chip/);
  assert.match(p, /\) : <TimesGrid/);
  assert.match(p, /\{best && !strip && \(/);
  assert.match(p, /const typedCoversFull = compact && dayFull;/);
  assert.match(p, /dayFull && !\(typedCoversFull && typedCheck\?\.problems\.length\)/);
  assert.match(p, /\{!strip && !dayLoading && dayResp !== "error" && times\.length === 0/);
});

test("4. a full preferred day opens the strip on the first week with an open day", () => {
  const d = (n) => new Date(2026, 11, n);
  const week = [15, 16, 17, 18, 19, 20, 21].map((n, i) => ({ day: d(n), open: 0 }));
  assert.equal(firstOpenDayFrom(week, d(15)), null);
  const next = [...week, { day: d(22), open: 6 }, { day: d(23), open: 8 }];
  assert.equal(firstOpenDayFrom(next, d(15)).getDate(), 22);
  assert.equal(firstOpenDayFrom([{ day: d(14), open: 5 }, { day: d(15), open: 0 }, { day: d(16), open: undefined }], d(15)), null);
  const p = src(SP);
  assert.match(p, /const autoWeek = useRef\(\{ done: false, steps: 0 \}\)/);
  assert.match(p, /firstOpenDayFrom\(cal\.visible\.map/);
  assert.match(p, /a\.steps \+= 1;\s+cal\.step\(1\);/);
  assert.match(p, /autoWeek\.current\.done = true; cal\.step\(1\)/);
});
