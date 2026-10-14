// lib/flowDefinition.ts - the new flow builder's decisions (process-flow
// phase 1, 2026-10-14): the catalog answer, locked steps, the
// definition <-> form mapping, inserting / deleting / re-pointing steps, the
// check's messages, tags, History and Enroll. Pure, no DOM.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   D1 stepLock: drop the `allowed === false` branch      -> "a locked step" RED
//   D2 insertNode: stop carrying the old child (node.next = null)
//                                                           -> "insert between" RED
//   D3 setExit: drop the self-pointer refusal               -> "a step cannot lead to itself" RED
//   D4 visibleFields: return the whole form                 -> "the start form shows" RED
//   D5 checkLines: drop the step name prefix                -> "the check names the step" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCatalog, catalogIndex, stepLock, parseForm, defaultConfig, toFormValue, fromFormValue, visibleFields,
  missingRequired, emptyDefinition, parseDefinition, nextNodeId, insertNode, removeNode, setExit, setNodeConfig, setStart,
  nodeExits, checkLines, errorsFromBody, parseTags, tagToOffer, normalizeRuns, personKeysFor, enrollWords, contactIdOf,
  stepSummary, valueWords, timeWords, endReasonWords, runStatusWords,
  sameDefinition, stableDefinitionJson,
} from "../src/lib/flowDefinition.ts";

// The catalog exactly as the contract's rows read (form_json and outcomes_json as stored strings).
const BODY = {
  data: [
    { connector_key: "global", product_key: null, display_name: "Global", sort: 60, steps: [
      { step_key: "global.wait_until", kind: "wait", display_name: "Wait until", form_json: JSON.stringify([{ key: "weekday", label: "Day", type: "weekday", required: true }, { key: "time", label: "Time", type: "time", required: true }]), feature_key: null },
      { step_key: "global.wait", kind: "wait", display_name: "Wait", form_json: JSON.stringify([{ key: "days", label: "Days", type: "days" }, { key: "hours", label: "Hours", type: "number" }, { key: "minutes", label: "Minutes", type: "number" }]) },
      { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    ] },
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.start_schedule", kind: "start", display_name: "On a schedule", feature_key: "spark_journey_schedule_trigger", allowed: false, needs: "SPARK Pro",
        form_json: JSON.stringify([
          { key: "weekday", label: "Day", type: "weekday", required: true },
          { key: "time", label: "Time", type: "time", required: true },
          { key: "rule", label: "Who", type: "select", options: ["new_leads_days", "on_list", "has_tag"], required: true },
          { key: "days", label: "From the last how many days", type: "days" },
          { key: "list_id", label: "List", type: "list" },
          { key: "tag", label: "Tag", type: "tag" },
        ]) },
      { step_key: "spark.start_manual", kind: "start", display_name: "By hand", feature_key: "spark_journey_builder", allowed: true },
      { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", feature_key: "spark_campaigns", allowed: true,
        form_json: JSON.stringify([{ key: "campaign_id", label: "Campaign", type: "campaign", required: true }]) },
      { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", form_json: JSON.stringify([{ key: "tag_name", label: "Tag", type: "tag", required: true }]) },
      { step_key: "spark.rescore", kind: "action", display_name: "Score again", feature_key: "spark_journey_rescore_on_demand", allowed: null, needs: "SPARK Business" },
      { step_key: "spark.split_engagement", kind: "split", display_name: "Did they open it?", outcomes_json: JSON.stringify(["opened", "clicked", "not_opened"]) },
      { step_key: "spark.split_score", kind: "split", display_name: "Score check", outcomes_json: JSON.stringify(["yes", "no"]), form_json: JSON.stringify([{ key: "gte", label: "Score at least", type: "number", required: true }]) },
    ] },
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.create_task", kind: "action", display_name: "Create an OLIVER task", allowed: true },
    ] },
  ],
};
const CATALOG = normalizeCatalog(BODY);
const INDEX = catalogIndex(CATALOG);
const S = (k) => INDEX.get(k);

// -- the catalog ----------------------------------------------------------------

test("the catalog answer: connectors in their sort order, forms and outcomes parsed, options in plain words", () => {
  assert.deepEqual(CATALOG.map((c) => c.connector_key), ["spark", "oliver", "global"]);
  const sched = S("spark.start_schedule");
  assert.equal(sched.kind, "start");
  assert.equal(sched.form.length, 6);
  assert.deepEqual(sched.form.find((f) => f.key === "rule").options.map((o) => o.label), ["New leads from the last few days", "People on a list", "People with a tag"]);
  assert.deepEqual(S("spark.split_engagement").outcomes, ["opened", "clicked", "not_opened"]);
  assert.equal(S("global.end").kind, "end");
  assert.equal(S("global.wait").allowed, true, "no feature key = open");
});

