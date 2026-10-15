// Process-flow phase 4, the Portal's part (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13
// section 7.2, Brandon 15 Oct 2026: "We should be copying a lot of the power
// automate functionality here"). Built ON the three-pane builder already on
// production (T-FB1/T-FB4/T-FB5): no palette, no second grouping, no list of
// steps of the Portal's own. This file proves, over pure code:
//   G  every new step lands in the right LIBRARY_GROUPS group with the
//      catalog's category column AND without it (the key rules are only the
//      fallback; the column always wins);
//   F  the new form_json field types are read tolerantly (record_date, flow,
//      playbook, channels, field, stars, hours and their aliases), start with
//      sensible values, and turn into config values and back;
//   W  the Trigger card's words for a date on a record and a card line for
//      every new step (what it does with what is filled in, never the key);
//   P  "start another workflow" lists only the business's switched-on flows and
//      never the flow being built; "run a chat playbook" lists the chat workflows;
//   B  a click on the canvas's own background (target === currentTarget) is the
//      only click that closes the selection;
//   D  the Journeys page guide names the groups' highlights in one sentence and
//      the "Build the Leads Marketing journey" tour (T-FB3) is not built yet.
// The builder itself is rendered and clicked in test/flow-builder-phase4-render.test.mjs.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; all RED, 15 Oct 2026), one per guard:
//   M1 stepCategory: drop "start_flow|start_another|enter_flow|enroll_flow|run_flow" from the control rule -> G "without the column" RED
//   M2 stepCategory: ignore the column (delete the column line)                       -> G "the column wins" RED
//   M3 fieldTypeOf: return "text" for every alias                                     -> F "aliases" RED
//   M4 defaultConfig: drop the record_date days/direction carry                       -> F "a date on a record starts at 1 day before" RED
//   M6 recordDatePhrase: always "a", never "an"                                       -> W "with a and an" RED
//   M7 triggerWords: drop the record-date line                                        -> W "the Trigger card" RED
//   M8 stepSummary: drop the phase4Summary call                                       -> W "a line for every new step" RED
//   M9 flowChoices: drop the self check                                               -> P "never this flow" RED
//   M10 flowChoices: drop the status === "active" check                               -> P "only switched-on" RED
//   M11 isBackgroundClick: return true                                                -> B RED
//   M12 fieldChoices: never read READ_FIELD_CHOICES                                   -> P "Field equals offers" RED
//   (M5, missingRequired with an empty list, survived: String([]) is already "", so the
//   extra list check was not needed and was taken out; the test stays as a pin.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizeCatalog, catalogIndex, parseForm, fieldTypeOf, defaultConfig, toFormValue, fromFormValue, missingRequired,
  stepCategory, libraryGroupOf, LIBRARY_GROUPS, triggerWords, stepSummary,
  recordDateParts, recordDatePhrase, RECORD_DATE_OPTIONS, channelList, hoursValue, hoursWords,
  flowChoices, playbookChoices, isBackgroundClick, fieldChoices, READ_FIELD_CHOICES,
} from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const F = (fields) => JSON.stringify(fields);
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

