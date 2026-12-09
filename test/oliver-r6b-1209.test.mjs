// Codex money-loop r6 follow-up (9 Dec 2026), branch rv/oliver-r5-1209. Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { overlapNote } from "../src/lib/oliver/jobOverlaps.ts";
import { pickerRowTypeLabel, orderPickerRows } from "../src/lib/customerModel.ts";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const others = [{ id: "a", label: "Dana", start: new Date(2026, 11, 15, 8).toISOString() }];

test("1. '(you chose this)' only on a job booked with Book it anyway", () => {
  assert.equal(overlapNote(others), "Overlaps Dana's 8:00 AM job");
  assert.equal(overlapNote(others, false), "Overlaps Dana's 8:00 AM job");
  assert.equal(overlapNote(others, null), "Overlaps Dana's 8:00 AM job");
  assert.equal(overlapNote(others, true), "Overlaps Dana's 8:00 AM job (you chose this)");
});

test("1b. the choice is stored on the job and carried to every view", () => {
  const pk = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(pk, /overridden\?: boolean/);
  assert.match(pk, /problems\.length && anyway \? \{ overridden: true \}/);
  const cp = src("src/components/oliver/customer/CreatePanels.tsx");
  assert.match(cp, /schedule_overlap_chosen: true/);
  assert.equal((cp.match(/\.\.\.overlapBody/g) || []).length, 2);
  assert.match(src("src/components/UnifiedCalendarGrid.tsx"), /overlapNote\(overlaps\.get\(e\.id\), e\.overlap_chosen\)/);
  assert.match(src("src/components/oliver/DaySchedulePanel.tsx"), /overlapNote\(dayOverlaps\.get\(e\.id\), e\.overlap_chosen\)/);
  assert.match(src("src/components/oliver/customer/JobOverlapBadge.tsx"), /overlapChosen/);
  assert.match(src("src/components/oliver/ScheduleJobModal.tsx"), /slot\.overridden \? \{ schedule_overlap_chosen: true \}/);
  assert.match(src("src/components/oliver/customer/JobDetailPanel.tsx"), /eTime\?\.overridden \? \{ schedule_overlap_chosen: true \}/);
  const jobs = readFileSync(new URL("../../ol5-oliver/routes/jobs.js", import.meta.url), "utf8");
  assert.match(jobs, /schedule_overlap_chosen = @overlapChosen/);
  assert.match(jobs, /@serviceOfferingId, @returnOfJobId, @overlapChosen/);
  assert.match(readFileSync(new URL("../../ol5-oliver/routes/calendarUnified.js", import.meta.url), "utf8"), /overlap_chosen:/);
  assert.match(readFileSync(new URL("../../ol5-oliver/lib/internalAvailability.js", import.meta.url), "utf8"), /overlapChosen/);
  assert.match(readFileSync(new URL("../../ol5-oliver/db/migrations/380_job_schedule_overlap_chosen.sql", import.meta.url), "utf8"), /schedule_overlap_chosen BIT NOT NULL/);
});

const quinnP = { customer_kind: "person", name: "Quinn Zzthree", matched_contact: null };
const quinnC = { customer_kind: "company", name: "Example", matched_contact: "Quinn Zzthree" };

test("2. a person with both records is listed twice with their type, homeowner first when the name matches", () => {
  assert.equal(pickerRowTypeLabel(quinnP), "Homeowner");
  assert.equal(pickerRowTypeLabel(quinnC), "Business (Quinn)");
  assert.equal(pickerRowTypeLabel({ customer_kind: "company", name: "Acme", matched_contact: null }), "Business");
  // the server sorts by name, so "Example" arrives before "Quinn Zzthree"
  assert.deepEqual(orderPickerRows([quinnC, quinnP], "quinn").map((r) => r.customer_kind), ["person", "company"]);
  // with no typed name nothing moves
  assert.deepEqual(orderPickerRows([quinnC, quinnP], "").map((r) => r.customer_kind), ["company", "person"]);
  const pk = src("src/components/customers/CustomerLocationPicker.tsx");
  assert.match(pk, /orderPickerRows\(results, typed\)/);
  assert.match(pk, /data-picker-row-type/);
  // picking the homeowner row opens the window as Homeowner, in all three places the picker is used
  assert.match(src("src/components/oliver/customer/NewEntityLauncher.tsx"), /viewAs: picked\.customer\.kind === "person" \? "homeowner" : "business"/);
  assert.match(src("src/pages/oliver/OliverJobBoardPage.tsx"), /pendingNew\.subject\?\.viewAs/);
  assert.match(src("src/components/oliver/DaySchedulePanel.tsx"), /viewAs=\{pending\.subject\?\.viewAs\}/);
  assert.match(src("src/components/oliver/customer/CalendarModal.tsx"), /viewAs=\{prefillSubject\?\.viewAs\}/);
});
