// Process-flow phase 4 (2026-10-15): the builder laid out like every other
// builder (Brandon, 15 Oct, from his production walk; tests T-FB1, T-FB4,
// T-FB5 on the register):
//   LEFT the steps library and nothing else, grouped by what a step does
//   (Triggers, Conditions, Messages, People and records, Agents, Timing and
//   control), the product only a tile's color and badge; MIDDLE the canvas;
//   RIGHT the options of the selected thing (the Trigger, a step, or the
//   journey's own settings). The start card is the Trigger card and reads
//   "When this runs: every Tuesday at 9:00 AM"; the trigger chooser is the
//   Triggers group, never a list at the bottom of a panel; there is no
//   right-hand palette any more.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   Q1 stepCategory: return "people" for kind "split"        -> "a split is a condition" RED
//   Q2 triggerWords: drop the "When this runs: " prefix       -> "the Trigger card reads" RED
//   Q3 lineEnd: return the End's own exit instead of the line into it -> "lands before the End" RED
//   Q4 insertAfter: always exits[0], never the first open exit -> "after a split" RED
//   Q5 FlowBuilderModal: put back `kind: "palette"`           -> "no palette" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments } from "./helpers/screenWords.mjs";
import {
  normalizeCatalog, catalogIndex, emptyDefinition, insertNode, setExit, checkLines,
  stepCategory, libraryGroupOf, LIBRARY_GROUPS, triggerWords, lineEnd, insertAfter, insertWords,
} from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const builder = read("src/components/flows/FlowBuilderModal.tsx");
const code = stripComments(builder);