// -- G: the groups ---------------------------------------------------------------
//
// The phase-4 step list (SCOPE 7.2). The first block is the keys
// FLOW_ENGINE_API_2026-10-14.md's phase-4 section names (platform-api builder,
// 15 Oct 2026, written in the same round as this file; migration 065 carries
// the rows and their category column); the rest are other spellings a row may
// use. Every one must land in the same group with and without the column.
const NEW_STEPS = [
  // the keys of FLOW_ENGINE_API's phase-4 section
  { keys: ["oliver.start_record_date"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["oliver.wait_record_date"], kind: "wait", category: "timing", group: "timing" },
  { keys: ["global.start_flow"], kind: "action", category: "control", group: "timing" },
  { keys: ["global.inside_hours"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["global.has_plan"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["spark.read_field", "oliver.read_field"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["spark.send_sms"], kind: "action", category: "message", group: "messages" },
  { keys: ["global.notify_owner"], kind: "action", category: "message", group: "messages" },
  { keys: ["spark.add_note", "spark.add_to_list", "spark.remove_from_list", "spark.create_deal", "oliver.create_service_request"], kind: "action", category: "people", group: "people" },
  { keys: ["spark.run_playbook"], kind: "action", category: "agent", group: "agents" },
  { keys: ["oliver.review_stars"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["spark.start_chat_message"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["stella.start_expense_booked", "stella.start_month_closed", "stella.start_report_due", "arion.start_page_published"], kind: "start", category: "trigger", group: "triggers" },
  // other spellings of the same steps, and SCOPE 7.2's "ask ARGUS to research" (no row yet)
  // triggers (kind start)
  { keys: ["oliver.start_record_date", "global.start_record_date", "oliver.start_date_on_record"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["stella.start_expense_booked"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["stella.start_month_closed"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["stella.start_report_due"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["arion.start_page_published"], kind: "start", category: "trigger", group: "triggers" },
  { keys: ["spark.start_chat_message"], kind: "start", category: "trigger", group: "triggers" },
  // conditions (kind split)
  { keys: ["global.split_field_equals", "spark.split_field_equals"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["global.split_business_hours", "global.split_inside_hours"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["global.split_has_plan", "global.split_has_product"], kind: "split", category: "condition", group: "conditions" },
  { keys: ["global.split_review_stars", "arion.split_review_stars"], kind: "split", category: "condition", group: "conditions" },
  // messages
  { keys: ["spark.send_text", "spark.send_sms"], kind: "action", category: "message", group: "messages" },
  { keys: ["global.notify_me", "global.notify_owner", "argus.notify_owner"], kind: "action", category: "message", group: "messages" },
  // people and records
  { keys: ["spark.add_note"], kind: "action", category: "people", group: "people" },
  { keys: ["spark.add_to_list"], kind: "action", category: "people", group: "people" },
  { keys: ["spark.remove_from_list"], kind: "action", category: "people", group: "people" },
  { keys: ["spark.create_deal"], kind: "action", category: "people", group: "people" },
  { keys: ["oliver.create_service_request"], kind: "action", category: "people", group: "people" },
  // agents
  { keys: ["argus.run_chat_playbook", "spark.run_playbook"], kind: "action", category: "agent", group: "agents" },
  { keys: ["argus.ask_research", "argus.research"], kind: "action", category: "agent", group: "agents" },
  // timing and control
  { keys: ["global.wait_until_date", "global.wait_record_date"], kind: "wait", category: "timing", group: "timing" },
  { keys: ["global.wait_until_date", "oliver.wait_record_date"], kind: "action", category: "timing", group: "timing" },
  { keys: ["global.start_workflow", "global.start_another_flow", "global.enter_flow", "global.start_flow"], kind: "action", category: "control", group: "timing" },
];

test("G: every phase-4 step lands in its group WITH the catalog's category column", () => {
  for (const s of NEW_STEPS) {
    for (const step_key of s.keys) {
      assert.equal(libraryGroupOf({ step_key, kind: s.kind, category: s.category }), s.group, `${step_key} with the column`);
    }
  }
});

test("G: every phase-4 step lands in the same group WITHOUT the column (the key rules are the fallback)", () => {
  for (const s of NEW_STEPS) {
    for (const step_key of s.keys) {
      assert.equal(libraryGroupOf({ step_key, kind: s.kind, category: null }), s.group, `${step_key} without the column`);
      assert.equal(stepCategory({ step_key, kind: s.kind, category: undefined }), s.category, `${step_key} category without the column`);
    }
  }
});

test("G: the column wins over the key rules, read in any case; an unknown column value falls back", () => {
  assert.equal(libraryGroupOf({ step_key: "argus.run_chat_playbook", kind: "action", category: "control" }), "timing");
  assert.equal(libraryGroupOf({ step_key: "global.notify_me", kind: "action", category: "People" }), "people");
  assert.equal(libraryGroupOf({ step_key: "global.notify_me", kind: "action", category: "something_new" }), "messages");
  // Every group a phase-4 step names is one of the six, in Brandon's order.
  assert.deepEqual(LIBRARY_GROUPS.map((g) => g.label), ["Triggers", "Conditions", "Messages", "People and records", "Agents", "Timing and control"]);
});

test("G: a catalog answer with the new rows lists each one under its group (normalized like GET /me/flows/catalog)", () => {
  const cat = normalizeCatalog({ data: [
    { connector_key: "global", display_name: "Global", sort: 90, steps: [
      { step_key: "global.notify_me", kind: "action", display_name: "Notify me", category: "message", form_json: "[]" },
      { step_key: "global.start_workflow", kind: "action", display_name: "Start another workflow", form_json: "[]" },
    ] },
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", category: "trigger", form_json: "[]" },
    ] },
  ] });
  const idx = catalogIndex(cat);
  assert.equal(idx.get("global.notify_me").category, "message");
  assert.equal(libraryGroupOf(idx.get("global.notify_me")), "messages");
  assert.equal(libraryGroupOf(idx.get("global.start_workflow")), "timing");
  assert.equal(libraryGroupOf(idx.get("oliver.start_record_date")), "triggers");
});

// The rows as platform-api's migration 065 (in progress, 15 Oct 2026) carries their forms.
const ROWS_065 = normalizeCatalog({ data: [
  { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
    { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", category: "trigger", form_json: F([
      { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start", record_type: "job" }, { value: "booking_start", label: "A booking's start", record_type: "booking" }, { value: "invoice_due", label: "An invoice's due date", record_type: "invoice" }] },
      { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
      { key: "days", label: "How many days (0 = on the day)", type: "days", required: true },
      { key: "time", label: "Time", type: "time", required: true },
    ]) },
    { step_key: "oliver.wait_record_date", kind: "wait", display_name: "Wait until a date on the record", category: "timing", form_json: F([
      { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start" }, { value: "booking_start", label: "A booking's start" }, { value: "invoice_due", label: "An invoice's due date" }] },
      { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
      { key: "days", label: "How many days (0 = on the day)", type: "days", required: true },
      { key: "time", label: "Time", type: "time", required: true },
    ]) },
    { step_key: "oliver.read_field", kind: "split", display_name: "OLIVER field equals", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([{ key: "field", label: "Field", type: "field", required: true }, { key: "equals", label: "Equals", type: "text", required: true }]) },
    { step_key: "oliver.review_stars", kind: "split", display_name: "Review has at least", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([{ key: "gte", label: "Stars at least", type: "number", required: true }]) },
    { step_key: "oliver.create_service_request", kind: "action", display_name: "Create a service request", category: "people", form_json: F([{ key: "summary", label: "What it is about", type: "text", required: true }, { key: "details", label: "Details", type: "textarea" }]) },
  ] },
  { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
    { step_key: "spark.read_field", kind: "split", display_name: "Field equals", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([{ key: "field", label: "Field", type: "field", required: true }, { key: "equals", label: "Equals", type: "text", required: true }]) },
    { step_key: "spark.send_sms", kind: "action", display_name: "Send a text", category: "message", form_json: F([{ key: "message", label: "Message", type: "textarea", required: true }]) },
    { step_key: "spark.run_playbook", kind: "action", display_name: "Run a chat playbook", category: "agent", form_json: F([{ key: "playbook_id", label: "Playbook", type: "playbook", required: true }]) },
    { step_key: "spark.start_chat_message", kind: "start", display_name: "A chat message comes in", category: "trigger", form_json: "[]" },
  ] },
  { connector_key: "global", display_name: "Global", sort: 90, steps: [
    { step_key: "global.start_flow", kind: "action", display_name: "Start another workflow", category: "control", form_json: F([{ key: "flow_id", label: "Workflow", type: "flow", required: true }]) },
    { step_key: "global.inside_hours", kind: "split", display_name: "Inside business hours", category: "condition", outcomes_json: F(["yes", "no"]), form_json: "[]" },
    { step_key: "global.has_plan", kind: "split", display_name: "Has the product or plan", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([
      { key: "product", label: "Product", type: "select", required: true, options: [{ value: "spark", label: "SPARK" }, { value: "oliver", label: "OLIVER" }] },
      { key: "tier", label: "Plan", type: "select", required: true, options: [{ value: "any", label: "Any plan" }, { value: "pro", label: "Pro or higher" }] },
    ]) },
    { step_key: "global.notify_owner", kind: "action", display_name: "Notify me", category: "message", form_json: F([
      { key: "channels", label: "How", type: "channels", required: true, options: [{ value: "email", label: "Email" }, { value: "text", label: "Text" }, { value: "push", label: "Push" }] },
      { key: "message", label: "Message", type: "textarea", required: true },
    ]) },
  ] },
] });
const R065 = catalogIndex(ROWS_065);

test("W: the rows as migration 065 carries them read in words (the Trigger card and every card line)", () => {
  const start = R065.get("oliver.start_record_date");
  assert.equal(triggerWords(start, { date_field: "job_start", direction: "before", days: 3, time: "09:00" }), "When this runs: 3 days before a job's start at 9:00 AM");
  assert.equal(triggerWords(start, { date_field: "job_start", direction: "before", days: 3 }), "When this runs: 3 days before a job's start");
  assert.equal(triggerWords(start, defaultConfig(start.form)), "When this runs: 7 days before a job's start at 9:00 AM", "a fresh trigger reads in words at once");
  const lines = [
    ["oliver.wait_record_date", { date_field: "invoice_due", direction: "after", days: 2, time: "08:00" }, "Until 2 days after the invoice's due date"],
    ["oliver.read_field", { field: "city", equals: "Austin" }, 'Is city "Austin"?'],
    ["spark.read_field", { field: "lifecycle_stage", equals: "customer" }, 'Is stage "customer"?'],
    ["oliver.review_stars", { gte: 4 }, "Is the review 4 stars or more?"],
    ["oliver.create_service_request", { summary: "Fix the gate" }, 'Creates the service request "Fix the gate"'],
    ["spark.send_sms", { message: "On our way" }, 'Texts "On our way"'],
    ["spark.run_playbook", { playbook_id: "P1" }, 'Runs the chat playbook "Book a visit"'],
    ["global.start_flow", { flow_id: "F2" }, 'Puts them into "Win back"'],
    ["global.inside_hours", {}, "Is it inside your business hours?"],
    ["global.has_plan", { product: "spark", tier: "pro" }, "Does your business have SPARK (Pro or higher)?"],
    ["global.has_plan", { product: "oliver", tier: "any" }, "Does your business have OLIVER?"],
    ["global.notify_owner", { channels: ["email", "push"], message: "New booking" }, 'Tells you by email and push: "New booking"'],
  ];
  for (const [key, cfg, want] of lines) assert.equal(stepSummary(R065.get(key), cfg, NAMES), want, key);
  // every one of them lands in the same group without the column
  for (const s of ROWS_065.flatMap((c) => c.steps)) assert.equal(libraryGroupOf(s), libraryGroupOf({ ...s, category: null }), `${s.step_key}: same group without the column`);
});

test("P: Field equals offers the product's read-field list when the row lists none (SPARK), a typed name otherwise (OLIVER)", () => {
  const spark = R065.get("spark.read_field").form[0];
  const oliver = R065.get("oliver.read_field").form[0];
  assert.deepEqual(fieldChoices(spark, "spark").map((o) => o.value), ["lifecycle_stage", "source", "first_name", "last_name", "company", "title", "contact_intelligence_tier", "email_unsubscribed", "is_oliver_customer"]);
  assert.deepEqual(fieldChoices(oliver, "oliver"), [], "no list: the owner types the field's name");
  assert.deepEqual(fieldChoices({ options: [{ value: "x", label: "X" }] }, "spark"), [{ value: "x", label: "X" }], "the row's own options win");
  assert.deepEqual(Object.keys(READ_FIELD_CHOICES), ["spark"]);
});

// -- F: the field types ------------------------------------------------------------

test("F: the new field types are read from form_json", () => {
  const form = parseForm(JSON.stringify([
    { key: "date_field", label: "Which date", type: "record_date", required: true, days_key: "offset", direction_key: "side" },
    { key: "flow_id", label: "Workflow", type: "flow", required: true },
    { key: "playbook_id", label: "Chat playbook", type: "playbook" },
    { key: "channels", label: "How", type: "channels", required: true },
    { key: "field", label: "Field", type: "field", options: ["lifecycle_stage", { value: "source", label: "Where they came from" }] },
    { key: "stars", label: "Stars", type: "stars" },
    { key: "hours", label: "Hours", type: "hours" },
  ]));
  assert.deepEqual(form.map((f) => f.type), ["record_date", "flow", "playbook", "channels", "field", "stars", "hours"]);
  assert.equal(form[0].days_key, "offset");
  assert.equal(form[0].direction_key, "side");
  assert.deepEqual(form[4].options, [{ value: "lifecycle_stage", label: "Lifecycle stage" }, { value: "source", label: "Where they came from" }]);
  // days_key is only kept on a record_date field
  assert.equal(parseForm([{ key: "x", type: "text", days_key: "d" }])[0].days_key, undefined);
});

test("F: aliases and other spellings are read as the picker they mean; an unknown type is text", () => {
  const cases = {
    "Record date": "record_date", "record-date": "record_date", date_on_record: "record_date",
    workflow: "flow", flow_id: "flow", chat_playbook: "playbook", channel: "channels",
    contact_field: "field", rating: "stars", review_stars: "stars", business_hours: "hours", opening_hours: "hours",
    campaign: "campaign", webhook_in: "webhook_in", nonsense: "text", "": "text",
  };
  for (const [raw, want] of Object.entries(cases)) assert.equal(fieldTypeOf(raw), want, raw);
});

test("F: a date on a record starts at 1 day before the first date; channels at email; stars at 4; hours at weekdays 9 to 5", () => {
  const form = parseForm([{ key: "date_field", type: "record_date" }, { key: "channels", type: "channels" }, { key: "stars", type: "stars" }, { key: "hours", type: "hours" }]);
  assert.deepEqual(defaultConfig(form), {
    date_field: "job_start", days: 1, direction: "before",
    channels: ["email"], stars: 4, hours: { from: "09:00", to: "17:00", days: [1, 2, 3, 4, 5] },
  });
  // A row that lists the days and the before / after as its own fields keeps their defaults.
  const own = parseForm([{ key: "date_field", type: "record_date", options: [{ value: "invoice_due", label: "An invoice's due date" }] }, { key: "days", type: "days" }, { key: "direction", type: "select", options: ["after", "before"] }]);
  assert.deepEqual(defaultConfig(own), { date_field: "invoice_due", days: 7, direction: "after" });
  // Its own keys for them
  const keyed = parseForm([{ key: "which", type: "record_date", days_key: "offset", direction_key: "side" }]);
  assert.deepEqual(defaultConfig(keyed), { which: "job_start", offset: 1, side: "before" });
});

test("F: channels and stars turn into config values and back", () => {
  const [ch] = parseForm([{ key: "channels", type: "channels" }]);
  const [st] = parseForm([{ key: "stars", type: "stars" }]);
  assert.deepEqual(fromFormValue(ch, "email,push"), ["email", "push"]);
  assert.deepEqual(fromFormValue(ch, ""), []);
  assert.equal(toFormValue(ch, ["text", "email", "text"]), "text,email");
  assert.equal(toFormValue(ch, "email, push"), "email,push");
  assert.equal(fromFormValue(st, "5"), 5);
  assert.equal(toFormValue(st, 3), "3");
  assert.deepEqual(channelList(null), []);
});

test("F: no channel ticked is still needed; a ticked one is not", () => {
  const form = parseForm([{ key: "channels", label: "How you hear about it", type: "channels", required: true }]);
  assert.deepEqual(missingRequired(form, { channels: [] }), ["How you hear about it"]);
  assert.deepEqual(missingRequired(form, { channels: ["push"] }), []);
});

test("F: hours are read tolerantly and said in words", () => {
  assert.deepEqual(hoursValue({ start: "08:00", end: "18:30", weekdays: [5, 1, 2, 9, 1] }), { from: "08:00", to: "18:30", days: [1, 2, 5] });
  assert.deepEqual(hoursValue("07:00-15:00"), { from: "07:00", to: "15:00", days: [1, 2, 3, 4, 5] });
  assert.deepEqual(hoursValue(JSON.stringify({ opens: "10:00", closes: "14:00", days: [6] })), { from: "10:00", to: "14:00", days: [6] });
  assert.equal(hoursWords(hoursValue(null)), "Monday to Friday, 9:00 AM to 5:00 PM");
  assert.equal(hoursWords({ from: "10:00", to: "14:00", days: [0, 6] }), "Sunday and Saturday, 10:00 AM to 2:00 PM");
  assert.equal(hoursWords({ from: "00:00", to: "23:59", days: [0, 1, 2, 3, 4, 5, 6] }), "Every day, 12:00 AM to 11:59 PM");
});

// -- W: the words --------------------------------------------------------------------

const RD_FORM = parseForm([{ key: "date_field", label: "Which date", type: "record_date", required: true }]);

test("W: a date on a record in words, with a and an", () => {
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "job_start", days: 3, direction: "before" }), "a"), "3 days before a job's start");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "booking_start", days: 1, direction: "after" }), "a"), "1 day after a booking's start");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "invoice_due", days: 0 }), "a"), "on the day of an invoice's due date");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "invoice_due", days: 2, direction: "after" }), "a"), "2 days after an invoice's due date");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "job_start", days: -2 }), "the"), "2 days before the job's start");
  // An option the catalog names itself
  const own = parseForm([{ key: "which_date", type: "select", options: [{ value: "estimate_expires", label: "An estimate's expiry date" }] }]);
  assert.equal(recordDatePhrase(recordDateParts(own, { which_date: "estimate_expires", days: 5, direction: "before" }), "a"), "5 days before an estimate's expiry date");
  // Its own keys for the days and the side
  const keyed = parseForm([{ key: "which", type: "record_date", days_key: "offset", direction_key: "side" }]);
  assert.equal(recordDatePhrase(recordDateParts(keyed, { which: "job_start", offset: 4, side: "after" }), "a"), "4 days after a job's start");
  assert.equal(recordDateParts(parseForm([{ key: "x", type: "text" }]), {}), null);
  assert.deepEqual(RECORD_DATE_OPTIONS.map((o) => o.value), ["job_start", "booking_start", "invoice_due"]);
});

