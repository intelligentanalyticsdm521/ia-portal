// The ONE scheduling picker (7 Dec 2026) and its Gate D parity list.
//
// Brandon, 7 Dec 2026 (schedule-a-job walk): "the scheduler should show the calendar
// even if it's a weekly calendar and then you can switch it, then you pick a date and
// the available times show up, just like on book.getida.ai. One UI for all the shared
// pieces. All scheduling should follow the same trusted UI, that goes for anything that
// we've already done."
//
// Gate D (WORK_PROCESS section 9): the screens this replaced were snapshotted from the
// code BEFORE the change (test/fixtures/parity-scheduling-1207/*.old.tsx.txt). Every
// row below names a feature, proves it was in the old code (`old`), and fails while the
// new screens lack it (`now`). A row marked "drop" needs Brandon's quoted yes; there
// are none. This test blocks switching people to the new picker while a port row is red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ymd, weekStartOf, weekDays, monthGrid, stepCursor, cursorLabel, openTimes, snapDuration,
  durationLabel, PICKER_DURATIONS, pickedLabel, localInput,
} from "../src/lib/oliver/slotPicker.ts";

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const OLD = {
  schedule: src("test/fixtures/parity-scheduling-1207/ScheduleJobModal.old.tsx.txt"),
  panels: src("test/fixtures/parity-scheduling-1207/CreatePanels.old.tsx.txt"),
  day: src("test/fixtures/parity-scheduling-1207/DaySchedulePanel.old.tsx.txt"),
};
const NOW = {
  picker: src("src/components/oliver/scheduling/SlotPicker.tsx"),
  // Since the scheduler-everywhere change (7 Dec 2026) the calendar card and the
  // times grid are the SHARED component, byte-identical in the booking site and
  // the customer app (test/scheduler-everywhere-1207.test.mjs).
  calendar: src("src/components/oliver/scheduling/SchedulingCalendar.tsx"),
  calendarLib: src("src/components/oliver/scheduling/calendarLib.ts"),
  pickerLib: src("src/lib/oliver/slotPicker.ts"),
  schedule: src("src/components/oliver/ScheduleJobModal.tsx"),
  panels: src("src/components/oliver/customer/CreatePanels.tsx"),
  day: src("src/components/oliver/DaySchedulePanel.tsx"),
  quote: src("src/pages/oliver/OliverQuotesPage.tsx"),
  job: src("src/components/oliver/customer/JobDetailPanel.tsx"),
};

