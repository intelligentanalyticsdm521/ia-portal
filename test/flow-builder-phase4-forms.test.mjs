// Process-flow phase 4, the Portal's part (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13
// section 7.2, Brandon 15 Oct 2026: "We should be copying a lot of the power
// automate functionality here"). Built ON the three-pane builder already on
// production (T-FB1/T-FB4/T-FB5): no palette, no second grouping, no list of
// steps of the Portal's own. This file proves, over pure code:
//   G  every new step lands in the right LIBRARY_GROUPS group with the
//      catalog's category column AND without it (the key rules are only the
//      fallback; the column always wins);
//   F  the new form_json field types are read tolerantly (flow, playbook,
//      channels, field and their aliases: only the pickers a catalog row's
//      form_json reaches), start with sensible values, and turn into config
//      values and back; a number keeps the catalog's min and max and a value
//      out of them is refused in a plain sentence (0 review stars never
//      reaches Check); a row the catalog says cannot be added is not offered;
//   W  the Trigger card's words for a date on a record and a card line for
//      every new step (what it does with what is filled in, never the key);
//   P  "start another workflow" lists only the business's switched-on flows and
//      never the flow being built; "run a chat playbook" lists the chat workflows;
//   B  a click on the canvas's own background (target === currentTarget) is the
//      only click that closes the selection;
//   D  the Journeys page guide names the groups' highlights in one sentence,
//      only what the steps can do today (no chat playbook, no ARGUS research),
//      and the "Build the Leads Marketing journey" tour (T-FB3) is not built yet.
// The builder itself is rendered and clicked in test/flow-builder-phase4-render.test.mjs.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; all RED, 15 Oct 2026), one per guard:
//   M1 stepCategory: drop "start_flow|start_another|enter_flow|enroll_flow|run_flow" from the control rule -> G "without the column" RED
//   M2 stepCategory: ignore the column (delete the column line)                       -> G "the column wins" RED
//   M3 fieldTypeOf: return "text" for every alias                                     -> F "aliases" RED
//   M6 recordDatePhrase: always "a", never "an"                                       -> W "with a and an" RED
//   M7 triggerWords: drop the record-date line                                        -> W "the Trigger card" RED
//   M8 stepSummary: drop the phase4Summary call                                       -> W "a line for every new step" RED
//   M9 flowChoices: drop the self check                                               -> P "never this flow" RED
//   M10 flowChoices: drop the status === "active" check                               -> P "only switched-on" RED
//   M11 isBackgroundClick: return true                                                -> B RED
//   M12 fieldChoices: never read READ_FIELD_CHOICES                                   -> P "Field equals offers" RED
// Added with the skeptic's fixes (15 Oct 2026, one per guard, each RED, then restored):
//   M13 parseForm: drop the min / max copy                                             -> F "keeps the catalog's min and max" RED
//   M14 fieldProblems: drop the "n < min" test                                         -> F "refused in a plain sentence" RED
//   M15 fieldProblems: drop the "n > max" test                                         -> F "refused in a plain sentence" RED
//   M16 withStepLimits: return the form unchanged                                      -> F "review stars are 1 to 5" RED
//   M17 addableOf: ignore availability                                                 -> F "not offered" RED
//   M18 the guide sentence: put "run a chat playbook" back                             -> D "only what the steps can do today" RED
//   (M5, missingRequired with an empty list, survived: String([]) is already "", so the
//   extra list check was not needed and was taken out; the test stays as a pin.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeCatalog, catalogIndex, parseForm, fieldTypeOf, defaultConfig, toFormValue, fromFormValue, missingRequired, stepCategory, libraryGroupOf, LIBRARY_GROUPS, triggerWords, stepSummary, recordDateParts, recordDatePhrase, channelList, flowChoices, playbookChoices, isBackgroundClick, fieldChoices, READ_FIELD_CHOICES, fieldMin, fieldProblems, definitionFieldProblems, catalogOffers, perRunWords } from "../src/lib/flowDefinition.ts";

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
  { keys: ["spark.run_playbook"], kind: "action", category: "agent", group: "agents" },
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
  assert.equal(libraryGroupOf({ step_key: "spark.run_playbook", kind: "action", category: "control" }), "timing");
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