test("W: the Trigger card for a date on a record reads \"When this runs: 3 days before a job's start\"", () => {
  const step = { step_key: "oliver.start_record_date", connector_key: "oliver", kind: "start", display_name: "A date on a record", description: "", form: RD_FORM, outcomes: [], feature_key: null, allowed: true, needs: null, category: "trigger" };
  assert.equal(triggerWords(step, { date_field: "job_start", days: 3, direction: "before" }), "When this runs: 3 days before a job's start");
  assert.equal(triggerWords(step, { date_field: "invoice_due", days: 0 }), "When this runs: on the day of an invoice's due date");
  assert.equal(triggerWords(step, {}), "When this runs: pick which date");
  // The other new triggers read their name
  assert.equal(triggerWords({ ...step, step_key: "stella.start_expense_booked", display_name: "An expense is booked", form: [] }, {}), "When an expense is booked");
  assert.equal(triggerWords({ ...step, step_key: "spark.start_chat_message", display_name: "A chat message comes in", form: [] }, {}), "When a chat message comes in");
});

/** A catalog row as the Portal holds it. */
const row = (step_key, kind, form = [], extra = {}) => ({
  step_key, connector_key: step_key.split(".")[0], kind, display_name: extra.display_name || "A step", description: extra.description || "",
  form: parseForm(form), outcomes: kind === "split" ? ["yes", "no"] : [], feature_key: null, allowed: true, needs: null, category: null,
});