test("a flat list of steps is grouped by connector too; junk is dropped", () => {
  const c = normalizeCatalog({ data: [{ step_key: "spark.add_tag", connector_key: "spark", kind: "action" }, { nope: 1 }, null] });
  assert.equal(c.length, 1);
  assert.equal(c[0].steps[0].step_key, "spark.add_tag");
  assert.deepEqual(normalizeCatalog(null), []);
});

test("a locked step names the plan it needs and cannot be picked (D1)", () => {
  assert.deepEqual(stepLock(S("spark.start_schedule")), { locked: true, words: "Needs SPARK Pro" });
  assert.deepEqual(stepLock({ allowed: false, needs: null }), { locked: true, words: "Needs a higher plan" });
  assert.equal(stepLock(S("spark.send_campaign")).locked, false);
  assert.equal(stepLock(S("spark.send_campaign")).words, null);
  const unknown = stepLock(S("spark.rescore"));
  assert.equal(unknown.locked, false, "undecided can be picked; the engine holds it until it knows");
  assert.match(unknown.words, /could not check your plan/);
});

// -- forms --------------------------------------------------------------------

test("the definition <-> form mapping: defaults per type, numbers stored as numbers, strings kept", () => {
  const form = S("spark.start_schedule").form;
  assert.deepEqual(defaultConfig(form), { weekday: 1, time: "09:00", rule: "new_leads_days", days: 7, list_id: "", tag: "" });
  const weekday = form.find((f) => f.key === "weekday");
  assert.equal(toFormValue(weekday, 2), "2");
  assert.equal(fromFormValue(weekday, "2"), 2);
  assert.equal(fromFormValue(weekday, ""), "");
  const list = form.find((f) => f.key === "list_id");
  assert.equal(fromFormValue(list, "14"), 14);
  const time = form.find((f) => f.key === "time");
  assert.equal(fromFormValue(time, "09:30"), "09:30");
  assert.equal(toFormValue(time, null), "");
  assert.deepEqual(defaultConfig(S("global.wait").form), { days: 7, hours: 0, minutes: 0 });
});

test("the start form shows only the field its rule needs (D4)", () => {
  const form = S("spark.start_schedule").form;
  const keys = (cfg) => visibleFields(form, cfg).map((f) => f.key);
  assert.deepEqual(keys({ rule: "new_leads_days" }), ["weekday", "time", "rule", "days"]);
  assert.deepEqual(keys({ rule: "on_list" }), ["weekday", "time", "rule", "list_id"]);
  assert.deepEqual(keys({ rule: "has_tag" }), ["weekday", "time", "rule", "tag"]);
  assert.deepEqual(visibleFields(S("global.wait").form, {}).map((f) => f.key), ["days", "hours", "minutes"], "no chooser: every field");
});

test("a required field left empty is named before the server is asked", () => {
  assert.deepEqual(missingRequired(S("spark.send_campaign").form, { campaign_id: "" }), ["Campaign"]);
  assert.deepEqual(missingRequired(S("spark.send_campaign").form, { campaign_id: 4 }), []);
  assert.deepEqual(missingRequired(parseForm('[{"key":"x","label":"X","type":"weird","required":true}]'), {}), ["X"], "an unknown type reads as text");
});

test("each card's line says what the step does, in words", () => {
  assert.equal(stepSummary(S("spark.start_schedule"), { weekday: 2, time: "09:00" }), "Every Tuesday at 9:00 AM");
  assert.equal(stepSummary(S("global.wait_until"), { weekday: 4, time: "13:15" }), "Until Thursday at 1:15 PM");
  assert.equal(stepSummary(S("global.wait"), { days: 3, hours: 1 }), "For 3 days, 1 hour");
  assert.equal(stepSummary(S("spark.send_campaign"), { campaign_id: 9 }, { campaign: () => "October offer" }), "Sends October offer");
  assert.equal(stepSummary(S("spark.send_campaign"), {}), "Pick a campaign");
  assert.equal(stepSummary(S("spark.split_engagement"), {}), "Did they open or click the last email?");
  assert.equal(stepSummary(undefined, {}), "This step is not in the list any more");
  assert.equal(valueWords("not_opened"), "Did not open");
  assert.equal(valueWords("some_new_value"), "Some new value");
  assert.equal(timeWords("00:05"), "12:05 AM");
});

// -- the graph -------------------------------------------------------------------

test("a new journey starts by hand, with the default exit tags and the booked goal, and no steps", () => {
  const d = emptyDefinition();
  assert.equal(d.start.step_key, "spark.start_manual");
  assert.deepEqual(d.exit_tags, ["replied", "booked", "not-now", "dnc"]);
  assert.deepEqual(d.goal, { field: "lifecycle_stage", equals: "booked" });
  assert.equal(d.entry, null);
  assert.deepEqual(parseDefinition("not json"), emptyDefinition());
  assert.deepEqual(parseDefinition(JSON.stringify(d)), d, "a stored string reads back the same");
});