// The rows as platform-api's migration 065 carries their forms (lib/flows/catalogPhase4.js at 08a9fee).
const ROWS_065 = normalizeCatalog({ data: [
  { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
    { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", category: "trigger", form_json: F([
      { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start", record_type: "job" }, { value: "booking_start", label: "A booking's start", record_type: "booking" }, { value: "invoice_due", label: "An invoice's due date", record_type: "invoice" }] },
      { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
      { key: "days", label: "How many days (0 = on the day)", type: "days", required: true, max: 365 },
      { key: "time", label: "Time", type: "time", required: true },
    ]) },
    { step_key: "oliver.wait_record_date", kind: "wait", display_name: "Wait until a date on the record", category: "timing", form_json: F([
      { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start" }, { value: "booking_start", label: "A booking's start" }, { value: "invoice_due", label: "An invoice's due date" }] },
      { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
      { key: "days", label: "How many days (0 = on the day)", type: "days", required: true, max: 365 },
      { key: "time", label: "Time", type: "time", required: true },
    ]) },
    { step_key: "oliver.read_field", kind: "split", display_name: "Record field equals", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([
      { key: "field", label: "Field", type: "field", required: true, options: [{ value: "status", label: "Status" }, { value: "job_type", label: "Job type (a job)" }, { value: "source", label: "Where it came from (a job or a booking)" }, { value: "is_recurring", label: "Repeats (a job)" }] },
      { key: "equals", label: "Equals", type: "text", required: true },
    ]) },
    { step_key: "oliver.review_stars", kind: "split", display_name: "Left a review of at least", category: "condition", outcomes_json: F(["yes", "no"]), form_json: F([{ key: "gte", label: "Stars at least (1 to 5)", type: "number", required: true, max: 5 }]) },
    { step_key: "oliver.create_service_request", kind: "action", display_name: "Create a service request", category: "people", form_json: F([{ key: "title", label: "What it is about (empty: Service request from the person's name)", type: "text" }, { key: "notes", label: "Notes for the office", type: "textarea" }]) },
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
    ["oliver.read_field", { field: "job_type", equals: "Repair" }, 'Is job type (a job) "Repair"?'],
    ["spark.read_field", { field: "lifecycle_stage", equals: "customer" }, 'Is lifecycle status "customer"?'],
    ["oliver.review_stars", { gte: 4 }, "Is the review 4 stars or more?"],
    ["oliver.create_service_request", { title: "Fix the gate" }, 'Creates the service request "Fix the gate"'],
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

test("P: Field equals offers the row's own fields (OLIVER), else the product's read-field list (SPARK), else a typed name", () => {
  const spark = R065.get("spark.read_field").form[0];
  const oliver = R065.get("oliver.read_field").form[0];
  assert.deepEqual(fieldChoices(spark, "spark").map((o) => o.value), ["lifecycle_stage", "source", "first_name", "last_name", "company", "title", "contact_intelligence_tier", "email_unsubscribed", "is_oliver_customer"]);
  assert.deepEqual(fieldChoices(oliver, "oliver").map((o) => o.value), ["status", "job_type", "source", "is_recurring"], "065 lists OLIVER's fields on the row");
  assert.deepEqual(fieldChoices({ key: "field", type: "field" }, "oliver"), [], "no list: the owner types the field's name");
  assert.deepEqual(fieldChoices({ options: [{ value: "x", label: "X" }] }, "spark"), [{ value: "x", label: "X" }], "the row's own options win");
  assert.deepEqual(Object.keys(READ_FIELD_CHOICES), ["spark"]);
});

// -- F: the field types ------------------------------------------------------------

test("F: the new field types are read from form_json, only the pickers a catalog row reaches", () => {
  const form = parseForm(JSON.stringify([
    { key: "flow_id", label: "Workflow", type: "flow", required: true },
    { key: "playbook_id", label: "Chat playbook", type: "playbook" },
    { key: "channels", label: "How", type: "channels", required: true },
    { key: "field", label: "Field", type: "field", options: ["lifecycle_stage", { value: "source", label: "Where they came from" }] },
  ]));
  assert.deepEqual(form.map((f) => f.type), ["flow", "playbook", "channels", "field"]);
  assert.deepEqual(form[3].options, [{ value: "lifecycle_stage", label: "Lifecycle stage" }, { value: "source", label: "Where they came from" }]);
  // The pickers no catalog row uses are gone: a date on a record, review stars and business hours
  // are plain fields in 065 (select / number / no form), so these types read as text.
  assert.deepEqual(parseForm([{ key: "a", type: "record_date" }, { key: "b", type: "stars" }, { key: "c", type: "hours" }]).map((f) => f.type), ["text", "text", "text"]);
  // Every field type 065 renders is one the Portal draws.
  const types065 = [...new Set(ROWS_065.flatMap((c) => c.steps).flatMap((st) => st.form.map((f) => f.type)))].sort();
  assert.deepEqual(types065, ["channels", "days", "field", "flow", "number", "playbook", "select", "text", "textarea", "time"]);
});

test("F: aliases and other spellings are read as the picker they mean; an unknown type is text", () => {
  const cases = {
    workflow: "flow", flow_id: "flow", chat_playbook: "playbook", "Chat playbook": "playbook", channel: "channels",
    contact_field: "field", campaign: "campaign", webhook_in: "webhook_in", nonsense: "text", "": "text",
    "Record date": "text", rating: "text", business_hours: "text",
  };
  for (const [raw, want] of Object.entries(cases)) assert.equal(fieldTypeOf(raw), want, raw);
});

test("F: a date on a record (065's fields) starts at 7 days before a job's start at 9 AM; channels at email", () => {
  assert.deepEqual(defaultConfig(R065.get("oliver.start_record_date").form), { date_field: "job_start", direction: "before", days: 7, time: "09:00" });
  assert.deepEqual(defaultConfig(parseForm([{ key: "channels", type: "channels" }])), { channels: ["email"] });
  assert.deepEqual(defaultConfig(R065.get("oliver.review_stars").form), { gte: "" }, "review stars start empty: the owner picks them");
});

test("F: channels and numbers turn into config values and back", () => {
  const [ch] = parseForm([{ key: "channels", type: "channels" }]);
  const [st] = R065.get("oliver.review_stars").form;
  assert.deepEqual(fromFormValue(ch, "email,push"), ["email", "push"]);
  assert.deepEqual(fromFormValue(ch, ""), []);
  assert.equal(toFormValue(ch, ["text", "email", "text"]), "text,email");
  assert.equal(toFormValue(ch, "email, push"), "email,push");
  assert.equal(fromFormValue(st, "5"), 5);
  assert.equal(toFormValue(st, 3), "3");
  assert.deepEqual(channelList(null), []);
});

test("F: a number keeps the catalog's min and max (a numeric string too); other types and junk keep none", () => {
  const [stars, days, plain, text] = parseForm([
    { key: "gte", label: "Stars", type: "number", min: 1, max: 5 },
    { key: "days", label: "Days", type: "days", max: "365" },
    { key: "value", label: "Value", type: "number", min: "x", max: true },
    { key: "note", label: "Note", type: "text", min: 1, max: 9 },
  ]);
  assert.equal(stars.min, 1); assert.equal(stars.max, 5);
  assert.equal(days.min, undefined); assert.equal(days.max, 365);
  assert.equal(fieldMin(days), 0, "days are never less than zero");
  assert.equal(plain.min, undefined); assert.equal(plain.max, undefined);
  assert.equal(text.min, undefined); assert.equal(text.max, undefined);
  // 065's rows as the Portal reads them
  assert.equal(R065.get("oliver.start_record_date").form.find((f) => f.key === "days").max, 365);
});

test("F: review stars are 1 to 5 whatever the row says (065 sends max 5 and no min)", () => {
  const [gte] = R065.get("oliver.review_stars").form;
  assert.equal(gte.min, 1);
  assert.equal(gte.max, 5);
  // ARION's "Review has at least" reads the same way; a score split keeps no stars limit.
  const arion = normalizeCatalog([{ step_key: "arion.split_review_stars", connector_key: "arion", kind: "split", form_json: F([{ key: "gte", label: "At least", type: "number" }]) }]);
  assert.deepEqual([arion[0].steps[0].form[0].min, arion[0].steps[0].form[0].max], [1, 5]);
  const score = normalizeCatalog([{ step_key: "spark.split_score", connector_key: "spark", kind: "split", form_json: F([{ key: "gte", label: "Score", type: "number" }]) }]);
  assert.equal(score[0].steps[0].form[0].min, undefined);
});

test("F: a number out of its limits is refused in a plain sentence: 0 stars and 400 days never reach Check", () => {
  const stars = R065.get("oliver.review_stars");
  assert.deepEqual(fieldProblems(stars.form, { gte: 0 }), ["Stars at least (1 to 5): pick a number from 1 to 5."]);
  assert.deepEqual(fieldProblems(stars.form, { gte: 6 }), ["Stars at least (1 to 5): pick a number from 1 to 5."]);
  assert.deepEqual(fieldProblems(stars.form, { gte: 1 }), []);
  assert.deepEqual(fieldProblems(stars.form, { gte: 5 }), []);
  assert.deepEqual(fieldProblems(stars.form, { gte: "" }), [], "empty is Still needed, not this");
  assert.deepEqual(missingRequired(stars.form, { gte: "" }), ["Stars at least (1 to 5)"]);
  const start = R065.get("oliver.start_record_date");
  assert.deepEqual(fieldProblems(start.form, { date_field: "job_start", direction: "before", days: 400, time: "09:00" }), ["How many days (0 = on the day): pick a number from 0 to 365."]);
  assert.deepEqual(fieldProblems(start.form, { date_field: "job_start", direction: "before", days: -1, time: "09:00" }), ["How many days (0 = on the day): pick a number from 0 to 365."]);
  assert.deepEqual(fieldProblems(start.form, { date_field: "job_start", direction: "before", days: 365, time: "09:00" }), []);
  assert.deepEqual(fieldProblems(parseForm([{ key: "n", label: "Count", type: "number", min: 2 }]), { n: 1 }), ["Count: pick 2 or more."]);
  assert.deepEqual(fieldProblems(parseForm([{ key: "n", label: "Count", type: "number", max: 9 }]), { n: 10 }), ["Count: pick 9 or less."]);
  assert.deepEqual(fieldProblems(parseForm([{ key: "n", label: "Count", type: "number" }]), { n: "lots" }), ["Count: type a number."]);
  // The whole journey, as Check lines: the trigger is "start", a step its id.
  const def = {
    version: 1,
    start: { step_key: "oliver.start_record_date", config: { date_field: "job_start", direction: "before", days: 400, time: "09:00" } },
    nodes: [{ id: "n1", step_key: "oliver.review_stars", config: { gte: 0 }, outcomes: { yes: null, no: null } }],
    entry: "n1", exit_tags: [], goal: null,
  };
  assert.deepEqual(definitionFieldProblems(def, R065), [
    { node_id: "start", message: "How many days (0 = on the day): pick a number from 0 to 365." },
    { node_id: "n1", message: "Stars at least (1 to 5): pick a number from 1 to 5." },
  ]);
  assert.deepEqual(definitionFieldProblems({ ...def, start: { ...def.start, config: { ...def.start.config, days: 3 } }, nodes: [{ ...def.nodes[0], config: { gte: 4 } }] }, R065), []);
});

test("F: a row the catalog says cannot be added now (inactive, coming soon, hidden, addable false) is not offered", () => {
  const cat = normalizeCatalog([
    { step_key: "spark.run_playbook", connector_key: "spark", kind: "action", availability: "coming_soon", form_json: "[]" },
    { step_key: "spark.add_note", connector_key: "spark", kind: "action", form_json: "[]" },
    { step_key: "spark.old_one", connector_key: "spark", kind: "action", active: false, form_json: "[]" },
    { step_key: "spark.old_two", connector_key: "spark", kind: "action", active: 0, form_json: "[]" },
    { step_key: "spark.hidden_one", connector_key: "spark", kind: "action", availability: "Hidden", form_json: "[]" },
    { step_key: "spark.not_now", connector_key: "spark", kind: "action", addable: false, form_json: "[]" },
    { step_key: "spark.soon", connector_key: "spark", kind: "start", coming_soon: true, form_json: "[]" },
    { step_key: "spark.live", connector_key: "spark", kind: "action", active: true, availability: "live", form_json: "[]" },
  ]);
  const offered = cat[0].steps.filter(catalogOffers).map((st) => st.step_key);
  assert.deepEqual(offered, ["spark.add_note", "spark.live"]);
  // Still in the index, so a step already on the canvas reads in words.
  assert.ok(catalogIndex(cat).get("spark.run_playbook"));
  assert.equal(catalogOffers({}), true, "a catalog that says nothing offers the row");
});

test("F: no channel ticked is still needed; a ticked one is not", () => {
  const form = parseForm([{ key: "channels", label: "How you hear about it", type: "channels", required: true }]);
  assert.deepEqual(missingRequired(form, { channels: [] }), ["How you hear about it"]);
  assert.deepEqual(missingRequired(form, { channels: ["push"] }), []);
});

// -- W: the words --------------------------------------------------------------------

const RD_FORM = R065.get("oliver.start_record_date").form;

test("W: a date on a record in words, with a and an", () => {
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "job_start", days: 3, direction: "before" }), "a"), "3 days before a job's start");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "booking_start", days: 1, direction: "after" }), "a"), "1 day after a booking's start");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "invoice_due", days: 0 }), "a"), "on the day of an invoice's due date");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "invoice_due", days: 2, direction: "after" }), "a"), "2 days after an invoice's due date");
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "job_start", days: -2 }), "the"), "2 days before the job's start");
  // An option the catalog names itself
  const own = parseForm([{ key: "which_date", type: "select", options: [{ value: "estimate_expires", label: "An estimate's expiry date" }] }]);
  assert.equal(recordDatePhrase(recordDateParts(own, { which_date: "estimate_expires", days: 5, direction: "before" }), "a"), "5 days before an estimate's expiry date");
  // Other names for the days and the side
  assert.equal(recordDatePhrase(recordDateParts(RD_FORM, { date_field: "job_start", offset_days: 4, before_after: "after" }), "a"), "4 days after a job's start");
  assert.equal(recordDateParts(parseForm([{ key: "x", type: "text" }]), {}), null);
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
  [row("oliver.start_record_date", "start", [{ key: "date_field", type: "select" }]), { date_field: "booking_start", days: 2, direction: "before" }, "2 days before a booking's start", "Pick which date"],
  [row("global.wait_until_date", "wait", [{ key: "date_field", type: "select" }]), { date_field: "job_start", days: 1, direction: "before" }, "Until 1 day before the job's start", "Pick the date to wait for"],
  [row("global.split_field_equals", "split", [{ key: "field", type: "field", options: ["lifecycle_stage"] }, { key: "equals", type: "text" }]), { field: "lifecycle_stage", equals: "customer" }, 'Is lifecycle stage "customer"?', "Pick a field"],
  [row("global.split_business_hours", "split", []), {}, "Is it inside your business hours?", "Is it inside your business hours?"],
  [row("global.split_has_plan", "split", [{ key: "plan", type: "select", options: [{ value: "spark_pro", label: "SPARK Pro" }] }]), { plan: "spark_pro" }, "Does your business have SPARK Pro?", "Pick a product or plan"],
  [row("global.split_review_stars", "split", [{ key: "gte", type: "number" }]), { gte: 4 }, "Is the review 4 stars or more?", "Set the stars"],
  [row("spark.send_text", "action", [{ key: "message", type: "textarea" }]), { message: "See you Tuesday" }, 'Texts "See you Tuesday"', "Write the text"],
  [row("global.notify_me", "action", [{ key: "channels", type: "channels" }, { key: "message", type: "text" }]), { channels: ["email", "text", "push"], message: "Hot lead" }, 'Tells you by email, text and push notification: "Hot lead"', "Pick how you hear about it"],
  [row("spark.add_note", "action", [{ key: "note", type: "textarea" }]), { note: "Asked about pricing" }, 'Adds the note "Asked about pricing"', "Write the note"],
  [row("spark.add_to_list", "action", [{ key: "list_id", type: "list" }]), { list_id: 4 }, "Adds them to Spring list", "Pick a list"],
  [row("spark.remove_from_list", "action", [{ key: "list_id", type: "list" }]), { list_id: 4 }, "Takes them off Spring list", "Pick a list"],
  [row("spark.create_deal", "action", [{ key: "title", type: "text" }, { key: "value", type: "number" }]), { title: "Spring cleanup", value: 450 }, 'Creates the deal "Spring cleanup" worth 450', "Creates a deal for them"],
  [row("oliver.create_service_request", "action", [{ key: "title", type: "text" }]), { title: "Fix the gate" }, 'Creates the service request "Fix the gate"', "Creates a service request for them"],
  [row("spark.run_playbook", "action", [{ key: "playbook_id", type: "playbook" }]), { playbook_id: "P1" }, 'Runs the chat playbook "Book a visit"', "Pick a chat playbook"],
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
  assert.match(code, /onClick=\{\(\) => openPicker\(\{ fromId: e\.from, exit: e\.label \}\)\}/, "a + on a line (20 Oct 2026: it turns the left pane to What do you want to do?)");
  assert.match(code, /pointerEvents="stroke"/, "a line takes its own click, so clicking a line is not a click on the background");
});