const SUMMARIES = [
  // [row, config filled, words filled, words empty]
  [row("oliver.start_record_date", "start", [{ key: "date_field", type: "record_date" }]), { date_field: "booking_start", days: 2, direction: "before" }, "2 days before a booking's start", "Pick which date"],
  [row("global.wait_until_date", "wait", [{ key: "date_field", type: "record_date" }]), { date_field: "job_start", days: 1, direction: "before" }, "Until 1 day before the job's start", "Pick the date to wait for"],
  [row("global.split_field_equals", "split", [{ key: "field", type: "field", options: ["lifecycle_stage"] }, { key: "equals", type: "text" }]), { field: "lifecycle_stage", equals: "customer" }, 'Is lifecycle stage "customer"?', "Pick a field"],
  [row("global.split_business_hours", "split", [{ key: "hours", type: "hours" }]), { hours: { from: "08:00", to: "16:00", days: [1, 2, 3, 4, 5] } }, "Is it Monday to Friday, 8:00 AM to 4:00 PM?", "Is it inside your business hours?"],
  [row("global.split_has_plan", "split", [{ key: "plan", type: "select", options: [{ value: "spark_pro", label: "SPARK Pro" }] }]), { plan: "spark_pro" }, "Does your business have SPARK Pro?", "Pick a product or plan"],
  [row("global.split_review_stars", "split", [{ key: "stars", type: "stars" }]), { stars: 4 }, "Is the review 4 stars or more?", "Set the stars"],
  [row("spark.send_text", "action", [{ key: "message", type: "textarea" }]), { message: "See you Tuesday" }, 'Texts "See you Tuesday"', "Write the text"],
  [row("global.notify_me", "action", [{ key: "channels", type: "channels" }, { key: "message", type: "text" }]), { channels: ["email", "text", "push"], message: "Hot lead" }, 'Tells you by email, text and push notification: "Hot lead"', "Pick how you hear about it"],
  [row("spark.add_note", "action", [{ key: "note", type: "textarea" }]), { note: "Asked about pricing" }, 'Adds the note "Asked about pricing"', "Write the note"],
  [row("spark.add_to_list", "action", [{ key: "list_id", type: "list" }]), { list_id: 4 }, "Adds them to Spring list", "Pick a list"],
  [row("spark.remove_from_list", "action", [{ key: "list_id", type: "list" }]), { list_id: 4 }, "Takes them off Spring list", "Pick a list"],
  [row("spark.create_deal", "action", [{ key: "title", type: "text" }, { key: "value", type: "number" }]), { title: "Spring cleanup", value: 450 }, 'Creates the deal "Spring cleanup" worth 450', "Creates a deal for them"],
  [row("oliver.create_service_request", "action", [{ key: "title", type: "text" }]), { title: "Fix the gate" }, 'Creates the service request "Fix the gate"', "Creates a service request for them"],
  [row("argus.run_chat_playbook", "action", [{ key: "playbook_id", type: "playbook" }]), { playbook_id: "P1" }, 'Runs the chat playbook "Book a visit"', "Pick a chat playbook"],
  [row("argus.ask_research", "action", [{ key: "question", type: "textarea" }]), { question: "their company" }, 'ARGUS researches "their company"', "ARGUS researches them"],
  [row("global.start_workflow", "action", [{ key: "flow_id", type: "flow" }]), { flow_id: "F2" }, 'Puts them into "Win back"', "Pick a workflow"],
];
const NAMES = {
  list: (id) => (String(id) === "4" ? "Spring list" : null),
  flow: (id) => (String(id) === "F2" ? "Win back" : null),
  playbook: (id) => (String(id) === "P1" ? "Book a visit" : null),
};

