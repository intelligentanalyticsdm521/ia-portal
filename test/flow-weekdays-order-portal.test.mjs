// The clock start's "Every week on these days" and "Who goes first", the
// Portal's part (27 Oct 2026; platform-api c5ffd97 catalogSeed):
//   D  Repeat "Every week on these days" shows Days (Mon..Sun boxes), stores
//      the ticked days as [2, 3, 4], and the Trigger card says "Every Tuesday,
//      Wednesday and Thursday at 9:00 AM"; the other Repeats read as before;
//   O  "Who goes first" (Highest score / Oldest first) shows for New leads, a
//      list or a tag, reads Highest score for new leads when nothing was
//      picked, and the trigger line says it after the per-run limit.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; each RED):
//   M1 scheduleWords: weekly_days read as weekly             -> D "the Trigger card" RED
//   M2 fromFormValue: weekdays kept as the "2,3,4" string    -> D "stored as days" RED
//   M3 orderWords: ignore the rule's default                 -> O "the trigger line" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseForm, visibleFields, missingRequired, scheduleWords, triggerWords, fromFormValue, toFormValue, weekdayList, WEEKDAY_BOXES, orderWords, perRunWords } from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

// The rows as platform-api's catalog sends them (lib/flows/catalogSeed.js SCHEDULE_FIELDS, whoEntersFields).
const day = (repeat) => ({ key: "weekday", label: "Day", type: "weekday", when: { repeat }, required_when_shown: true });
const ORDER = [{ value: "score_desc", label: "Highest score" }, { value: "oldest_first", label: "Oldest first" }];
const order = (rule, dflt) => ({ key: "order", label: "Who goes first", type: "select", default: dflt, when: { rule }, options: ORDER });
const SCHEDULE_FORM = JSON.stringify([
  { key: "repeat", label: "Repeat", type: "select", default: "weekly", options: [{ value: "weekly", label: "Weekly" }, { value: "weekly_days", label: "Every week on these days" }, { value: "daily", label: "Daily" }, { value: "monthly_weekday", label: "Monthly on a weekday (for example the last Thursday)" }, { value: "monthly_day", label: "Monthly on a day of the month" }] },
  day(""), day("weekly"),
  { key: "weekdays", label: "Days", type: "weekdays", when: { repeat: "weekly_days" }, required_when_shown: true },
  { key: "time", label: "Time", type: "time", required: true },
  { key: "rule", label: "Who enters", type: "select", required: true, options: [{ value: "new_leads_days", label: "New leads from the last few days" }, { value: "on_list", label: "People on a list" }, { value: "has_tag", label: "People with a tag" }, { value: "stage_is", label: "People in a lifecycle status" }] },
  { key: "days", label: "How many days back", type: "days", when: { rule: "new_leads_days" }, required_when_shown: true },
  { key: "list_id", label: "List", type: "list", when: { rule: "on_list" }, required_when_shown: true },
  { key: "tag", label: "Tag", type: "tag", when: { rule: "has_tag" }, required_when_shown: true },
  order("new_leads_days", "score_desc"), order("on_list", "oldest_first"), order("has_tag", "oldest_first"),
  { key: "max_per_run", label: "How many people each run (leave empty for everyone)", type: "number", min: 1, max: 5000 },
]);
const form = parseForm(SCHEDULE_FORM);
const keysShown = (cfg) => visibleFields(form, cfg).map((f) => f.key);
const SCHEDULE = { step_key: "spark.start_schedule", connector_key: "spark", kind: "start", display_name: "On a schedule", description: "", form, outcomes: [], feature_key: null, allowed: true, needs: null, category: "trigger" };

/* ── D ─────────────────────────────────────────────────────────────────── */