// -- D: the page guide and the tour ---------------------------------------------------

test("D: the Journeys page guide names the groups' highlights in one sentence, only what the steps can do today", () => {
  const src = read("src/journeys/content/sparkPages.ts");
  const m = /spark_journey_builder: \{\s*body:\s*([\s\S]*?),\n\s*\},/.exec(src);
  assert.ok(m, "the Journeys guide entry");
  const body = m[1];
  const sentence = /"In the builder the steps on the left are grouped by what they do: ([^"]*)"/.exec(body);
  assert.ok(sentence, "the sentence about the groups");
  const s = sentence[1];
  assert.equal((s.match(/\.\s/g) || []).length, 0, "one sentence");
  for (const g of ["Triggers", "Conditions", "Messages", "People and records", "Agents", "Timing and control"]) assert.ok(s.includes(g), g);
  for (const h of ["job, booking or invoice", "business hours", "send a text", "notify you", "draft a campaign, a reply or posts", "start another workflow"]) assert.ok(s.includes(h), h);
  // Run a chat playbook has no route behind it and Ask ARGUS to research has no step: the guide promises neither.
  assert.ok(!/chat playbook|research/i.test(s), "no step the owner cannot use yet");
  assert.ok(!/tenant|enquir|colour/i.test(s), "plain American words");
});

test("D: the guided tour \"Build the Leads Marketing journey\" (T-FB3) is not built yet: it waits for Brandon's approval", () => {
  const tour = read("src/components/GuidedTour.tsx");
  assert.ok(!/Leads Marketing/.test(tour));
});

test("the trigger card says how many people each run (19 Oct 2026)", () => {
  assert.equal(perRunWords({ max_per_run: "10" }), " · up to 10 people each run");
  assert.equal(perRunWords({ max_per_run: 1 }), " · up to 1 person each run");
  assert.equal(perRunWords({ max_per_run: "" }), "");
  assert.equal(perRunWords({}), "");
  const src = readFileSync(path.join(process.cwd(), "src/lib/flowDefinition.ts"), "utf8").replace(/\r\n/g, "\n");
  assert.match(src, /start_schedule"\)\) return `When this runs: \$\{lowerFirst\(stepSummary\(step, c\)\)\}\$\{perRunWords\(c\)\}`;/);
  assert.match(src, /start_daily"\)\) return `When this runs: every day\$\{c\.time \? ` at \$\{timeWords\(c\.time\)\}` : ""\}\$\{perRunWords\(c\)\}`;/);
});