test("W: a line for every new step: what it does with what is filled in, never the key", () => {
  for (const [step, filled, want, empty] of SUMMARIES) {
    const got = stepSummary(step, filled, NAMES);
    assert.equal(got, want, step.step_key);
    assert.ok(!got.includes(step.step_key) && !/[a-z]_[a-z]/.test(got), `${step.step_key}: no raw key in "${got}"`);
    const gotEmpty = stepSummary(step, {}, NAMES);
    assert.equal(gotEmpty, empty, `${step.step_key} empty`);
    assert.ok(!/[a-z]_[a-z]/.test(gotEmpty), `${step.step_key}: no raw key in "${gotEmpty}"`);
  }
});

test("W: a picked workflow that is no longer on, or a picker the row names differently, still reads in words", () => {
  const start = row("global.start_another_flow", "action", [{ key: "target", type: "workflow" }]);
  assert.equal(stepSummary(start, { target: "F9" }, NAMES), "Puts them into a workflow that is off or gone");
  assert.equal(stepSummary(start, { target: "F2" }, NAMES), 'Puts them into "Win back"');
  const notify = row("argus.notify_owner", "action", [{ key: "how", type: "channel" }]);
  assert.equal(stepSummary(notify, { how: "push" }, NAMES), "Tells you by push notification");
  // ARION's existing "Review has at least" (a number field named gte) reads the same way
  assert.equal(stepSummary(row("arion.split_review_stars", "split", [{ key: "gte", type: "number" }]), { gte: 3 }, NAMES), "Is the review 3 stars or more?");
  // Steps from before phase 4 keep their lines
  assert.equal(stepSummary(row("spark.add_tag", "action", [{ key: "tag_name", type: "tag" }]), { tag_name: "hot" }), 'Adds "hot"');
  assert.equal(stepSummary(row("global.wait", "wait", []), { days: 2 }), "For 2 days");
});

