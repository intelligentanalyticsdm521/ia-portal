// The Power Automate model in the builder (ARGUS Process Flow rescope, phase 1,
// 19 Oct 2026): what each step produces, the dynamic content picker (the
// Trigger and the steps ABOVE), the Condition and Switch words and ways, the
// presets the old split tiles became, tokens in a step's words, and History's
// outputs. lib/flowConditions.ts is pure, so it is driven directly; the
// builder's wiring is pinned in its source.
//
// Brandon, 19 Oct 2026: "send a campaign, then create an if statement off the
// step above it and have it recognize the outcomes for the step above it and
// say if opened or engaged branch."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseOutputs, producesWords, stepsAbove, dynamicGroups, operatorsFor, refWords, tokenChips, insertToken, tokenFor,
  switchExits, exitWords, presetConfig, nearestSendAbove, conditionSummary, switchSummary, outputLines, legacyNodeAsCondition,
  legacyAsCondition, conditionPresets, outputOf, decideWords, CONDITION_STEP, SWITCH_STEP,
} from "../src/lib/flowConditions.ts";
import { normalizeCatalog, catalogIndex, catalogOffers, nodeExits, insertNode, normalizeRuns, nodeSummary } from "../src/lib/flowDefinition.ts";
import { stripComments } from "./helpers/screenWords.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const PERSON = [{ key: "first_name", label: "First name", type: "text" }, { key: "score", label: "Score", type: "number" }, { key: "tags", label: "Tags", type: "list" }];
const SEND = [
  { key: "sent", label: "Sent", type: "boolean" }, { key: "opened", label: "Opened", type: "boolean", pending: true },
  { key: "clicked", label: "Clicked", type: "boolean", pending: true },
  { key: "engagement", label: "Opened or clicked", type: "choice", pending: true, choices: [{ value: "clicked", label: "Clicked" }, { value: "opened", label: "Opened" }, { value: "not_opened", label: "Did not open" }] },
];
const CALL = [{ key: "task_id", label: "Task id", type: "number" }, { key: "outcome", label: "Call outcome", type: "choice", pending: true, choices: [{ value: "called", label: "Called" }, { value: "booked", label: "Booked" }] }];
const CATALOG = normalizeCatalog({
  data: [
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.start_manual", kind: "start", display_name: "When you add people", form_json: "[]", outputs: PERSON },
      { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", form_json: "[]", outputs: SEND },
      { step_key: "spark.create_call_task", kind: "action", display_name: "Create a call task", form_json: "[]", outputs: CALL },
      { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", form_json: JSON.stringify([{ key: "tag_name", label: "Tag", type: "tag", required: true }]), outputs: JSON.stringify([{ key: "tags", label: "Tags", type: "list" }]) },
      { step_key: "spark.split_engagement", kind: "split", display_name: "Opened or clicked?", outcomes: ["opened", "clicked", "not_opened"], addable: false, replaced_by: "global.condition" },
      { step_key: "spark.split_score", kind: "split", display_name: "Score is at least", outcomes: ["yes", "no"], addable: false, replaced_by: "global.condition" },
    ] },
    { connector_key: "global", product_key: null, display_name: "Global", sort: 60, steps: [
      { step_key: "global.condition", kind: "split", category: "condition", display_name: "Condition", outcomes: ["yes", "no"], form: [{ key: "rules", label: "If", type: "condition", required: true }] },
      { step_key: "global.switch", kind: "split", category: "condition", display_name: "Switch", outcomes: ["default"], form: [{ key: "cases", label: "Cases", type: "switch", required: true }] },
      { step_key: "global.wait", kind: "wait", display_name: "Wait", form_json: "[]" },
      { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    ] },
  ],
});
const INDEX = catalogIndex(CATALOG);
const flow = (nodes, entry = nodes[0]?.id) => ({ version: 1, start: { step_key: "spark.start_manual", config: {} }, nodes, entry, exit_tags: [], goal: null });
const n = (id, step_key, next = null, extra = {}) => ({ id, step_key, config: {}, next, ...extra });

test("the catalog's outputs and old tiles are read: what each step produces, and the tiles a Condition replaced stay off the library", () => {
  assert.deepEqual(INDEX.get("spark.add_tag").outputs, [{ key: "tags", label: "Tags", type: "list" }], "outputs_json read from a string too");
  assert.equal(INDEX.get("spark.send_campaign").outputs.find((o) => o.key === "opened").pending, true);
  assert.equal(producesWords(INDEX.get("spark.send_campaign")), "Produces: Sent, Opened, Clicked, Opened or clicked");
  assert.equal(producesWords(INDEX.get("global.end")), "");
  assert.equal(catalogOffers(INDEX.get("spark.split_engagement")), false, "the old tile is not a tile any more");
  assert.deepEqual(conditionPresets(CATALOG.flatMap((c) => c.steps)).map((s) => s.step_key), ["spark.split_engagement", "spark.split_score"], "it is a preset instead");
  assert.deepEqual(parseOutputs([{ key: "x", type: "weird" }, { label: "no key" }, null]), [{ key: "x", label: "x", type: "text" }]);
});

test("dynamic content lists the Trigger, then each step ABOVE this one in the flow's order; never a step after it or itself", () => {
  const def = flow([
    n("n1", "spark.send_campaign", "n2"),
    { id: "n2", step_key: CONDITION_STEP, config: {}, outcomes: { yes: "n3", no: "n4" } },
    n("n3", "spark.create_call_task", "n5"),
    n("n4", "spark.add_tag", "n5"),
    n("n5", "global.wait", "n6"),
    n("n6", CONDITION_STEP, null),
  ]);
  assert.deepEqual(stepsAbove(def, "n3"), ["n1", "n2"]);
  assert.deepEqual(stepsAbove(def, "n6"), ["n1", "n2", "n3", "n4", "n5"]);
  const g = dynamicGroups(def, "n6", INDEX);
  assert.deepEqual(g.map((x) => x.label), ["Trigger", "Send a campaign (step 1)", "Create a call task (step 3)", "Add a tag (step 4)"], "only steps that produce something");
  assert.deepEqual(dynamicGroups(def, "n1", INDEX).map((x) => x.label), ["Trigger"], "the first step reads only the trigger");
  // A loop back (Wait until next Tuesday, then the same step again) never lists the step as above itself.
  const loop = flow([n("n1", "spark.send_campaign", "n2"), n("n2", "spark.create_call_task", "n1")]);
  assert.deepEqual(stepsAbove(loop, "n2"), ["n1"]);
});

test("the operators follow the value's type; a yes/no is only is / is not", () => {
  assert.deepEqual(operatorsFor("boolean"), ["is", "is_not"]);
  assert.ok(operatorsFor("number").includes("gte") && !operatorsFor("number").includes("contains"));
  assert.ok(operatorsFor("list").includes("contains") && !operatorsFor("list").includes("gt"));
  assert.ok(operatorsFor("date").includes("within_days"));
  assert.deepEqual(operatorsFor(undefined), operatorsFor("text"));
});

test("a Condition and a Switch read in words on their cards; their ways are If yes / If no, the cases and Anything else", () => {
  const def = flow([n("n1", "spark.send_campaign", "n2"), n("n2", "spark.create_call_task", null)]);
  const cond = { match: "any", rules: [{ left: { node: "n1", output: "clicked" }, op: "is", right: true }, { left: { node: "n1", output: "opened" }, op: "is", right: "yes" }], decide_after: { days: 2, hours: 0 } };
  assert.equal(conditionSummary(cond, def, INDEX), "If Clicked is yes or Opened is yes, decides after 2 days");
  assert.equal(conditionSummary({ rules: [] }, def, INDEX), "Add a rule");
  const sw = { left: { node: "n2", output: "outcome" }, cases: [{ value: "booked", label: "Booked" }, { value: "called" }, { value: "booked" }, { value: "" }] };
  assert.equal(switchSummary(sw, def, INDEX), "On Call outcome: Booked, called, anything else");
  assert.deepEqual(switchExits(sw), [{ value: "booked", label: "Booked" }, { value: "called", label: "called" }, { value: "default", label: "Anything else" }]);
  assert.equal(exitWords({ id: "x", step_key: CONDITION_STEP, config: {} }, "yes"), "If yes");
  assert.equal(exitWords({ id: "x", step_key: SWITCH_STEP, config: sw }, "default"), "Anything else");
  assert.equal(exitWords({ id: "x", step_key: "spark.split_score", config: {} }, "yes"), null, "an old tile keeps its own words");
  assert.equal(refWords({ node: "trigger", output: "score" }, def, INDEX), "Trigger: Score");
  assert.equal(refWords({ node: "n9", output: "x" }, def, INDEX), "A step that is gone: x");
  assert.equal(decideWords({ days: 1, hours: 3 }), ", decides after 1 day 3 hours");
  const swNode = { id: "n3", step_key: SWITCH_STEP, config: sw, outcomes: { booked: "n9", default: null } };
  assert.deepEqual(nodeExits(swNode, INDEX.get(SWITCH_STEP)), [{ label: "booked", to: "n9" }, { label: "called", to: null }, { label: "default", to: null }]);
  assert.equal(nodeSummary(swNode, def, INDEX), "On Call outcome: Booked, called, anything else");
});

test("adding a Condition or a Switch at a +: what followed carries on the If yes way, or Anything else", () => {
  const def = flow([n("n1", "spark.send_campaign", "n2"), n("n2", "global.end")]);
  const c = insertNode(def, { fromId: "n1", exit: "next" }, INDEX.get(CONDITION_STEP));
  const cond = c.def.nodes.find((x) => x.id === c.id);
  assert.deepEqual(cond.outcomes, { yes: "n2", no: null });
  assert.deepEqual(cond.config, { rules: [] }, "no rules yet; the editor adds them");
  const s = insertNode(def, { fromId: "n1", exit: "next" }, INDEX.get(SWITCH_STEP));
  assert.deepEqual(s.def.nodes.find((x) => x.id === s.id).outcomes, { default: "n2" });
});

test("presets: Opened or clicked? reads the nearest send above the +, Clicked is yes OR Opened is yes, decide after 2 days", () => {
  const def = flow([n("n1", "spark.send_campaign", "n2"), n("n2", "global.wait", "n3"), n("n3", "spark.add_tag", null)]);
  assert.equal(nearestSendAbove(def, { fromId: "n3", exit: "next" }), "n1");
  assert.equal(nearestSendAbove(def, { fromId: "n1", exit: "next" }), "n1");
  assert.equal(nearestSendAbove(def, { fromId: null, exit: "next" }), null);
  assert.deepEqual(presetConfig("spark.split_engagement", def, { fromId: "n3", exit: "next" }), {
    match: "any", rules: [{ left: { node: "n1", output: "clicked" }, op: "is", right: true }, { left: { node: "n1", output: "opened" }, op: "is", right: true }], decide_after: { days: 2, hours: 0 },
  });
  assert.deepEqual(presetConfig("spark.split_score", def, null).rules, [{ left: { node: "trigger", output: "score" }, op: "gte", right: "" }]);
  assert.deepEqual(presetConfig("spark.split_tag", def, null).rules[0].left, { node: "trigger", output: "tags" });
  assert.equal(presetConfig("spark.read_field", def, null).rules[0].op, "is");
});

test("tokens: a pick goes in at the caret with spaces around it; the field's tokens show as chips in words (only ours)", () => {
  assert.equal(tokenFor({ node: "trigger", output: "first_name" }), "{{trigger.first_name}}");
  assert.deepEqual(insertToken("Call", "{{trigger.first_name}}"), { text: "Call {{trigger.first_name}}", caret: 27 });
  assert.equal(insertToken("Hi there", "{{n1.x}}", 2).text, "Hi {{n1.x}} there");
  assert.equal(insertToken("", "{{n1.x}}").text, "{{n1.x}}");
  const def = flow([n("n1", "spark.create_call_task", null)]);
  assert.deepEqual(tokenChips("Call {{trigger.first_name}} re {{n1.task_id}} {{contact.x}} {{n1.nope}}", def, INDEX), [
    { token: "{{trigger.first_name}}", words: "Trigger: First name", known: true },
    { token: "{{n1.task_id}}", words: "Create a call task: Task id", known: true },
    { token: "{{n1.nope}}", words: "Create a call task: nope", known: false },
  ]);
});

test("History: each output in words, a pending one says it is not known yet", () => {
  const lines = outputLines({ sent: true, opened: false, clicked: false, engagement: "opened" }, ["clicked"], INDEX.get("spark.send_campaign"));
  assert.deepEqual(lines.map((l) => `${l.label}: ${l.words}${l.pending ? " (pending)" : ""}`), ["Sent: yes", "Opened: no", "Clicked: not known yet (pending)", "Opened or clicked: Opened"]);
  assert.deepEqual(outputLines(null, [], undefined), []);
  const runs = normalizeRuns({ data: [{ flow_run_id: "r", steps: [{ node_id: "n1", step_key: "spark.send_campaign", status: "ok", outputs: { sent: true }, pending: ["opened"] }, { node_id: "n2", status: "ok" }] }] });
  assert.deepEqual(runs[0].steps[0].outputs, { sent: true });
  assert.deepEqual(runs[0].steps[0].pending, ["opened"]);
  assert.equal(runs[0].steps[1].outputs, undefined);
});

test("an old split tile changed to a Condition answers the same question (the engine's own mapping); a stage stays as it is", () => {
  const def = flow([
    n("n1", "spark.send_campaign", "n2"),
    { id: "n2", step_key: "spark.split_engagement", config: {}, outcomes: { opened: "n3", clicked: "n4", not_opened: "n5" } },
    { id: "n6", step_key: "spark.split_score", config: { gte: "70" }, outcomes: { yes: "a", no: "b" } },
    { id: "n7", step_key: "spark.read_field", config: { field: "lifecycle_stage", equals: "booked" }, outcomes: { yes: "a", no: "b" } },
  ]);
  assert.deepEqual(legacyNodeAsCondition(def, def.nodes[1]), {
    id: "n2", step_key: SWITCH_STEP,
    config: { left: { node: "n1", output: "engagement" }, cases: [{ value: "clicked", label: "Clicked" }, { value: "opened", label: "Opened" }] },
    outcomes: { clicked: "n4", opened: "n3", default: "n5" },
  });
  assert.deepEqual(legacyNodeAsCondition(def, def.nodes[2]).config, { match: "all", rules: [{ left: { node: "trigger", output: "score" }, op: "gte", right: 70 }], decide_after: null });
  assert.equal(legacyNodeAsCondition(def, def.nodes[3]), null);
  assert.equal(legacyAsCondition(def, "n7"), def, "unchanged");
  assert.equal(legacyAsCondition(def, "n6").nodes[2].step_key, CONDITION_STEP);
  assert.equal(outputOf({ node: "last_send", output: "engagement" }, def, INDEX).label, "Opened or clicked");
});

test("the builder: Condition and Switch editors on the right, presets in the library, Produces on the card, outputs in History, Dynamic content on words", () => {
  const code = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.match(code, /\{isCondition && <ConditionEditor node=\{node\} def=\{def\} index=\{index\} onConfig=\{onConfig\} \/>\}/);
  assert.match(code, /\{isSwitch && <SwitchEditor node=\{node\} def=\{def\} index=\{index\} onConfig=\{onConfig\} \/>\}/);
  assert.match(code, /conditionPresets\(c\.steps\)/, "presets come from the catalog's replaced tiles");
  assert.match(code, /change\(setNodeConfig\(r\.def, r\.id, \{ \.\.\.presetConfig\(legacy\.step_key, def, target\) \}\)\)/);
  // Phase 2: a node's pasted sample (a webhook's fields) counts in Produces.
  assert.match(code, /data-flow-produces=\{producesWords\(step, node\.config\) \|\| undefined\}/);
  assert.match(code, /\{s\.outputs && <RunStepOutputs step=\{s\} def=\{def\} index=\{index\} \/>\}/);
  assert.match(code, /field\.type === "text" \|\| field\.type === "textarea" \|\| field\.type === "tag"\)\) \{\n\s+return <WordsInput/);
  assert.match(code, /exitWords\(placed\.get\(e\.from\)\?\.data, e\.label\) \|\| valueWords\(e\.label\)/, "the lines say If yes / If no and the cases");
  const editors = stripComments(read("src/components/flows/FlowConditionEditors.tsx"));
  assert.match(editors, /<optgroup key=\{g\.node\} label=\{g\.label\}>/, "the picker is grouped by the Trigger and each step above");
  assert.match(editors, /\{ops\.map\(\(op\) => <option key=\{op\} value=\{op\}>\{OPERATOR_WORDS\[op\]\}<\/option>\)\}/, "only the operators the value's type takes");
  assert.match(editors, /Add a rule/);
  assert.match(editors, /Decide after/);
  assert.match(editors, /Any of these is true/);
  assert.doesNotMatch(editors, /#[0-9a-fA-F]{6}\b/, "no color outside productTheme");
});

/* -- phase 2 (19 Oct 2026): a pasted sample's fields, the same rules as platform-api ------- */

test("a pasted sample's fields: typed, nested objects flattened one level, keys that cannot be a token left out (platform-api sampleOutputs.js)", async () => {
  const { sampleOutputs, nodeOutputs, outputOptionWords, parseSample } = await import("../src/lib/flowConditions.ts");
  const { parseForm, fieldProblems } = await import("../src/lib/flowDefinition.ts");
  const SAMPLE = JSON.stringify({ name: "Dana", total: 120.5, vip: true, tags: ["a"], placed: "2026-11-03T15:00:00Z", order: { id: "A-7", total: 99, deep: { x: 1 } }, "bad key": 1, "first-name": "D" });
  assert.deepEqual(sampleOutputs(SAMPLE, { flatten: true }).map((o) => [o.key, o.type]), [
    ["name", "text"], ["total", "number"], ["vip", "boolean"], ["tags", "list"], ["placed", "date"],
    ["order.id", "text"], ["order.total", "number"], ["order.deep", "text"], ["first-name", "text"],
  ], "the same list platform-api's test/flow-connector-outputs.test.js pins");
  assert.deepEqual(sampleOutputs('{"id":1}', { prefix: "body.", labelPrefix: "Answer: " }).map((o) => [o.key, o.label]), [["body.id", "Answer: id"]]);
  assert.equal(parseSample("[1]"), null);
  const form = parseForm(JSON.stringify([{ key: "sample", label: "Paste a sample", type: "sample_json", flatten: true, help: "Paste it." }]));
  assert.deepEqual([form[0].type, form[0].sample, form[0].help], ["sample_json", { prefix: "", flatten: true, labelPrefix: "" }, "Paste it."]);
  assert.deepEqual(fieldProblems(form, { sample: "{ nope" }), ["Paste a sample: paste what one call sends, the text that starts with { and ends with }."]);
  assert.deepEqual(fieldProblems(form, { sample: "" }), []);
  const step = { step_key: "custom.start_webhook", form, outputs: [{ key: "received_at", label: "When the call came", type: "date" }] };
  assert.deepEqual(nodeOutputs(step, { sample: '{"order":{"total":1}}' }).map((o) => o.key), ["order.total", "received_at"]);
  assert.equal(outputOptionWords({ key: "x", label: "Opened", type: "boolean", pending: true }), "Opened · yes or no (arrives later)");
  assert.equal(outputOptionWords({ key: "x", label: "Replied", type: "boolean", pending: true, note: "Not known yet: ..." }), "Replied · yes or no (not known yet)");
  assert.equal(producesWords(step, { sample: '{"a":1}' }), "Produces: a, When the call came");
  // A token may name a flattened field.
  const def = { version: 1, start: { step_key: "custom.start_webhook", config: { sample: '{"order":{"id":"x"}}' } }, nodes: [], entry: null, exit_tags: [], goal: null };
  const idx = new Map([["custom.start_webhook", step]]);
  assert.deepEqual(tokenChips("Order {{trigger.order.id}}", def, idx).map((c) => [c.token, c.known]), [["{{trigger.order.id}}", true]]);
  assert.deepEqual(outputLines({ "order.id": "x", received_at: null }, [], step, def.start.config).map((l) => l.label), ["order.id", "When the call came"]);
});
