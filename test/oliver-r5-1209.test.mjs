// Codex rel-oliver-r5 (9 Dec 2026, find-open-days-and-schedule), branch rv/oliver-r5-1209. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bestDays, mostOpenLine, wantedStartOn, explainWantedTime } from "../src/lib/oliver/wantedTime.ts";
import { overlapsByJob, overlapNote, overlapCountOfDay, dayCountText } from "../src/lib/oliver/jobOverlaps.ts";
import { checkTypedTime } from "../src/lib/oliver/typedTimeCheck.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

// A Wednesday in local time, 7:30 AM to 5:00 PM, 60-minute jobs on the half-hour grid, Dana's job 1:00 PM, Riley's 10:00 AM.
const D = new Date(2026, 11, 16);
const at = (h, m = 0) => new Date(2026, 11, 16, h, m).toISOString();
function dayWith(jobs) {
  const slots = [];
  for (let mins = 7 * 60 + 30; mins + 60 <= 17 * 60; mins += 30) {
    const s = new Date(2026, 11, 16, 0, mins), e = new Date(+s + 3600000);
    const taken = jobs.some((j) => +s < Date.parse(j.endUtc) && +e > Date.parse(j.startUtc));
    slots.push({ startUtc: s.toISOString(), endUtc: e.toISOString(), available: !taken });
  }
  return { slots, bookings: jobs, increment_minutes: 30 };
}
const riley = { startUtc: at(10), endUtc: at(11), label: "Riley" };
const dana = { startUtc: at(13), endUtc: at(15), label: "Dana" };

test("1. the week names the days tied for the most open times", () => {
  const days = [14, 15, 16, 17, 18].map((d, i) => ({ day: new Date(2026, 11, d), open: [13, 0, 13, 13, 12][i] }));
  const b = bestDays(days);
  assert.equal(b.count, 13);
  assert.deepEqual(b.best.map((x) => x.day.getDate()), [14, 16, 17]);
  assert.equal(mostOpenLine(b.best.map((x) => x.day), b.count), "Most open: Mon, Wed, Thu, 13 each");
  assert.equal(mostOpenLine([new Date(2026, 11, 16)], 18), "Most open: Wed, 18 times");
  assert.equal(bestDays([{ day: D, open: 0 }]), null, "a full week names no best day");
});