// [screen, feature, old regex (in the snapshot), [where now, regex now], decision]
const PARITY = [
  // ── Schedule job / Reschedule (ScheduleJobModal) ──
  ["Schedule job", "header names the job number, title and customer", /\[jobNumber, jobTitle, customerName\]/, ["schedule", /\[jobNumber, jobTitle, customerName\]/], "port"],
  ["Schedule job", "eyebrow says SCHEDULE or RESCHEDULE", /OLIVER · RESCHEDULE/, ["schedule", /OLIVER · RESCHEDULE/], "port"],
  ["Reschedule", "says what it is moving FROM (Now <time>)", /`Now \$\{fmtWhen\(currentStart\)\}/, ["schedule", /`Now \$\{fmtWhen\(currentStart\)\}/], "port"],
  ["Schedule job", "How long will it take? 30 min to 8 hr in half hours", /How long will it take\?/, ["picker", /How long will it take\?/], "port"],
  ["Schedule job", "length suggested from what was quoted", /Suggested from what was quoted\./, ["schedule", /Suggested from what was quoted\./], "port"],
  ["Schedule job", "quoted length rounded onto the 30-minute grid", /Math\.round\(s \/ 30\) \* 30/, ["pickerLib", /Math\.round\(n \/ 30\) \* 30/], "port"],
  ["Schedule job", "previous / next week", /setWeekStart\(\(d\) => \{ const n = new Date\(d\); n\.setDate\(d\.getDate\(\) - 7\)/, ["calendar", /aria-label=\{cal\.view === "week" \? "Previous week"/], "port"],
  ["Schedule job", "the week's dates as a label", /weekLabel/, ["calendar", /cursorLabel\(cal\.cursor, cal\.view\)/], "port"],
  ["Schedule job", "business hours not set: says Mon-Fri 8-5 is assumed", /because your business hours aren't set yet/, ["picker", /because your business hours aren't set yet/], "port"],
  ["Schedule job", "a failed week is an error, never 'fully booked'", /Couldn't load your availability\. Try again in a moment\./, ["picker", /Couldn't load your availability\. Try again in a moment\./], "port"],
  ["Schedule job", "a day that failed says so", /Couldn't load this day\./, ["picker", /errorText="Couldn't load this day\."/], "port"],
  ["Schedule job", "each day's open count", /`\$\{free\.length\} open`/, ["calendarLib", /`\$\{c\} open`/], "port"],
  ["Schedule job", "a day with nothing open says why", /Fully booked or outside your hours\./, ["picker", /Fully booked or outside your hours\./], "port"],
  ["Schedule job", "today is marked", /today<\/span>/, ["picker", />today<\/span>/], "port"],
  ["Schedule job", "a click selects (and unselects); nothing saves until confirm", /setSelected\(selected\?\.startUtc === s\.startUtc \? null : s\)/, ["picker", /onChange\(on \? null : \{ startUtc: s\.startUtc, endUtc: s\.endUtc \}\)/], "port"],
  ["Schedule job", "footer says what will be booked", /\{isMove \? "Move to" : "Book for"\} \{fmtWhen\(selected\.startUtc\)\}/, ["schedule", /\{isMove \? "Move to" : "Book for"\} \{fmtWhen\(selected\.startUtc\)\}/], "port"],
  ["Schedule job", "Nothing changes until you confirm.", /Nothing changes until you confirm\./, ["schedule", /Nothing changes until you confirm\./], "port"],
  // Codex 7 Dec 2026 (move-a-job-quietly): the save button says whether the customer is emailed.
  ["Reschedule", "Keep the old time / Save and email the customer (Save, no email)", /Keep the old time/, ["schedule", /Keep the old time[\s\S]*confirmLabel\(isMove, emailCustomer\)[\s\S]*|if \(isMove\) return emailCustomer \? "Save and email the customer" : "Save, no email";[\s\S]*Keep the old time/], "port"],
  ["Schedule job", "saves start and end on the job", /scheduled_start: slot\.startUtc,\s*scheduled_end: slot\.endUtc,/, ["schedule", /scheduled_start: slot\.startUtc,\s*scheduled_end: slot\.endUtc,/], "port"],
  ["Schedule job", "says what booking moved (job to Scheduled, customer's status)", /lifecycleMoveWords\(saved\?\.lifecycle_move/, ["schedule", /lifecycleMoveWords\(saved\?\.lifecycle_move/], "port"],
  ["Schedule job", "busy while saving (Moving…)", /"Moving…"/, ["schedule", /"Moving…"/], "port"],
  ["Schedule job", "times from /schedule/slots (the booking page's engine) with the browser's offset", /\/schedule\/slots\?date=\$\{ymd\(d\)\}&duration_minutes=\$\{duration\}&tz_offset=/, ["picker", /\/schedule\/slots\?date=\$\{ymd\(d\)\}&duration_minutes=\$\{duration\}&tz_offset=/], "port"],
  ["Schedule job", "the customer is told the time (was forced; now a tick, on by default)", /the customer gets an email with the/, ["schedule", /useState\(true\)[\s\S]*Email the customer the \{isMove \? "new " : ""\}time/], "port"],

  // ── New job: Scheduled start / end (CreatePanels JobCreatePanel) ──
  ["New job", "a start and end at ANY time, even outside the open times", /<label style=\{labelS\}>Scheduled start \(optional\)<\/label>/, ["picker", /Type a time instead[\s\S]*|data-slot-picker-typed-toggle/], "port"],
  ["New job", "the time is optional (a job can wait for a day)", /Scheduled end \(optional\)/, ["panels", /When \(optional\)<\/label>\s*<SlotPicker[\s\S]*?allowNone/], "port"],
  ["New job", "a time handed in by the calendar fills it in (Add job from a free time, Dashboard calendar)", /useState\(prefillJob\?\.scheduled_start \|\| ""\)/, ["panels", /useState\(prefillJob\?\.scheduled_start \|\| ""\)/], "port"],
  ["New job", "the job saves scheduled_start / scheduled_end (Create job and Save as draft)", /scheduled_start: scheduledStart \? new Date\(scheduledStart\)\.toISOString\(\) : null,/, ["panels", /scheduled_start: scheduledStart \? new Date\(scheduledStart\)\.toISOString\(\) : null,/], "port"],
  ["New job (Recurring)", "first occurrence date and time", /First occurrence date \*/, ["panels", /First occurrence date \*<\/label>\s*<SlotPicker/], "port"],
  ["New job (Recurring)", "first occurrence defaults to 9:00 today", /d\.setHours\(9, 0, 0, 0\)/, ["panels", /d\.setHours\(9, 0, 0, 0\)/], "port"],

  // ── The Schedule page's day view (DaySchedulePanel): kept as the calendar; Add job now opens New job with the shared picker ──
  ["Schedule > a day", "How long? and the open count", /How long\?/, ["day", /How long\?/], "port"],
  ["Schedule > a day", "jobs already on the day are blocks you can open", /onOpenEvent\(e\)/, ["day", /onOpenEvent\(e\)/], "port"],
  ["Schedule > a day", "double-click a free time to book it", /onDoubleClick=\{\(\) => slot && setBooking\(slot\)\}/, ["day", /onDoubleClick=\{\(\) => slot && setBooking\(slot\)\}/], "port"],
  ["Schedule > a day", "pick or CREATE the customer (the Job Board's launcher)", /<NewEntityLauncher/, ["day", /<NewEntityLauncher/], "port"],
];

test("Gate D: every row was in the old code (the list is generated from it, never typed from memory)", () => {
  for (const [screen, feature, oldRe] of PARITY) {
    const where = screen.startsWith("Schedule >") ? OLD.day : screen.startsWith("New job") ? OLD.panels : OLD.schedule;
    assert.match(where, oldRe, `${screen}: "${feature}" is not in the old code; fix the row`);
  }
});

test("Gate D: every port row is on the new screens (blocks the switch while one is missing)", () => {
  for (const [screen, feature, , [file, nowRe], decision] of PARITY) {
    assert.equal(decision, "port", `${screen}: "${feature}" marked ${decision} without Brandon's quoted yes`);
    assert.match(NOW[file], nowRe, `${screen}: "${feature}" is missing from the new screen (${file})`);
  }
});

test("one picker: Schedule job, Reschedule, New job and the recurring first visit all use SlotPicker; the quote's Schedule it opens Schedule job", () => {
  assert.match(NOW.schedule, /<SlotPicker/);
  assert.equal((NOW.panels.match(/<SlotPicker/g) || []).length, 3, "New job one-time and recurring, and New subscription's first job (7 Dec, scheduler everywhere)");
  assert.doesNotMatch(NOW.panels.slice(NOW.panels.indexOf("export function JobCreatePanel"), NOW.panels.indexOf("export function QuoteCreatePanel")), /type="datetime-local"/,
    "New job has no bare date boxes left (typed times live inside the picker)");
  assert.match(NOW.quote, /<ScheduleJobModal[\s\S]*jobId=\{q\.job\.job_id\}/);
  assert.match(NOW.job, /<ScheduleJobModal/);
});

test("the picker is the booking page's shape: Week | Month calendar, pick a day, Available times, <day>", () => {
  assert.match(NOW.calendar, /useState<CalendarView>\(opts\.initialView \|\| "week"\)/, "opens on the week");
  assert.match(NOW.picker, /<SchedulingCalendar\s/);
  assert.match(NOW.calendar, /data-scheduling-calendar-view=\{v\}/);
  assert.match(NOW.calendar, /\{v === "week" \? "Week" : "Month"\}/);
  assert.match(NOW.picker, /Available times, \{longDay\(day\)\}/);
  assert.match(NOW.calendar, /monthGrid\(cal\.cursor\)/, "the month grid is the booking page's 6-week grid");
});

test("Email the customer the time: a tick, on by default, sent as notify_customer", () => {
  assert.match(NOW.schedule, /const \[emailCustomer, setEmailCustomer\] = useState\(true\);/);
  assert.match(NOW.schedule, /notify_customer: emailCustomer,/);
  assert.match(NOW.schedule, /" · no email to the customer\."/);
  assert.match(NOW.job, /\$\{emailWords \|\| "The customer has been emailed\."\}/, "the job's green line says whether the customer was emailed");
});

test("pure: weeks start on Sunday, the month grid is 42 days, a step moves a week or a month", () => {
  const wed = new Date(2026, 11, 9);
  assert.equal(ymd(weekStartOf(wed)), "2026-12-06");
  assert.deepEqual(weekDays(weekStartOf(wed)).map(ymd), ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"]);
  const g = monthGrid(new Date(2026, 11, 1));
  assert.equal(g.length, 42);
  assert.equal(ymd(g[0]), "2026-11-29", "Dec 2026 starts on a Tuesday: two November days lead");
  assert.equal(ymd(stepCursor(weekStartOf(wed), "week", 1)), "2026-12-13");
  assert.equal(ymd(stepCursor(new Date(2026, 11, 1), "month", 1)), "2027-01-01");
  assert.equal(cursorLabel(new Date(2026, 11, 1), "month"), "December 2026");
  assert.equal(cursorLabel(weekStartOf(wed), "week"), "Dec 6 – Dec 12, 2026");
});

test("pure: open times only, earliest first; lengths snap to half hours", () => {
  const t = openTimes([
    { startUtc: "2026-12-09T20:00:00Z", endUtc: "x", available: true },
    { startUtc: "2026-12-09T15:00:00Z", endUtc: "x", available: true },
    { startUtc: "2026-12-09T16:00:00Z", endUtc: "x", available: false },
  ]);
  assert.deepEqual(t.map((s) => s.startUtc), ["2026-12-09T15:00:00Z", "2026-12-09T20:00:00Z"]);
  assert.equal(snapDuration(95), 90);
  assert.equal(snapDuration(null), 60);
  assert.equal(snapDuration(900), 480);
  assert.equal(PICKER_DURATIONS[0], 30);
  assert.equal(PICKER_DURATIONS.at(-1), 480);
  assert.equal(durationLabel(90), "1 hr 30 min");
  const s = new Date(2026, 11, 9, 13, 0).toISOString();
  const e = new Date(2026, 11, 9, 14, 0).toISOString();
  assert.equal(pickedLabel(s, e), "Wed, Dec 9, 1:00 PM – 2:00 PM");
  assert.equal(localInput(s), "2026-12-09T13:00");
});

test("quote window: the customer card, the job line, View job and Schedule it after Mark accepted", () => {
  assert.match(NOW.quote, /data-quote-customer/);
  for (const f of ["q.customer.name", "q.customer.company_name", "q.customer.email", "q.customer.phone", "quoteServiceAddresses(q)"]) assert.ok(NOW.quote.includes(f), f);
  assert.match(NOW.quote, /q\.status === "accepted" && q\.job && \(\s*<Button variant="secondary" onClick=\{\(\) => setViewJob\(true\)\} data-quote-view-job>View job<\/Button>/);
  assert.match(NOW.quote, /\{q\.job\.scheduled_start \? "Reschedule" : "Schedule it"\}/);
  assert.match(NOW.quote, /<CustomerModalLazy\s+focusJobId=\{q\.job\.job_id\}/);
});
