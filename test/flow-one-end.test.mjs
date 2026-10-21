// One Start, one End; a Condition checks the step above; the standard retry
// (Brandon, 21 Oct 2026):
//   "there is always a start and an end, then you add steps between them and
//    when a step branches and then has multiple outcomes everything still
//    leads to the end step ... just default it to go to the end step"
//   "I thought that it checked the step before it and then provided a yes/no path."
// Replaces test/flow-end-step.test.mjs (20 Oct: an End per path, "A new End").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  newFlowDefinition, ensureOneEnd, endIdOf, blankGoesToEnd, toGraph, reachableIds, checkLines, catalogOffers, insertNode,
  END_STEP_KEY, normalizeCatalog, catalogIndex, nodeSummary,
} from "../src/lib/flowDefinition.ts";
import {
  defaultConditionConfig, defaultSwitchConfig, conditionGroups, readableAbove, readLastSendInstead, stepsDirectlyAbove, LAST_SEND, TRIGGER,
} from "../src/lib/flowConditions.ts";
import { containerBody } from "../src/lib/flowLoops.ts";
import { stripComments } from "./helpers/screenWords.mjs";

const SEND_OUT = [
  { key: "sent", label: "Sent", type: "boolean" },
  { key: "opened", label: "Opened", type: "boolean", pending: true },
  { key: "clicked", label: "Clicked", type: "boolean", pending: true },
  { key: "engagement", label: "Opened or clicked", type: "choice", pending: true, choices: [{ value: "clicked", label: "Clicked" }, { value: "opened", label: "Opened" }, { value: "none", label: "Neither" }] },
];
const CAT = normalizeCatalog({ data: [
  { connector_key: "global", display_name: "Flow", steps: [
    { step_key: "global.end", kind: "end", display_name: "End", description: "The person leaves the flow.", category: "timing", form: [{ key: "reason", label: "Why they leave (shows in History)", type: "text" }] },
    { step_key: "global.condition", kind: "split", display_name: "Condition", description: "", category: "condition", outcomes: ["yes", "no"], form: [] },
    { step_key: "global.switch", kind: "split", display_name: "Switch", description: "", category: "condition", outcomes: [], form: [] },
    { step_key: "global.wait", kind: "wait", display_name: "Wait", description: "", category: "timing", form: [] },
    { step_key: "global.scope", kind: "split", display_name: "Group", description: "", category: "control", outcomes: ["succeeded", "inside", "failed"], form: [] },
  ] },
  { connector_key: "spark", display_name: "SPARK", steps: [
    { step_key: "spark.start_manual", kind: "start", display_name: "Added by hand", description: "", form: [] },
    { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", description: "", form: [], outputs: SEND_OUT },
    { step_key: "spark.create_call_task", kind: "action", display_name: "Create a call task", description: "", form: [], outputs: [
      { key: "task_id", label: "Task", type: "text" },
      { key: "outcome", label: "Call outcome", type: "choice", pending: true, choices: [{ value: "called", label: "Called" }, { value: "booked", label: "Booked" }] },
    ] },
    { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", description: "", form: [] },
  ] },
  { connector_key: "oliver", display_name: "OLIVER", steps: [
    { step_key: "oliver.start_x", kind: "start", display_name: "Month ends", description: "", subject: "business", form: [] },
  ] },
] });
const index = catalogIndex(CAT);
const step = (k) => index.get(k);
const flow = (nodes, entry = nodes[0]?.id ?? null) => ({ version: 1, start: { step_key: "spark.start_manual", config: {} }, nodes, entry, exit_tags: [], goal: null });
const end = (id, config = {}) => ({ id, step_key: "global.end", config });
const send = (id, next = null) => ({ id, step_key: "spark.send_campaign", config: {}, next });
const tag = (id, next = null) => ({ id, step_key: "spark.add_tag", config: {}, next });
const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

/* ── one End ─────────────────────────────────────────────────────────── */

test("a new flow is a Trigger card and one End card", () => {
  const d = newFlowDefinition();
  assert.deepEqual(d.nodes, [{ id: "n1", step_key: "global.end", config: {} }]);
  assert.equal(d.entry, "n1");
  assert.equal(nodeSummary(d.nodes[0], d, index), "The person leaves the flow");
  const b = newFlowDefinition("oliver.start_x");
  assert.equal(nodeSummary(b.nodes[0], b, index), "The flow is done");
  b.nodes[0].config = { reason: "no response" };
  assert.equal(nodeSummary(b.nodes[0], b, index), "Why they leave: no response");
});

test("MUTATION guard: the End is never offered in the steps library (it is always on the canvas)", () => {
  assert.equal(catalogOffers(step("global.end")), false);
  assert.equal(catalogOffers(step("spark.add_tag")), true);
});

test("MUTATION guard: ensureOneEnd merges several Ends into the first, repointing every path and keeping a reason; adds one when there is none; drops a stored retry", () => {
  const five = flow([
    send("n1", "n2"),
    { id: "n2", step_key: "global.condition", config: {}, outcomes: { yes: "e1", no: "n3" } },
    end("e1"), send("n3", "e2"), end("e2", { reason: "booked" }),
    { id: "n5", step_key: "global.switch", config: {}, outcomes: { a: "e3", b: "e4", default: "e5" } },
    end("e3"), end("e4"), end("e5"),
  ]);
  const m = ensureOneEnd(five);
  assert.deepEqual(m.nodes.filter((n) => n.step_key === END_STEP_KEY).map((n) => n.id), ["e1"]);
  assert.equal(m.nodes.find((n) => n.id === "n3").next, "e1");
  assert.deepEqual(m.nodes.find((n) => n.id === "n5").outcomes, { a: "e1", b: "e1", default: "e1" });
  assert.equal(m.nodes.find((n) => n.id === "e1").config.reason, "booked");
  assert.equal(ensureOneEnd(m), m, "one End: the same object (nothing to save)");
  const none = ensureOneEnd(flow([tag("n1")]));
  assert.deepEqual(none.nodes.at(-1), { id: "end", step_key: "global.end", config: {} });
  assert.equal(ensureOneEnd(flow([])).entry, "end", "an empty flow starts at its End");
  const retry = ensureOneEnd(flow([{ ...tag("n1", "e"), config: { tag_name: "x", retry: { policy: "none" } } }, end("e")]));
  assert.deepEqual(retry.nodes[0].config, { tag_name: "x" });
});

test("MUTATION guard: every blank path outside the containers is drawn into the one End; inside a Group it goes back to the Group", () => {
  const d = flow([
    { id: "n1", step_key: "global.condition", config: {}, outcomes: { yes: "n2", no: null } },
    tag("n2"),
    { id: "n3", step_key: "global.scope", config: {}, outcomes: { inside: "n4", succeeded: null, failed: null } },
    tag("n4"),
    end("e9"),
  ]);
  d.nodes[1].next = "n3";
  const g = new Map(toGraph(d, index).map((x) => [x.id, x.edges.map((e) => `${e.label}>${e.to}`)]));
  assert.deepEqual(g.get("n1"), ["yes>n2", "no>e9"]);
  assert.deepEqual(g.get("n3"), ["succeeded>e9", "inside>n4", "failed>e9"]);
  assert.deepEqual(g.get("n4"), [], "inside the Group: back to the Group, no line to the End");
  assert.equal(blankGoesToEnd(d, d.nodes[2], "inside"), false, "a container's own way inside never goes to the End");
  assert.ok(reachableIds(d, index).has("e9"), "the End is reached by the blank paths");
  // A step inside the Group that goes to the End ends the workflow: the End is never a step inside.
  const out = JSON.parse(JSON.stringify(d));
  out.nodes[3].next = "e9";
  assert.deepEqual([...containerBody(out, "n3")], ["n4"]);
  assert.equal(endIdOf(d), "e9");
});

test("MUTATION guard: the Go to list reads End for a blank way; no Nothing yet, no A new End", () => {
  const src = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.doesNotMatch(src, /Nothing yet \(Check wants an End\)|A new End|NEW_END_VALUE|addEndAt/);
  assert.match(src, /<option value="">\{body \? "Nothing yet \(add a step inside it\)" : insideName \? `Nothing \(back to \$\{insideName\}\)` : "End"\}<\/option>/);
  assert.match(src, /setDef\(ensureOneEnd\(f\.value\.definition\)\)/, "a loaded flow shows one End");
  assert.match(src, /\{!isEnd && <div className="border-t border-slate-200 pt-3">/, "the End cannot be deleted");
  const list = read("src/components/flows/FlowsList.tsx");
  assert.match(list, /definition: newFlowDefinition\(\)/);
});

/* ── the Condition checks the step above ─────────────────────────────── */

const addCondition = (def, at) => insertNode(def, at, step("global.condition"));

test("MUTATION guard: a Condition added under Send a campaign reads Opened is yes OR Clicked is yes, after 2 days", () => {
  const d = flow([send("n1", "n2"), end("n2")]);
  const r = addCondition(d, { fromId: "n1", exit: "next" });
  assert.deepEqual(stepsDirectlyAbove(r.def, r.id), ["n1"]);
  assert.deepEqual(defaultConditionConfig(r.def, r.id, index), {
    match: "any", rules: [{ left: { node: "n1", output: "opened" }, op: "is", right: true }, { left: { node: "n1", output: "clicked" }, op: "is", right: true }], decide_after: { days: 2, hours: 0 },
  });
  // A Wait between them: it looks past the Wait, and the wait gives it time.
  const w = flow([send("n1", "n2"), { id: "n2", step_key: "global.wait", config: { days: 2 }, next: "n3" }, end("n3")]);
  const rw = addCondition(w, { fromId: "n2", exit: "next" });
  assert.deepEqual(defaultConditionConfig(rw.def, rw.id, index).decide_after, null);
  assert.equal(defaultConditionConfig(rw.def, rw.id, index).rules[0].left.node, "n1");
});

test("a Condition under Create a call task reads Call outcome is ...; a Switch under a send looks at Opened or clicked", () => {
  const d = flow([{ id: "n1", step_key: "spark.create_call_task", config: {}, next: "n2" }, end("n2")]);
  const r = addCondition(d, { fromId: "n1", exit: "next" });
  assert.deepEqual(defaultConditionConfig(r.def, r.id, index), { match: "all", rules: [{ left: { node: "n1", output: "outcome" }, op: "is", right: "" }], decide_after: null });
  const s = insertNode(flow([send("n1", "n2"), end("n2")]), { fromId: "n1", exit: "next" }, step("global.switch"));
  assert.deepEqual(defaultSwitchConfig(s.def, s.id, index), { left: { node: "n1", output: "engagement" }, cases: [{ value: "clicked", label: "Clicked" }, { value: "opened", label: "Opened" }], decide_after: null });
  assert.equal(defaultConditionConfig(flow([end("n1")]), "n1", index), null, "nothing above: nothing to read");
});

test("MUTATION guard: a Condition two sends lead into reads The last email sent; its picker lists the step above first and The last email sent", () => {
  const d = flow([
    { id: "n1", step_key: "global.condition", config: {}, outcomes: { yes: "n2", no: "n3" } },
    send("n2", "n4"), send("n3", "n4"),
    { id: "n4", step_key: "global.condition", config: {}, outcomes: { yes: null, no: null } },
    end("e1"),
  ]);
  assert.equal(readableAbove(d, "n4", index), LAST_SEND);
  const c = defaultConditionConfig(d, "n4", index);
  assert.deepEqual(c.rules.map((r) => `${r.left.node}.${r.left.output}`), ["last_send.opened", "last_send.clicked"]);
  assert.equal(c.match, "any");
  const g = conditionGroups(d, "n4", index);
  assert.equal(g[0].node, LAST_SEND, "no one step above: The last email sent first");
  const one = flow([send("n1", "n2"), { id: "n2", step_key: "global.condition", config: {}, outcomes: {} }, end("e1")]);
  const g1 = conditionGroups(one, "n2", index);
  assert.equal(g1[0].label, "The step above: Send a campaign (step 1)");
  assert.equal(g1[1].node, LAST_SEND);
});

test("MUTATION guard: Check's Use The last email sent swaps the rule's step for The last email sent, and the Check list carries the fix", () => {
  const d = flow([send("n1", "n2"), { id: "n2", step_key: "global.condition", config: { match: "any", rules: [{ left: { node: "n1", output: "opened" }, op: "is", right: true }] }, outcomes: {} }, end("e")]);
  const out = readLastSendInstead(d, "n2", "n1");
  assert.deepEqual(out.nodes[1].config.rules[0].left, { node: LAST_SEND, output: "opened" });
  assert.deepEqual(d.nodes[1].config.rules[0].left, { node: "n1", output: "opened" }, "never in place");
  const lines = checkLines({ errors: [], warnings: [{ node_id: "n2", message: "This check reads X, but people coming from Y never got it. Read The last email sent instead?", fix: { kind: "use_last_send", node: "n1" } }] }, d, index);
  assert.deepEqual(lines.lines[0].fix, { kind: "use_last_send", node: "n1" });
  const src = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.match(src, /l\.fix\?\.kind === "use_last_send"[\s\S]{0,400}readLastSendInstead\(def, l\.nodeId as string[\s\S]{0,400}Use The last email sent/);
  assert.match(src, /step\.step_key === CONDITION_STEP \? defaultConditionConfig\(r\.def, r\.id, index\)/, "a new Condition is pre-filled");
  const ed = stripComments(read("src/components/flows/FlowConditionEditors.tsx"));
  assert.equal((ed.match(/conditionGroups\(def, node\.id, index\)/g) || []).length, 2, "the Condition's and the Switch's pickers");
});
