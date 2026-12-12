// The ONE scheduling picker everywhere (7 Dec 2026, second pass), and Gate D for
// every screen it reached.
//
// Brandon, 7 Dec 2026: "the scheduler should show the calendar even if it's a
// weekly calendar and then you can switch it, then you pick a date and the
// available times show up, just like on book.getida.ai. One UI for all the shared
// pieces. All scheduling should follow the same trusted UI, that goes for
// anything that we've already done."
//
// 1. One source: the calendar card and the times grid
//    (src/components/oliver/scheduling/{calendarLib.ts, SchedulingCalendar.tsx})
//    are byte-identical in the booking site (oliver-ops) and the customer app; the
//    same hash is pinned in each repo's scheduling-calendar test, and
//    scripts/sync-scheduling-calendar.mjs copies the Portal's (the source) over.
// 2. Gate D (WORK_PROCESS section 9): each screen's features, read from its code
//    BEFORE the change (test/fixtures/parity-scheduling-everywhere-1207, from
//    review/1117 c163cb9b), each still on the new screen. Every row is "port".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { sharedHash } from "../scripts/sync-scheduling-calendar.mjs";

const lf = (s) => s.replace(/\r\n/g, "\n");
const src = (f) => lf(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const old = (f) => src(`test/fixtures/parity-scheduling-everywhere-1207/${f}.old.tsx.txt`);

/** The one source. Same bytes in the Portal, oliver-ops (book.getida.ai) and the customer app. */
const SCHEDULING_CALENDAR_SHA256 = "174bda64641654bb3f08fd38e19aeef647a787111569ee953b080cbb81f4fbc9";

const OLD = {
  job: old("JobDetailPanel"), sub: old("SubscriptionDetailPanel"), req: old("OliverServiceRequestsPage"),
  panels: old("CreatePanels"), rail: old("NeedsSchedulingRail"), page: old("OliverSchedulePage"), picker: old("SlotPicker"),
};
const NOW = {
  job: src("src/components/oliver/customer/JobDetailPanel.tsx"),
  sub: src("src/components/oliver/customer/SubscriptionDetailPanel.tsx"),
  req: src("src/pages/oliver/OliverServiceRequestsPage.tsx"),
  panels: src("src/components/oliver/customer/CreatePanels.tsx"),
  rail: src("src/components/oliver/NeedsSchedulingRail.tsx"),
  page: src("src/pages/oliver/OliverSchedulePage.tsx"),
  picker: src("src/components/oliver/scheduling/SlotPicker.tsx"),
  calendar: src("src/components/oliver/scheduling/SchedulingCalendar.tsx"),
  lib: src("src/components/oliver/scheduling/calendarLib.ts"),
  modal: src("src/components/oliver/ScheduleJobModal.tsx"),
};

test("one source: the shared calendar's hash is the one pinned in the booking site and the customer app", () => {
  assert.equal(sharedHash(new URL("../src/components/oliver/scheduling/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), SCHEDULING_CALENDAR_SHA256,
    "The shared calendar changed: run node scripts/sync-scheduling-calendar.mjs <oliver-ops> and <oliver-customer-portal>, " +
    "then update SCHEDULING_CALENDAR_SHA256 here and in both repos' test/scheduling-calendar-1207.test.mjs.");
  // The shared file imports only React and its sibling, so it builds in all three apps.
  for (const [name, s] of [["calendar", NOW.calendar], ["lib", NOW.lib]]) {
    const imports = [...s.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(imports.filter((i) => i !== "react" && i !== "./calendarLib"), [], `${name} imports something only the Portal has`);
  }
  assert.ok(createHash, "node:crypto");
});

// [screen, feature, [old, regex], [now, regex]]
const PARITY = [
  // ── Customer window > Jobs > a job > Edit details ──
  ["Edit details", "Title", ["job", /<span[^>]*>Title<\/span>/], ["job", /<span[^>]*>Title<\/span>/]],
  ["Edit details", "Scheduled start and end at ANY time", ["job", /type="datetime-local" value=\{eStart\}/], ["job", /<SlotPicker[\s\S]*?allowTypedTime[\s\S]*?allowNone/]],
  ["Edit details", "the time can be cleared (start and end sent as null)", ["job", /scheduled_start: eStart \? new Date\(eStart\)\.toISOString\(\) : null,/], ["job", /scheduled_start: eTime \? eTime\.startUtc : null,\s*scheduled_end: eTime \? eTime\.endUtc : null,/]],
  ["Edit details", "opens filled with the job's own start and end", ["job", /setEStart\(toLocalDtInput\(job\.scheduledDate\)\)/], ["job", /setETime\(job\.scheduledDate\s*\? \{ startUtc: new Date\(job\.scheduledDate\)\.toISOString\(\)/]],
  ["Edit details", "Team notes (internal)", ["job", /Team notes \(internal\)/], ["job", /Team notes \(internal\)/]],
  ["Edit details", "Save details / Saving… / Cancel", ["job", /\{saving \? "Saving…" : "Save details"\}/], ["job", /\{saving \? "Saving…" : "Save details"\}[\s\S]{0,40}|Cancel<\/Button>[\s\S]*\{saving \? "Saving…" : "Save details"\}/]],
  ["Edit details", "Details saved", ["job", /setToast\("Details saved"\)/], ["job", /"Details saved"/]],
  ["Edit details", "a moved time emails the customer (now a tick, on by default)", ["job", /scheduled_start: eStart/], ["job", /notify_customer: eEmail,[\s\S]*Email the customer the \{job\.scheduledDate \? "new " : ""\}time/]],
  ["Edit details", "Edit details beside Schedule job / Reschedule in Quick actions", ["job", /onClick=\{p\.startEditDetails\}>Edit details<\/Button>/], ["job", /onClick=\{p\.startEditDetails\}>Edit details<\/Button>/]],

  // ── Customer window > Subscriptions > a subscription > Reschedule next billing ──
  ["Reschedule next billing", "the button and Cancel reschedule", ["sub", /\{reschedOpen \? "Cancel reschedule" : "Reschedule next billing"\}/], ["sub", /\{reschedOpen \? "Cancel reschedule" : "Reschedule next billing"\}/]],
  ["Reschedule next billing", "opens on the current period end + 7 days", ["sub", /seed\.setDate\(seed\.getDate\(\) \+ 7\);/], ["sub", /seed\.setDate\(seed\.getDate\(\) \+ 7\);[\s\S]*reschedCal\.setDay\(day\)/]],
  ["Reschedule next billing", "no pro-rating, the cadence runs from the new date", ["sub", /billing cadence keeps running from there: no pro-rating\./], ["sub", /billing cadence keeps running from there: no pro-rating\./]],
  ["Reschedule next billing", "pick any future date", ["sub", /type="datetime-local" value=\{reschedDate\}/], ["sub", /<SchedulingCalendar cal=\{reschedCal\} minDay=\{reschedMin\} maxDay=\{reschedMax\}/]],
  ["Reschedule next billing", "Confirm reschedule / Rescheduling…", ["sub", /\{busy === "reschedule" \? "Rescheduling…" : "Confirm reschedule"\}/], ["sub", /\{busy === "reschedule" \? "Rescheduling…" : "Confirm reschedule"\}/]],
  ["Reschedule next billing", "sends next_billing_date", ["sub", /body: \{ next_billing_date: new Date\(reschedDate\)\.toISOString\(\) \}/], ["sub", /body: \{ next_billing_date: when\.toISOString\(\) \}/]],
  ["Reschedule next billing", "not on a canceled subscription", ["sub", /\{reschedOpen && !isCanceled && \(/], ["sub", /\{reschedOpen && !isCanceled && \(/]],

  // ── Customers > Service Requests > a request > Reschedule ──
  ["Service request reschedule", "New start time", ["req", /label="New start time"/], ["req", /New start time \(\{originalMinutes\} min/]],
  ["Service request reschedule", "any time (the box took any)", ["req", /type="datetime-local"\s*value=\{newStart\}/], ["req", /<SlotPicker[\s\S]*?allowTypedTime/]],
  ["Service request reschedule", "keeps the request's own length", ["req", /Compute end from start \+ same duration as original\./], ["req", /Compute end from start \+ same duration as original\.[\s\S]*const end = new Date\(start\.getTime\(\) \+ originalDuration\);/]],
  ["Service request reschedule", "Pick a new start time. when none", ["req", /Pick a new start time\./], ["req", /if \(!newTime\) \{ setError\("Pick a new start time\."\); return; \}/]],
  ["Service request reschedule", "Send new time / Saving… / Cancel", ["req", /\{busy === "reschedule" \? "Saving…" : "Send new time"\}/], ["req", /\{busy === "reschedule" \? "Saving…" : "Send new time"\}/]],
  ["Service request reschedule", "PATCH /booking/slots/:id/reschedule with start and end", ["req", /api\.patch\(`\/booking\/slots\/\$\{row\.id\}\/reschedule`/], ["req", /api\.patch\(`\/booking\/slots\/\$\{row\.id\}\/reschedule`/]],
  ["Service request", "Confirm booking / Decline stay as they were", ["req", /Confirm booking[\s\S]*Decline/], ["req", /Confirm booking[\s\S]*Decline/]],

  // ── Customer window > New subscription > First job start date ──
  ["New subscription", "First job start date *", ["panels", /First job start date \*/], ["panels", /First job start date \*<\/label>\s*<SlotPicker/]],
  ["New subscription", "defaults to 9:00 today", ["panels", /useState<string>\(defaultStartDate\(\)\)/], ["panels", /useState<string>\(defaultStartDate\(\)\)/]],
  ["New subscription", "any time (outside the open times too)", ["panels", /type="datetime-local" value=\{startDate\}/], ["panels", /onChange=\{\(t\) => setStartDate\(t \? localInput\(t\.startUtc\) : ""\)\}\s*allowTypedTime/]],
  ["New subscription", "the first job is made at that time", ["panels", /A scheduled job will be auto-created for this date when the subscription is saved\./], ["panels", /A scheduled job will be auto-created for this date when the subscription is saved\./]],
  ["New subscription", "start_date sent", ["panels", /start_date: new Date\(startDate\)\.toISOString\(\),/], ["panels", /start_date: new Date\(startDate\)\.toISOString\(\),/]],
  ["New subscription", "a start date is required", ["panels", /Pick a start date for the first job\./], ["panels", /Pick a start date for the first job\./]],
  ["New subscription", "Free trial days", ["panels", /Free trial days \(optional\)/], ["panels", /Free trial days \(optional\)/]],

  // ── Schedule > Needs scheduling on a phone ──
  ["Needs scheduling (phone)", "schedule a queued job from a phone, without dragging", ["rail", /Schedule for/], ["rail", /onClick=\{\(\) => setScheduling\(j\)\}[\s\S]*Schedule it\s*<\/button>/]],
  ["Needs scheduling (phone)", "a 44px target", ["rail", /min-h-\[44px\]/], ["rail", /min-h-\[44px\] w-full/]],
  ["Needs scheduling (phone)", "names the job for a screen reader", ["rail", /aria-label=\{`Schedule \$\{j\.title \|\| "this job"\}/], ["rail", /aria-label=\{`Schedule \$\{j\.title \|\| "this job"\}/]],
  ["Needs scheduling (phone)", "on a phone, and on a computer since Codex 7 Dec 2026 (drag still works there)", ["page", /isPhone \? \(/], ["page", /isPhone \? \([\s\S]*onScheduled=\{railScheduled\}[\s\S]*draggable|isPhone \? \([\s\S]*onScheduled=\{railScheduled\}[\s\S]*<NeedsSchedulingRail reloadKey=\{reloadKey\} locationId=\{loc\.selectedLocationId\} onScheduled=\{railScheduled\} \/>/]],
  ["Needs scheduling (phone)", "the queue and the calendar refresh after", ["page", /setReloadKey\(\(k\) => k \+ 1\);\s*loadKpis\(\);/], ["page", /const railScheduled = \(jobId: string, startIso: string, words: string\) => \{[\s\S]*?setReloadKey\(\(k\) => k \+ 1\);\s*loadKpis\(\);/]],
  ["Needs scheduling (phone)", "offers who should take it", ["page", /if \(!prev\) setJustScheduled\(\{ jobId, dateYmd \}\);/], ["page", /setJustScheduled\(\{ jobId, dateYmd: ymd\(start\) \}\);/]],
  ["Needs scheduling (phone)", "says when it was booked (the time picked, not a 9:00 AM guess)", ["page", /Scheduled for \$\{start\.toLocaleDateString\(\)\} at 9:00 AM\./], ["page", /`Scheduled for \$\{start\.toLocaleDateString\(\)\} at \$\{start\.toLocaleTimeString/]],
  ["Needs scheduling (desktop)", "drag a card onto a day still works", ["page", /onDropJob=\{scheduleJobOnDay\}/], ["page", /onDropJob=\{scheduleJobOnDay\}/]],

  // ── The picker itself moved onto the shared calendar (nothing lost) ──
  ["SlotPicker", "Today button", ["picker", />\s*Today\s*<\/button>/], ["calendar", />\s*Today\s*<\/button>/]],
  ["SlotPicker", "Week | Month tabs", ["picker", /\{v === "week" \? "Week" : "Month"\}/], ["calendar", /\{v === "week" \? "Week" : "Month"\}/]],
  ["SlotPicker", "week days say N open / full / ? / …", ["picker", /r === undefined \? "…" : r === "error" \? "\?" : n \? `\$\{n\} open` : "full"/], ["lib", /if \(c === undefined\) return "…";\s*if \(c === "error"\) return "\?";\s*return c > 0 \? `\$\{c\} open` : "full";/]],
  ["SlotPicker", "screen reader hears the day and its open count", ["picker", /`, \$\{n\} open`/], ["calendar", /`, \$\{c\} open`/]],
  ["SlotPicker", "the month grid loads only the picked day", ["picker", /else void loadDays\(\[day\]\);/], ["picker", /else void loadDays\(\[day\]\);/]],
  ["SlotPicker", "days outside the month are not pickable", ["picker", /disabled=\{disabled \|\| !inMonth\}/], ["calendar", /disabled=\{disabled \|\| !allowed\}/]],
  ["SlotPicker", "past days greyed in the month", ["picker", /d < today \? "text-slate-400/], ["calendar", /d < today \? "text-slate-400/]],
  ["SlotPicker", "Picked: <time> line", ["picker", /Picked: \{pickedLabel\(value\.startUtc, value\.endUtc\)\}/], ["picker", /Picked: \{pickedLabel\(value\.startUtc, value\.endUtc\)\}/]],
  ["SlotPicker", "Type a time instead / Pick from open times", ["picker", /\{typed \? "Pick from open times" : "Type a time instead"\}/], ["picker", /\{typed \? "Pick from open times" : "Type a time instead"\}/]],
  ["SlotPicker", "No time yet", ["picker", /No time yet\s*<\/button>/], ["picker", /No time yet\s*<\/button>/]],
];

test("Gate D: every row was in the old code (the list is generated from it, never typed from memory)", () => {
  for (const [screen, feature, [f, re]] of PARITY) assert.match(OLD[f], re, `${screen}: "${feature}" is not in the old code; fix the row`);
});

test("Gate D: every port row is on the new screens (blocks the switch while one is missing)", () => {
  for (const [screen, feature, , [f, re]] of PARITY) assert.match(NOW[f], re, `${screen}: "${feature}" is missing (${f})`);
});

test("no owner screen picks a time for work in a bare date box any more (the typed time lives inside the picker)", () => {
  for (const [name, s] of [["Edit details", NOW.job], ["Service request", NOW.req], ["Subscription", NOW.sub], ["Needs scheduling", NOW.rail]]) {
    assert.doesNotMatch(s, /type="(datetime-local|date|time)"/, `${name} still has a date box`);
  }
  const subPanel = NOW.panels.slice(NOW.panels.indexOf("export function SubscriptionCreatePanel"));
  assert.doesNotMatch(subPanel.slice(0, subPanel.indexOf("function BillingMethodPicker")), /type="datetime-local"/, "New subscription's first job has no date box");
  assert.match(NOW.rail, /<ScheduleJobModal/, "the phone's Schedule opens Schedule job, the ONE picker");
  assert.doesNotMatch(NOW.rail, /onPickDate/, "the date-box hook is gone");
  assert.match(NOW.picker, /<SchedulingCalendar\s/);
  assert.match(NOW.picker, /<TimesGrid\s/);
  assert.ok(existsSync(new URL("../scripts/sync-scheduling-calendar.mjs", import.meta.url)));
});

test("Edit details tells the owner whether the customer was emailed when the time moved", () => {
  assert.match(NOW.job, /setToast\(moved \? `Details saved\. \$\{emailOutcomeWords\(eEmail, saved\?\.schedule_notice \?\? null\)\}` : "Details saved"\)/);
  assert.match(NOW.modal, /export function emailOutcomeWords/);
});