test("2. a wanted time that is not listed gets its real reason: booked (whose job), outside the hours, not on the grid", () => {
  const day = dayWith([riley, dana]);
  const booked = explainWantedTime(at(10), 60, day);
  assert.equal(booked.why.kind, "booked");
  assert.match(booked.text, /^10:00 AM is booked: Riley's 10:00 AM job\.$/);
  assert.ok(booked.nearest.length > 0 && booked.nearest.every((s) => s.available), "the nearest are bookable times");
  assert.ok(!booked.nearest.some((s) => s.startUtc === at(10)), "never the wanted one");
  const early = explainWantedTime(at(6), 60, day);
  assert.equal(early.why.kind, "outside_hours");
  assert.match(early.text, /outside working hours \(7:30 AM to 5:00 PM\)/);
  assert.equal(explainWantedTime(at(10, 15), 60, day).why.kind, "off_grid");
  assert.match(explainWantedTime(at(10, 15), 60, day).text, /times start on the half hour: 10:00 AM or 10:30 AM/);
  assert.equal(explainWantedTime(at(11), 60, day).why.kind, "open");
  assert.equal(explainWantedTime(at(9), 60, { slots: [], bookings: [] }).why.kind, "outside_hours");
  assert.equal(+wantedStartOn(D, "10:00"), +new Date(2026, 11, 16, 10, 0));
  assert.equal(wantedStartOn(D, ""), null);
});

test("3. a typed time outside the hours says which hours", () => {
  const day = dayWith([]);
  const c = checkTypedTime(at(22), at(23), day);
  assert.match(c.problems[0], /^Outside working hours \(7:30 AM to 5:00 PM\)$/);
  assert.match(checkTypedTime(at(10), at(11), { slots: [], bookings: [] }).problems[0], /closed that day/);
});

test("4. the Schedule dialog shows the best days, a wanted-time box, a reason per day and one-click nearest times", () => {
  const s = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(s, /data-slot-picker-best-line>\{mostOpenLine\(/);
  assert.match(s, /data-slot-picker-wanted-input/);
  assert.match(s, /data-slot-picker-wanted-day/);
  assert.match(s, /data-wanted-why=\{a\.why\.kind\}/);
  assert.match(s, /data-slot-picker-wanted-nearest/);
  assert.match(s, /explainWantedTime\(start\.toISOString\(\), duration, r\)/);
  assert.match(s, /not a start time here \(times start on the half hour\)/);
});

test("5. jobs booked on top of each other say so: note, day count 'Full, 1 overlap', both views", () => {
  const jobs = [
    { id: "job:a", kind: "job", start: at(9), end: at(10), title: "Hedge trimming", customer_name: "Dana Zz" },
    { id: "job:b", kind: "job", start: at(9), end: at(10), title: "Mulch", customer_name: "Riley Zz" },
    { id: "job:c", kind: "job", start: at(13), end: at(14), title: "Cleanup", customer_name: "Sage" },
    { id: "job:d", kind: "job", start: at(9), end: at(10), title: "Cancelled one", status: "cancelled" },
    { id: "bk:e", kind: "booking", start: at(9), end: at(10), title: "Request" },
  ];
  const m = overlapsByJob(jobs);
  assert.deepEqual([...m.keys()].sort(), ["job:a", "job:b"], "only live jobs that overlap; cancelled and booking requests never");
  assert.match(overlapNote(m.get("job:a")), /^Overlaps Riley's 9:00 AM job$/);
  assert.equal(overlapNote(m.get("job:c")), null);
  assert.equal(overlapCountOfDay(jobs), 1);
  assert.equal(dayCountText(0, 1, "full"), "Full, 1 overlap");
  assert.equal(dayCountText(11, 2, "11 open"), "11 open, 2 overlaps");
  assert.equal(dayCountText(0, 0, "full"), "full", "no overlap leaves the plain count word");
  const g = src("src/components/UnifiedCalendarGrid.tsx");
  assert.match(g, /dayCountText\(openCountOf\(dayKey\), overlapCountOfDay\(eventsByDay\[dayKey\] \|\| \[\]\)/);
  assert.match(g, /data-job-overlap/); assert.match(g, /\(overlap\)/);
  assert.match(src("src/components/oliver/DaySchedulePanel.tsx"), /overlapNote\(dayOverlaps\.get\(e\.id\), e\.overlap_chosen\)/);
  const s = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(s, /data-slot-picker-overlaps/); assert.match(s, /dayCountText\(openCountOfDay\(r\), n, ""\)/);
});

test("6. the typed-time warning offers the nearest open times first and big; Book it anyway is the small secondary choice, and a full day offers the next days' times", () => {
  const s = src("src/components/oliver/scheduling/SlotPicker.tsx");
  const warn = s.slice(s.indexOf("data-slot-picker-typed-warning"));
  assert.ok(warn.indexOf("data-slot-picker-typed-nearest") < warn.indexOf("data-slot-picker-book-anyway"), "nearest times come before Book it anyway");
  assert.match(warn, /data-slot-picker-typed-nearest-button[\s\S]{0,120}min-h-\[40px\][\s\S]{0,60}font-bold text-white/);
  assert.match(warn, /text-\[11px\] font-normal[\s\S]{0,160}data-slot-picker-book-anyway/);
  assert.match(s, /const typedNearest = typedSameDay\.length \|\| /, "a full day has no times of its own: the next days' first times are offered");
});

test("7. Quotes & Proposals: a Type chip row (All / Quotes / Proposals with counts) comes before the status filters, and ?type=quote opens on quotes only", () => {
  const p = src("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.ok(p.indexOf("data-quotes-kind-filter") < p.indexOf("<FilterBar"), "the Type chips sit above the status filters");
  assert.match(p, /data-quotes-type=\{k\}/); assert.match(p, /kindCounts\[k\]/);
  assert.match(p, /new URLSearchParams\(window\.location\.search\)\.get\("type"\)/);
  assert.match(p, /data-quotes-waiting-mixed/);
});

test("8. the same overlapping job named three times is said once, with how many more", () => {
  const day = dayWith([]);
  const jobs = [1, 2, 3].map(() => ({ startUtc: at(9), endUtc: at(10), label: "Dana" }));
  const c = checkTypedTime(at(9), at(10), { slots: day.slots, bookings: jobs });
  assert.deepEqual(c.problems, ["Overlaps Dana's 9:00 AM job (and 2 more at that time)"]);
});

test("9. a job's own screen says which job it overlaps, from the day's jobs (each with its id)", () => {
  const b = src("src/components/oliver/customer/JobOverlapBadge.tsx");
  assert.match(b, /overlapNote\(overlapsByJob\(jobs\)\.get\(jobId\), bk\.find/);
  assert.match(b, /data-job-overlap/);
  assert.match(src("src/components/oliver/customer/JobDetailPanel.tsx"), /<JobOverlapBadge jobId=\{job\.id\} start=\{job\.scheduledDate\}/);
});