test("insert between: the new step takes the old child; the parent points at the new step (D2)", () => {
  let d = emptyDefinition("spark.start_schedule");
  let r = insertNode(d, { fromId: null, exit: "next" }, S("spark.send_campaign"));
  assert.equal(r.id, "n1");
  assert.equal(r.def.entry, "n1");
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.end"));
  d = r.def;
  // now put a wait between n1 and n2
  r = insertNode(d, { fromId: "n1", exit: "next" }, S("global.wait"));
  assert.equal(r.id, "n3");
  assert.equal(r.def.nodes.find((n) => n.id === "n1").next, "n3");
  assert.equal(r.def.nodes.find((n) => n.id === "n3").next, "n2", "the wait leads to what used to follow");
  assert.deepEqual(r.def.nodes.find((n) => n.id === "n3").config, { days: 7, hours: 0, minutes: 0 });
  assert.equal(d.nodes.length, 2, "the old definition is not changed");
  // before the first step
  const r2 = insertNode(r.def, { fromId: null, exit: "next" }, S("spark.add_tag"));
  assert.equal(r2.def.entry, r2.id);
  assert.equal(r2.def.nodes.find((n) => n.id === r2.id).next, "n1");
});

test("a split takes the old child on its first outcome, the others start empty", () => {
  let r = insertNode(emptyDefinition(), { fromId: null, exit: "next" }, S("spark.send_campaign"));
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.end"));
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("spark.split_engagement"));
  const split = r.def.nodes.find((n) => n.id === r.id);
  assert.deepEqual(split.outcomes, { opened: "n2", clicked: null, not_opened: null });
  assert.deepEqual(nodeExits(split, S("spark.split_engagement")).map((e) => e.label), ["opened", "clicked", "not_opened"]);
  // a step on an empty outcome
  const r2 = insertNode(r.def, { fromId: r.id, exit: "not_opened" }, S("spark.add_tag"));
  assert.equal(r2.def.nodes.find((n) => n.id === r.id).outcomes.not_opened, r2.id);
});

test("an end put in the middle leaves what followed Not connected, and says which", () => {
  let r = insertNode(emptyDefinition(), { fromId: null, exit: "next" }, S("spark.send_campaign"));
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("spark.add_tag"));
  const e = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.end"));
  assert.equal(e.detached, "n2");
  assert.equal(e.def.nodes.find((n) => n.id === e.id).next, undefined);
  assert.deepEqual(nodeExits(e.def.nodes.find((n) => n.id === e.id), S("global.end")), []);
});

test("delete: whatever pointed at the step now points where it went; a split's other outcomes are detached", () => {
  let r = insertNode(emptyDefinition(), { fromId: null, exit: "next" }, S("spark.send_campaign")); // n1
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.wait")); // n2
  r = insertNode(r.def, { fromId: "n2", exit: "next" }, S("global.end")); // n3
  const del = removeNode(r.def, "n2", INDEX);
  assert.equal(del.def.nodes.find((n) => n.id === "n1").next, "n3");
  assert.deepEqual(del.detached, []);
  const first = removeNode(r.def, "n1", INDEX);
  assert.equal(first.def.entry, "n2", "deleting the first step moves the start along");
  // split with two wired outcomes
  let s = insertNode(r.def, { fromId: "n2", exit: "next" }, S("spark.split_score")); // n4: yes -> n3
  s = insertNode(s.def, { fromId: "n4", exit: "no" }, S("spark.add_tag")); // n5
  const ds = removeNode(s.def, "n4", INDEX);
  assert.equal(ds.def.nodes.find((n) => n.id === "n2").next, "n3", "the yes side carries on");
  assert.deepEqual(ds.detached, ["n5"]);
});

test("a step cannot lead to itself, nor to a step that is not there (D3)", () => {
  let r = insertNode(emptyDefinition(), { fromId: null, exit: "next" }, S("spark.send_campaign"));
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("global.end"));
  assert.deepEqual(setExit(r.def, { fromId: "n1", exit: "next" }, "n1"), { ok: false, error: "A step cannot lead to itself." });
  assert.equal(setExit(r.def, { fromId: "n1", exit: "next" }, "n9").ok, false);
  const ok = setExit(r.def, { fromId: "n1", exit: "next" }, null);
  assert.equal(ok.ok, true);
  assert.equal(ok.def.nodes.find((n) => n.id === "n1").next, null);
  assert.equal(nextNodeId(r.def), "n3");
  assert.deepEqual(setNodeConfig(r.def, "n1", { campaign_id: 5 }).nodes[0].config, { campaign_id: 5 });
  assert.deepEqual(setStart(r.def, "spark.start_schedule", { weekday: 2 }).start, { step_key: "spark.start_schedule", config: { weekday: 2 } });
});