// -- P: the pickers -------------------------------------------------------------------

test("P: start another workflow lists only switched-on flows, never this flow", () => {
  const flows = [
    { flow_id: "AAAA-1", name: "This one", status: "active" },
    { flow_id: "BBBB-2", name: "Win back", status: "active" },
    { flow_id: "CCCC-3", name: "Paused one", status: "paused" },
  ];
  assert.deepEqual(flowChoices(flows, "aaaa-1"), [{ value: "BBBB-2", label: "Win back" }], "never this flow (any letter case), only switched-on");
  assert.deepEqual(flowChoices(flows, null).map((o) => o.label), ["This one", "Win back"], "only switched-on");
  assert.deepEqual(flowChoices([], "x"), []);
});

test("P: run a chat playbook lists every chat workflow, an off one said so", () => {
  assert.deepEqual(playbookChoices([
    { playbook_id: "P1", name: "Book a visit", status: "live", site_label: "main site" },
    { playbook_id: "P2", name: "After hours", status: "off", site_label: null },
  ]), [
    { value: "P1", label: "Book a visit (main site)" },
    { value: "P2", label: "After hours (switched off)" },
  ]);
});

// -- B: the canvas background ---------------------------------------------------------

test("B: only a click on the element that listens (the gray background) closes the selection", () => {
  const bg = { id: "canvas" };
  const card = { id: "card" };
  assert.equal(isBackgroundClick({ target: bg, currentTarget: bg }), true);
  assert.equal(isBackgroundClick({ target: card, currentTarget: bg }), false);
  assert.equal(isBackgroundClick({ target: null, currentTarget: null }), false);
});