// Rows as GET /me/flows/catalog sends them today (no category column yet) plus one row that carries the column.
const F = (fields) => JSON.stringify(fields);
const CATALOG = normalizeCatalog({ data: [
  { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
    { step_key: "spark.start_schedule", kind: "start", display_name: "On a schedule", form_json: F([{ key: "weekday", type: "weekday", required: true }, { key: "time", type: "time", required: true }]) },
    { step_key: "spark.start_event", kind: "start", display_name: "When something happens", form_json: F([{ key: "event", type: "select", options: ["lead_promoted", "form_submitted"] }]) },
    { step_key: "spark.start_manual", kind: "start", display_name: "When you add people", form_json: "[]" },
    { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", form_json: F([{ key: "campaign_id", type: "campaign", required: true }]) },
    { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", form_json: F([{ key: "tag_name", type: "tag" }]) },
    { step_key: "spark.set_stage", kind: "action", display_name: "Set the stage", form_json: "[]" },
    { step_key: "spark.split_score", kind: "split", display_name: "Score is at least", form_json: F([{ key: "gte", type: "number" }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "spark.split_engagement", kind: "split", display_name: "Opened or clicked?", form_json: "[]", outcomes_json: F(["opened", "clicked", "not_opened"]) },
  ] },
  { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
    { step_key: "oliver.start_booking_confirmed", kind: "start", display_name: "A booking is confirmed", form_json: "[]" },
    { step_key: "oliver.send_message", kind: "action", display_name: "Send the customer a message", form_json: "[]" },
    { step_key: "oliver.create_job_from_quote", kind: "action", display_name: "Turn the quote into a job", form_json: "[]", feature_key: "oliver_automations_engine", allowed: false, needs: "OLIVER Pro" },
    { step_key: "oliver.wait_invoice_overdue", kind: "action", display_name: "Wait until the invoice is past due", form_json: "[]" },
    { step_key: "oliver.split_invoice_paid", kind: "split", display_name: "Invoice paid?", form_json: "[]", outcomes_json: F(["yes", "no"]) },
  ] },
  { connector_key: "arion", product_key: "arion", display_name: "ARION", sort: 30, steps: [
    { step_key: "arion.start_form_submitted", kind: "start", display_name: "A website form is submitted", form_json: "[]" },
    { step_key: "arion.send_inquiry_to_spark", kind: "action", display_name: "Send the inquiry to SPARK", form_json: "[]" },
    { step_key: "arion.publish_post", kind: "action", display_name: "Publish a post", form_json: "[]" },
    { step_key: "arion.ask_web_writer", kind: "action", display_name: "Ask ARION to draft posts", form_json: "[]" },
  ] },
  { connector_key: "stella", product_key: "stella", display_name: "STELLA", sort: 40, steps: [
    { step_key: "stella.run_report", kind: "action", display_name: "Run a report and email it", form_json: "[]" },
    { step_key: "stella.add_expense_line", kind: "action", display_name: "Add an expense line", form_json: "[]" },
  ] },
  { connector_key: "argus", product_key: "argus", display_name: "ARGUS", sort: 50, steps: [
    { step_key: "argus.ask_marketer", kind: "action", display_name: "Ask SPARK to draft a campaign", form_json: "[]" },
    { step_key: "argus.start_weekly", kind: "start", display_name: "Every week, for the business", form_json: F([{ key: "weekday", type: "weekday" }]) },
  ] },
  { connector_key: "global", product_key: null, display_name: "Global", sort: 60, steps: [
    { step_key: "global.wait", kind: "wait", display_name: "Wait", form_json: F([{ key: "days", type: "days" }]) },
    { step_key: "global.wait_until", kind: "wait", display_name: "Wait until", form_json: "[]" },
    { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    // The server's column wins over what the key says (phase 4's migration adds it).
    { step_key: "global.send_digest", kind: "action", display_name: "A row the server files under agents", form_json: "[]", category: "agent" },
  ] },
  { connector_key: "custom", product_key: null, display_name: "Custom", sort: 70, steps: [
    { step_key: "custom.start_webhook", kind: "start", display_name: "A webhook receives a call", form_json: "[]" },
    { step_key: "custom.call_webhook", kind: "action", display_name: "Call a webhook", form_json: "[]" },
  ] },
] });
const INDEX = catalogIndex(CATALOG);
const S = (k) => INDEX.get(k);

test("the library groups are what a step does, in Brandon's order; the product is never a group", () => {
  assert.deepEqual(LIBRARY_GROUPS.map((g) => g.label), ["Triggers", "Conditions", "Messages", "People and records", "Agents", "Timing and control"]);
  assert.deepEqual(LIBRARY_GROUPS.map((g) => g.key), ["triggers", "conditions", "messages", "people", "agents", "timing"]);
  for (const c of CATALOG) for (const s of c.steps) {
    assert.ok(LIBRARY_GROUPS.some((g) => g.key === libraryGroupOf(s)), `${s.step_key} lands in a group`);
  }
});

test("a trigger of any product sits under Triggers; a split is a condition (Q1)", () => {
  for (const k of ["spark.start_schedule", "spark.start_event", "spark.start_manual", "oliver.start_booking_confirmed", "arion.start_form_submitted", "argus.start_weekly", "custom.start_webhook"]) {
    assert.equal(stepCategory(S(k)), "trigger", k);
    assert.equal(libraryGroupOf(S(k)), "triggers", `${k} under Triggers, whatever its product`);
  }
  for (const k of ["spark.split_score", "spark.split_engagement", "oliver.split_invoice_paid"]) assert.equal(stepCategory(S(k)), "condition", k);
});

test("messages, people and records, agents, timing and control read from the kind and the key; the server's category wins", () => {
  assert.equal(stepCategory(S("spark.send_campaign")), "message");
  assert.equal(stepCategory(S("oliver.send_message")), "message");
  assert.equal(stepCategory(S("arion.send_inquiry_to_spark")), "people", "a hand-off of a record is not a message");
  for (const k of ["spark.add_tag", "spark.set_stage", "oliver.create_job_from_quote", "stella.add_expense_line"]) assert.equal(stepCategory(S(k)), "people", k);
  for (const k of ["argus.ask_marketer", "arion.ask_web_writer", "arion.publish_post"]) assert.equal(stepCategory(S(k)), "agent", k);
  for (const k of ["global.wait", "global.wait_until", "global.end", "oliver.wait_invoice_overdue"]) assert.equal(stepCategory(S(k)), "timing", k);
  for (const k of ["custom.call_webhook", "stella.run_report"]) assert.equal(stepCategory(S(k)), "control", k);
  assert.equal(libraryGroupOf(S("custom.call_webhook")), "timing", "control shares the Timing and control group");
  assert.equal(S("global.send_digest").category, "agent", "normalizeCatalog keeps the column");
  assert.equal(stepCategory(S("global.send_digest")), "agent", "the column beats the key");
  assert.equal(stepCategory({ step_key: "x.y", kind: "action", category: "nonsense" }), "people", "an unknown column value falls back to the key");
});

test("the Trigger card reads what starts it, in words (T-FB1, Q2)", () => {
  assert.equal(triggerWords(S("spark.start_schedule"), { weekday: 2, time: "09:00" }), "When this runs: every Tuesday at 9:00 AM");
  assert.equal(triggerWords(S("spark.start_event"), { event: "lead_promoted" }), "When a lead becomes a contact");
  assert.equal(triggerWords(S("spark.start_event"), {}), "Pick what starts it");
  assert.equal(triggerWords(S("spark.start_manual"), {}), "When you add people");
  assert.equal(triggerWords(S("oliver.start_booking_confirmed"), {}), "When a booking is confirmed");
  assert.equal(triggerWords(S("custom.start_webhook"), {}), "When a webhook receives a call");
  assert.equal(triggerWords(S("argus.start_weekly"), { weekday: 1 }), "When this runs: every week on Monday");
  assert.equal(triggerWords(undefined, {}), "Pick a trigger under Triggers on the left");
});

test("a tile lands at the end of the line, before its End (Q3), or after the selected card's first open exit (Q4)", () => {
  const empty = emptyDefinition();
  assert.deepEqual(lineEnd(empty, INDEX), { fromId: null, exit: "next" });
  assert.equal(insertWords(lineEnd(empty, INDEX), empty, INDEX), "as the first step");
  let r = insertNode(empty, { fromId: null, exit: "next" }, S("spark.send_campaign"));           // n1
  assert.deepEqual(lineEnd(r.def, INDEX), { fromId: "n1", exit: "next" });
  assert.equal(insertWords(lineEnd(r.def, INDEX), r.def, INDEX), "after Send a campaign");
  assert.equal(insertWords({ fromId: null, exit: "next" }, r.def, INDEX), "before the first step");
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.end"));                        // n2 = End
  assert.deepEqual(lineEnd(r.def, INDEX), { fromId: "n1", exit: "next" }, "lands before the End, never after it");
  assert.deepEqual(insertAfter(r.def, "n2", INDEX), { fromId: "n1", exit: "next" }, "after an End = the line into it");
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("spark.split_score"));                 // n3 between n1 and the End
  const split = r.def.nodes.find((n) => n.id === "n3");
  assert.deepEqual(split.outcomes, { yes: "n2", no: null });
  assert.deepEqual(insertAfter(r.def, "n3", INDEX), { fromId: "n3", exit: "no" }, "after a split = its first open answer");
  assert.equal(insertWords(insertAfter(r.def, "n3", INDEX), r.def, INDEX), 'after Score is at least, for "No"');
  assert.deepEqual(lineEnd(r.def, INDEX), { fromId: "n3", exit: "no" }, "the line follows the first open answer");
  const wired = setExit(r.def, { fromId: "n3", exit: "no" }, "n2");
  assert.ok(wired.ok);
  assert.deepEqual(insertAfter(wired.def, "n3", INDEX), { fromId: "n3", exit: "yes" }, "every answer wired: the first one");
  assert.deepEqual(insertAfter(wired.def, "nope", INDEX), lineEnd(wired.def, INDEX), "an unknown card: the end of the line");
});

test("the check names the Trigger", () => {
  const def = emptyDefinition();
  const out = checkLines({ errors: [{ node_id: "start", message: "Pick a day." }], warnings: [] }, def, INDEX);
  assert.deepEqual(out.lines.map((l) => l.text), ["Trigger: Pick a day."]);
});

test("the builder is three panes: the library left, the canvas, the options right (T-FB4)", () => {
  assert.match(code, /size="builder"/, "the builder surface, like every other builder");
  assert.match(code, /<IadmBuilderPanes pane=\{library\} inspector=\{inspector\}/, "the shell's three-pane frame");
  assert.match(code, /const library = \(\s*<StepsLibrary catalog=\{catalog\}/);
  assert.match(code, /data-flow-library\b/);
  assert.match(code, /LIBRARY_GROUPS\s*\n?\s*\.map\(\(g\) =>/, "grouped by what a step does");
  assert.match(code, /data-library-group=\{g\.key\}/);
  assert.match(code, /libraryGroupOf\(s\) === g\.key/);
  assert.match(code, /\{panel\.kind === "start" && def && \(\s*<TriggerPanel/, "the Trigger's settings on the right");
  assert.match(code, /\{panel\.kind === "step" && selected && def && \(\s*<StepPanel/, "a step's form on the right");
  assert.match(code, /&& def && !isChat && \(\s*<SettingsPanel/, "the journey's own settings when nothing is selected");
  assert.match(code, /onClick=\{\(\) => openPicker\(\{ fromId: e\.from, exit: e\.label \}\)\}/, "a + marks where the next tile lands and asks what you want to do");
  assert.match(code, /onClick=\{\(\) => openPicker\(\{ fromId: o\.fromId, exit: o\.exit \}\)\}/);
  assert.match(code, /insertAt \?\? \(panel\.kind === "step" \? insertAfter\(def, panel\.id, index\) : lineEnd\(def, index\)\)/, "else after the selected card, else the end of the line");
  assert.match(code, /onClick=\{\(\) => \(isTrigger \? onPickTrigger\(s\) : onPick\(s\)\)\}/, "one tile click adds it");
});

test("the start card is the Trigger card and the trigger chooser is the Triggers group (T-FB1, T-FB5)", () => {
  assert.match(code, /data-flow-trigger="true"/);
  assert.match(code, /<span className="block text-sm font-semibold text-slate-900">Trigger<\/span>/);
  assert.match(code, /Click to change<\/span>/);
  assert.match(code, /\{startStep \? triggerWords\(startStep, def\.start\.config\) : "Pick a trigger on the left"\}/);
  assert.match(code, /function pickTrigger\(step: CatalogStep\)/);
  assert.match(code, /change\(setStart\(def, step\.step_key, defaultConfig\(step\.form\)\)\);\s*setPanel\(\{ kind: "start" \}\);/, "a trigger tile puts it on the card and opens its settings at once");
  assert.match(code, /pick another trigger under <strong>Triggers<\/strong> on the left/);
  assert.equal(/role="radiogroup"|data-start-option/.test(code), false, "no radio list of triggers at the bottom of a panel");
});

test("no palette, no pop-up, no 'How people enter' (Q5)", () => {
  assert.equal(/kind: "palette"/.test(code), false, "no palette panel");
  assert.equal(/<Palette\b|function Palette\(|data-flow-palette|data-palette-step|data-palette-group/.test(code), false, "the right-hand palette is deleted");
  assert.equal(/w-\[360px\]/.test(code), false, "no hand-rolled right column: the shell's inspector");
  for (const rel of ["src/components/flows/FlowBuilderModal.tsx", "src/lib/flowDefinition.ts", "src/pages/spark/SparkJourneyBuilderPage.tsx", "src/components/flows/FlowsList.tsx", "src/components/flows/FlowsActivity.tsx"]) {
    assert.equal(/How people enter/.test(read(rel)), false, `${rel} never says How people enter`);
  }
  assert.match(read("src/pages/spark/SparkJourneyBuilderPage.tsx"), /Pick a trigger from the list on the left/, "the page help says where the steps are");
});

test("the + asks what you want to do in the LEFT pane, not a second column (Brandon, 20 Oct 2026)", () => {
  // "I don't want another column ... bring in the What do you want to do pane and fully replace the steps pane when they select the plus."
  assert.equal(/data-flow-picker|role="dialog" aria-label="What do you want to do\?"/.test(code), false, "the overlay on the canvas is deleted");
  assert.equal((code.match(/<StepsLibrary\b/g) || []).length, 1, "one list serves both modes");
  assert.equal((code.match(/onClick=\{\(\) => openPicker\(/g) || []).length, 3, "every + (after the trigger, on a line, on an open outcome) switches the left pane");
  assert.match(code, /function openPicker\(at: InsertAt\) \{ setInsertAt\(at\); setPicker\(true\); \}/, "a + marks its spot and asks");
  assert.match(code, /mode=\{picker && def \? "pick" : "steps"\}/, "+ switches the left pane to pick mode");
  assert.match(code, /\{picking \? "What do you want to do\?" : "Steps"\}/, "pick mode is headed What do you want to do?");
  assert.match(code, /data-flow-library-where>\{where \? `The next step goes \$\{where\}\.`/, "it says where the pick lands");
});

test("pick mode hides trigger tiles once the flow has a trigger; with none, no + after the empty Trigger card", () => {
  assert.match(code, /const hasTrigger = !!startStep;/);
  assert.match(code, /hideTriggers=\{picker && hasTrigger\}/, "pick mode with a trigger: Conditions, Actions, Waits, End only");
  assert.match(code, /\(\(s\.kind === "start" && !hideTriggers\) \|\| isAddable\(s\)\)/, "hideTriggers drops the trigger tiles");
  assert.match(code, /\{hasTrigger && \(\s*<PlusButton/, "a new journey with no trigger draws no + after the Trigger card (21 Oct 2026: the End is always there)");
  assert.match(code, /\{startStep \? triggerWords\(startStep, def\.start\.config\) : "Pick a trigger on the left"\}/, "the empty Trigger card says where to go");
});

test("a pick lands at the + and the left pane returns to Steps; Back, a card or the canvas returns it too", () => {
  assert.match(code, /setPanel\(\{ kind: "step", id: r\.id \}\);\s*setInsertAt\(null\);\s*setPicker\(false\);\s*if \(r\.detached\)/, "the pick is selected on the right and the left goes back to Steps");
  assert.match(code, /insertAt \?\? \(panel\.kind === "step"/, "the pick lands at the + pressed");
  assert.match(code, /function backToSteps\(\) \{ setPicker\(false\); setInsertAt\(null\); \}/, "Back to Steps drops the pending +");
  assert.match(code, /onBack=\{backToSteps\}/);
  assert.match(code, /\{picking && onBack && \(\s*<button type="button" onClick=\{onBack\} data-flow-library-back/, "pick mode shows Back to Steps");
  assert.match(code, /function selectStep\(id: string\) \{ setPanel\(\{ kind: "step", id \}\); setInsertAt\(null\); setPicker\(false\); \}/, "selecting a card returns to Steps");
  assert.match(code, /function closePanel\(\) \{ setPanel\(\{ kind: "idle" \}\); setInsertAt\(null\); setPicker\(false\); \}/, "the canvas background returns to Steps");
});