test("D: Every week on these days shows Days (the Mon..Sun boxes) and asks for at least one", () => {
  const f = form.find((x) => x.key === "weekdays");
  assert.equal(f.type, "weekdays", "the builder knows the type (not read as text)");
  assert.deepEqual(keysShown({ repeat: "weekly_days", rule: "stage_is" }), ["repeat", "weekdays", "time", "rule", "max_per_run"]);
  assert.deepEqual(keysShown({ repeat: "weekly", rule: "stage_is" }), ["repeat", "weekday", "time", "rule", "max_per_run"], "Weekly keeps its one day");
  assert.deepEqual(missingRequired(form, { repeat: "weekly_days", weekdays: [], time: "09:00", rule: "stage_is" }), ["Days"]);
  assert.deepEqual(missingRequired(form, { repeat: "weekly_days", weekdays: [2, 3, 4], time: "09:00", rule: "stage_is" }), []);
  assert.deepEqual(WEEKDAY_BOXES.map((b) => b.short), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
});

test("D: the ticked days are stored as days ([2, 3, 4]), each once, Monday first; the box reads them back", () => {
  const f = form.find((x) => x.key === "weekdays");
  assert.deepEqual(fromFormValue(f, "4,2,3,2"), [2, 3, 4]);
  assert.deepEqual(fromFormValue(f, "0,1"), [1, 0], "Sunday last, as the boxes");
  assert.deepEqual(fromFormValue(f, ""), []);
  assert.equal(toFormValue(f, [2, 3, 4]), "2,3,4");
  assert.deepEqual(weekdayList([9, "x", 5]), [5]);
});

test("D: the Trigger card says the days in words; the other Repeats read as before", () => {
  assert.equal(scheduleWords({ repeat: "weekly_days", weekdays: [2, 3, 4], time: "09:00" }), "Every Tuesday, Wednesday and Thursday at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "weekly_days", weekdays: [1, 5], time: "17:30" }), "Every Monday and Friday at 5:30 PM");
  assert.equal(scheduleWords({ repeat: "weekly_days", weekdays: [0], time: "09:00" }), "Every Sunday at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "weekly_days", weekdays: [], time: "09:00" }), "Every week on (pick the days) at 9:00 AM");
  assert.equal(scheduleWords({ weekday: 2, time: "09:00" }), "Every Tuesday at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "daily", time: "09:00" }), "Every day at 9:00 AM");
  assert.equal(scheduleWords({ repeat: "monthly_day", day_of_month: 15, time: "10:00" }), "Monthly on day 15 at 10:00 AM");
  assert.equal(triggerWords(SCHEDULE, { repeat: "weekly_days", weekdays: [2, 3, 4], time: "09:00", rule: "stage_is" }), "When this runs: every Tuesday, Wednesday and Thursday at 9:00 AM");
});

test("D: the builder draws a box per day for a weekdays field", () => {
  const src = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(src, /if \(field\.type === "weekdays"\) \{/);
  assert.match(src, /WEEKDAY_BOXES\.map\(\(b\) => \(/);
  assert.match(src, /type="checkbox" checked=\{on\.includes\(b\.value\)\} data-weekday=\{b\.value\}/);
});

/* ── O ─────────────────────────────────────────────────────────────────── */

test("O: Who goes first shows for new leads, a list or a tag, with the rule's default; not for other rules", () => {
  assert.ok(keysShown({ rule: "new_leads_days" }).includes("order"));
  assert.ok(keysShown({ rule: "on_list" }).includes("order"));
  assert.ok(keysShown({ rule: "has_tag" }).includes("order"));
  assert.ok(!keysShown({ rule: "stage_is" }).includes("order"));
  const shown = (rule) => visibleFields(form, { rule }).find((f) => f.key === "order");
  assert.equal(shown("new_leads_days").default, "score_desc", "new leads read Highest score when nothing was picked");
  assert.equal(shown("on_list").default, "oldest_first");
  assert.deepEqual(shown("new_leads_days").options.map((o) => o.label), ["Highest score", "Oldest first"]);
});

test("O: the trigger line says who goes first after the per-run limit", () => {
  assert.equal(orderWords({ rule: "new_leads_days" }), ", highest score first");
  assert.equal(orderWords({ rule: "new_leads_days", order: "oldest_first" }), ", oldest first");
  assert.equal(orderWords({ rule: "on_list" }), ", oldest first");
  assert.equal(orderWords({ rule: "stage_is", order: "score_desc" }), "");
  assert.equal(perRunWords({ rule: "new_leads_days", max_per_run: 25 }), " · up to 25 people each run, highest score first");
  assert.equal(perRunWords({ rule: "new_leads_days" }), "", "no limit: everyone enters, so the order is not said");
  assert.equal(
    triggerWords(SCHEDULE, { repeat: "weekly_days", weekdays: [2, 3, 4], time: "09:00", rule: "new_leads_days", days: 7, max_per_run: 25, include_inbox_leads: true }),
    "When this runs: every Tuesday, Wednesday and Thursday at 9:00 AM · up to 25 people each run, highest score first · Lead Inbox leads too",
  );
});