test("B: the canvas, its inner layers and only they listen; the Trigger card, the cards and the + keep their own clicks", () => {
  const code = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(code, /function onCanvasBackground\(e: \{ target: unknown; currentTarget: unknown \}\) \{ if \(isBackgroundClick\(e\)\) closePanel\(\); \}/);
  assert.match(code, /data-flow-canvas data-direction=\{direction\} onClick=\{onCanvasBackground\}/);
  assert.match(code, /data-flow-background="outer" onClick=\{onCanvasBackground\}/);
  assert.match(code, /data-flow-background="inner" onClick=\{onCanvasBackground\}/);
  assert.match(code, /<button type="button" onClick=\{selectTrigger\} data-flow-start=/, "the Trigger card");
  assert.match(code, /onClick=\{\(\) => selectStep\(n\.id\)\}/, "a card");
  assert.match(code, /onClick=\{\(\) => setInsertAt\(\{ fromId: e\.from, exit: e\.label \}\)\}/, "a + on a line");
  assert.match(code, /pointerEvents="stroke"/, "a line takes its own click, so clicking a line is not a click on the background");
});

// -- D: the page guide and the tour ---------------------------------------------------

test("D: the Journeys page guide names the groups' highlights in one sentence", () => {
  const src = read("src/journeys/content/sparkPages.ts");
  const m = /spark_journey_builder: \{\s*body:\s*([\s\S]*?),\n\s*\},/.exec(src);
  assert.ok(m, "the Journeys guide entry");
  const body = m[1];
  const sentence = /"In the builder the steps on the left are grouped by what they do: ([^"]*)"/.exec(body);
  assert.ok(sentence, "the sentence about the groups");
  const s = sentence[1];
  assert.equal((s.match(/\.\s/g) || []).length, 0, "one sentence");
  for (const g of ["Triggers", "Conditions", "Messages", "People and records", "Agents", "Timing and control"]) assert.ok(s.includes(g), g);
  for (const h of ["job, booking or invoice", "business hours", "send a text", "notify you", "chat playbook", "start another workflow"]) assert.ok(s.includes(h), h);
  assert.ok(!/tenant|enquir|colour/i.test(s), "plain American words");
});

test("D: the guided tour \"Build the Leads Marketing journey\" (T-FB3) is not built yet: it waits for Brandon's approval", () => {
  const tour = read("src/components/GuidedTour.tsx");
  assert.ok(!/Leads Marketing/.test(tour));
});