// -- the check -------------------------------------------------------------------

test("the check names the step in words, errors first, and marks the cards to ring (D5)", () => {
  let r = insertNode(emptyDefinition(), { fromId: null, exit: "next" }, S("spark.send_campaign"));
  r = insertNode(r.def, { fromId: "n1", exit: "next" }, S("spark.split_engagement"));
  const out = checkLines({
    errors: [{ node_id: "n1", message: "Pick a campaign." }, { node_id: "n2", message: "Wire every answer: clicked, did not open." }, { node_id: "start", message: "Pick a day." }],
    warnings: ["This journey has no end step."],
  }, r.def, INDEX);
  assert.deepEqual(out.lines.map((l) => [l.level, l.text]), [
    ["error", "Send a campaign (step 1): Pick a campaign."],
    ["error", "Did they open it? (step 2): Wire every answer: clicked, did not open."],
    ["error", "How people enter: Pick a day."],
    ["warning", "This journey has no end step."],
  ]);
  assert.deepEqual([...out.errorIds].sort(), ["n1", "n2", "start"]);
  assert.equal(checkLines(null, r.def, INDEX).lines.length, 0);
});

test("an activate refusal's body gives back its errors list, wrapped or not", () => {
  assert.deepEqual(errorsFromBody({ error: "invalid", errors: [{ node_id: "n1", message: "x" }] }).errors, [{ node_id: "n1", message: "x" }]);
  assert.deepEqual(errorsFromBody({ data: { errors: ["plain sentence"] } }).errors, [{ node_id: null, message: "plain sentence" }]);
  assert.equal(errorsFromBody({ error: "nope" }), null);
  assert.equal(errorsFromBody(null), null);
});

// -- tags --------------------------------------------------------------------------

test("tags: a step from another product offers that product's tag once; global and custom never ask", () => {
  assert.deepEqual(parseTags("spark, ARGUS,spark"), ["spark", "argus"]);
  assert.deepEqual(parseTags(["spark"]), ["spark"]);
  assert.equal(tagToOffer(["spark"], S("oliver.create_task")), "oliver");
  assert.equal(tagToOffer(["spark", "oliver"], S("oliver.create_task")), null);
  assert.equal(tagToOffer(["spark"], S("spark.add_tag")), null);
  assert.equal(tagToOffer(["spark"], S("global.wait")), null);
});

// -- History and Enroll ------------------------------------------------------------

test("runs read with their steps and the sentence from each step's detail", () => {
  const runs = normalizeRuns({ data: [{ flow_run_id: "r1", person_key: "contact:42", status: "failed", end_reason: null,
    steps: [{ node_id: "n1", step_key: "spark.send_campaign", status: "failed", outcome: null, detail_json: JSON.stringify({ sentence: "The email could not be sent: the address bounced." }), attempt: 3 }] }] });
  assert.equal(runs[0].steps[0].sentence, "The email could not be sent: the address bounced.");
  assert.equal(runs[0].steps[0].attempt, 3);
  assert.equal(contactIdOf(runs[0].person_key), 42);
  assert.equal(runStatusWords("failed"), "Stopped on a problem");
  assert.equal(endReasonWords("no_next"), "There was no step after the last one.");
  assert.deepEqual(normalizeRuns(null), []);
});

test("enroll sends person keys for contact ids, once each, and its answer reads as one sentence", () => {
  assert.deepEqual(personKeysFor([5, "5", 7, "x", " 9 "]), ["contact:5", "contact:7", "contact:9"]);
  assert.equal(enrollWords({ entered: 3, skipped: { already_in: 1, not_yours: 0 } }), "3 people entered, 1 already in it.");
  assert.equal(enrollWords({ entered: 1, skipped: { already_in: 0, not_yours: 2 } }), "1 person entered, 2 not found in your contacts.");
  assert.equal(enrollWords(null), "0 people entered.");
});

test("two definitions compare by meaning: key order and undefined fields do not count, a changed setting does", () => {
  const a = { version: 1, start: { step_key: "spark.start_schedule", config: { weekday: 2, time: "09:00" } }, nodes: [{ id: "n1", step_key: "global.end", config: {} }], entry: "n1", exit_tags: ["dnc"], goal: null };
  const b = { goal: null, exit_tags: ["dnc"], entry: "n1", nodes: [{ config: {}, step_key: "global.end", id: "n1", next: undefined }], start: { config: { time: "09:00", weekday: 2 }, step_key: "spark.start_schedule" }, version: 1 };
  assert.equal(sameDefinition(a, b), true);
  assert.equal(sameDefinition(a, { ...b, start: { ...b.start, config: { time: "16:36", weekday: 3 } } }), false);
  assert.equal(sameDefinition(a, null), false);
  assert.equal(stableDefinitionJson({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
});
