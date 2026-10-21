// Loops, groups and retry policies in the one builder (ARGUS Process Flow
// rescope, phase 3, 20 Oct 2026; platform-api lib/flows/loops.js is the
// engine's side). lib/flowLoops.ts and the outputs in lib/flowConditions.ts are
// pure, so they are driven directly; the builder's wiring is pinned in its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  containerBody, innermostContainer, backWords, groupBoxes, iterationWords, retryOf, withRetry, retryWords, retryProblems,
  containerExitWords, listRefOf, listRefText, EACH_STEP, UNTIL_STEP, SCOPE_STEP,
} from "../src/lib/flowLoops.ts";
import { parseOutputs, sampleOutputs, nodeOutputsIn, untilGroups, dynamicGroups, exitWords, outputOf } from "../src/lib/flowConditions.ts";
import { normalizeCatalog, catalogIndex, insertNode, normalizeRuns, nodeSummary, nodeExits, fromFormValue, toFormValue, parseForm } from "../src/lib/flowDefinition.ts";
import { stripComments } from "./helpers/screenWords.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const ITEMS = [{ key: "description", label: "Description", type: "text" }, { key: "quantity", label: "Quantity", type: "number" }];
const CATALOG = normalizeCatalog({
  data: [
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_invoice_paid", kind: "start", display_name: "An invoice is paid", form_json: "[]", outputs: [{ key: "invoice_total", label: "Invoice total", type: "number" }, { key: "invoice_items", label: "Invoice line items", type: "list", items: ITEMS }, { key: "tags", label: "Tags", type: "list" }] },
    ] },
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.add_note", kind: "action", display_name: "Add a note", form_json: JSON.stringify([{ key: "note", label: "Note", type: "textarea", required: true }]), outputs: [{ key: "note_id", label: "Note id", type: "number" }] },
      { step_key: "spark.create_call_task", kind: "action", display_name: "Create a call task", form_json: "[]", outputs: [{ key: "outcome", label: "Call outcome", type: "choice", pending: true, choices: [{ value: "booked", label: "Booked" }] }] },
    ] },
    { connector_key: "global", product_key: null, display_name: "Control", sort: 90, steps: [
      { step_key: EACH_STEP, kind: "split", display_name: "Apply to each", outcomes: ["after", "each"], form_json: JSON.stringify([{ key: "items", label: "For each item in", type: "list_ref", required: true }, { key: "limit", label: "How many items at most", type: "number", min: 1, max: 500 }]), outputs: [{ key: "item", label: "The current item", type: "text" }, { key: "index", label: "Which item this is", type: "number" }, { key: "count", label: "How many items", type: "number" }] },
      { step_key: UNTIL_STEP, kind: "split", display_name: "Do until", outcomes: ["after", "repeat"], form_json: JSON.stringify([{ key: "rules", label: "Until", type: "condition", required: true }, { key: "max_count", label: "Stop after this many times round", type: "number" }]), outputs: [{ key: "pass", label: "Which time round this is", type: "number" }] },
      { step_key: SCOPE_STEP, kind: "split", display_name: "Group (scope)", outcomes: ["succeeded", "inside", "failed"], form_json: "[]", outputs: [{ key: "result", label: "How the group went", type: "choice" }] },
      { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    ] },
  ],
});
const INDEX = catalogIndex(CATALOG);
const def = (nodes, entry = nodes[0]?.id ?? null, start = "oliver.start_invoice_paid") => ({ version: 1, start: { step_key: start, config: {} }, nodes, entry, exit_tags: [], goal: null });

const loop = () => def([
  { id: "n1", step_key: EACH_STEP, config: { items: { node: "trigger", output: "invoice_items" } }, outcomes: { each: "n2", after: "n4" } },
  { id: "n2", step_key: "spark.add_note", config: { note: "{{n1.item.description}}" }, next: "n3" },
  { id: "n3", step_key: SCOPE_STEP, config: {}, outcomes: { inside: "n5", succeeded: null, failed: null } },
  { id: "n4", step_key: "global.end", config: {} },
  { id: "n5", step_key: "spark.create_call_task", config: {}, next: null },
]);

test("a list output keeps its items' fields; a pasted sample's list of objects offers them; Apply to each offers them as the current item's", () => {
  const out = parseOutputs([{ key: "invoice_items", label: "Invoice line items", type: "list", items: [{ key: "description", label: "Description", type: "text" }, { key: "bad" , type: "weird" }] }]);
  assert.deepEqual(out[0].items, [{ key: "description", label: "Description", type: "text" }, { key: "bad", label: "bad", type: "text" }]);
  const s = sampleOutputs('{"lines":[{"sku":"A1","qty":2}],"tags":["a"]}');
  assert.deepEqual(s.find((o) => o.key === "lines").items, [{ key: "sku", label: "sku", type: "text" }, { key: "qty", label: "qty", type: "number" }]);
  assert.equal(s.find((o) => o.key === "tags").items, undefined);
  const d = loop();
  assert.deepEqual(nodeOutputsIn(d, INDEX, d.nodes[0]).map((o) => o.key), ["item", "index", "count", "item.description", "item.quantity"]);
  assert.equal(outputOf({ node: "n1", output: "item.description" }, d, INDEX).label, "The current item: Description");
  // A step inside the loop may put the current item in its words.
  const inside = dynamicGroups(d, "n2", INDEX).find((g) => g.node === "n1");
  assert.ok(inside.outputs.some((o) => o.key === "item.description"));
});

test("the steps inside each container, the innermost one for each step, and what a stopped path inside says", () => {
  const d = loop();
  assert.deepEqual([...containerBody(d, "n1")].sort(), ["n2", "n3", "n5"]);
  assert.deepEqual([...containerBody(d, "n3")], ["n5"]);
  assert.equal(innermostContainer(d).get("n5"), "n3", "the Group inside the loop holds it");
  assert.equal(innermostContainer(d).get("n2"), "n1");
  assert.equal(innermostContainer(d).get("n4"), undefined);
  assert.equal(backWords(d, "n5"), "End of the group");
  assert.equal(backWords(d, "n2"), "Back to the loop");
  assert.equal(backWords(d, "n4"), null);
  assert.equal(containerExitWords(d.nodes[0], "each"), "For each item");
  assert.equal(exitWords(d.nodes[2], "failed"), "If it fails");
  assert.equal(exitWords(d.nodes[0], "after"), "After the last one");
  assert.deepEqual(nodeExits(d.nodes[0], INDEX.get(EACH_STEP)).map((x) => x.label), ["after", "each"]);
});

test("a box around the steps inside each container, the outer one drawn first, its words plain", () => {
  const d = loop();
  const pos = { n1: { x: 0, y: 100 }, n2: { x: 300, y: 200 }, n3: { x: 300, y: 300 }, n5: { x: 300, y: 400 }, n4: { x: 0, y: 200 } };
  const boxes = groupBoxes(d, (id) => pos[id] || null, { w: 232, h: 72 }, INDEX);
  assert.deepEqual(boxes.map((b) => [b.id, b.depth]), [["n1", 0], ["n3", 1]]);
  const outer = boxes[0];
  assert.ok(outer.x <= 300 && outer.x + outer.w >= 532 && outer.y <= 200 && outer.y + outer.h >= 472, "it holds every step inside");
  assert.equal(outer.label, "Inside Apply to each: runs for each item");
  assert.equal(boxes[1].label, "Inside Group (scope)");
});

test("inserting a container: what followed comes after it; the inside starts empty; a Group's If it fails is the owner's pick", () => {
  const start = def([{ id: "n1", step_key: "global.end", config: {} }]);
  const each = insertNode(start, { fromId: null, exit: "next" }, INDEX.get(EACH_STEP));
  const node = each.def.nodes.find((n) => n.id === each.id);
  assert.deepEqual(node.outcomes, { after: "n1", each: null });
  const scope = insertNode(start, { fromId: null, exit: "next" }, INDEX.get(SCOPE_STEP));
  assert.deepEqual(scope.def.nodes.find((n) => n.id === scope.id).outcomes, { succeeded: "n1", inside: null, failed: null });
  const until = insertNode(start, { fromId: null, exit: "next" }, INDEX.get(UNTIL_STEP));
  assert.deepEqual(until.def.nodes.find((n) => n.id === until.id).outcomes, { after: "n1", repeat: null });
});

test("Do until's rules may read the steps inside it (they ran before it checks)", () => {
  const d = def([
    { id: "n1", step_key: UNTIL_STEP, config: { match: "any", rules: [] }, outcomes: { repeat: "n2", after: "n3" } },
    { id: "n2", step_key: "spark.create_call_task", config: {}, next: null },
    { id: "n3", step_key: "global.end", config: {} },
  ]);
  const groups = untilGroups(d, "n1", INDEX);
  assert.ok(groups.some((g) => g.node === "n2" && g.label === "Create a call task (step 2, inside)"));
  assert.ok(!dynamicGroups(d, "n1", INDEX).some((g) => g.node === "n2"), "a Condition would not see it");
});

test("the cards say what each container goes through and when it stops", () => {
  const d = loop();
  assert.equal(nodeSummary(d.nodes[0], d, INDEX), "For each of Trigger: Invoice line items, up to 100 items");
  assert.equal(nodeSummary({ ...d.nodes[0], config: {} }, d, INDEX), "Pick the list to go through");
  assert.equal(nodeSummary(d.nodes[2], d, INDEX), "If a step inside does not work, it goes the If it fails way");
  const u = def([
    { id: "n1", step_key: UNTIL_STEP, config: { match: "any", rules: [{ left: { node: "n2", output: "outcome" }, op: "is", right: "booked" }], max_count: 3 }, outcomes: { repeat: "n2", after: "n3" } },
    { id: "n2", step_key: "spark.create_call_task", config: {}, next: null }, { id: "n3", step_key: "global.end", config: {} },
  ]);
  assert.match(nodeSummary(u.nodes[0], u, INDEX), /^Until Call outcome is "Booked"; at most 3 times round or 30 days$/);
});

test("History: each row says which item or time round it ran in; the run's rows carry their iteration", () => {
  const d = loop();
  assert.equal(iterationWords("n1#2", d, INDEX), "Item 2 of Apply to each (step 1)");
  assert.equal(iterationWords(null, d, INDEX), null);
  const u = def([{ id: "n7", step_key: UNTIL_STEP, config: {}, outcomes: {} }]);
  assert.equal(iterationWords("n7#3", u, INDEX), "Time round 3 of Do until (step 1)");
  const runs = normalizeRuns({ data: [{ flow_run_id: "r1", status: "done", steps: [{ node_id: "n2", step_key: "spark.add_note", status: "ok", attempt: 1, iteration: "n1#2" }, { node_id: "n4", status: "ok" }] }] });
  assert.equal(runs[0].steps[0].iteration, "n1#2");
  assert.equal(runs[0].steps[1].iteration, undefined);
});

test("retry policies: the usual way, none, the same gap, twice as long each time; in plain words; the numbers checked", () => {
  assert.equal(retryOf({}), null);
  assert.deepEqual(retryOf({ retry: { policy: "none" } }), { policy: "none" });
  assert.deepEqual(retryOf({ retry: { policy: "fixed", count: 2, minutes: 10 } }), { policy: "fixed", count: 2, minutes: 10 });
  assert.deepEqual(withRetry({ note: "x", retry: { policy: "none" } }, null), { note: "x" }, "the usual way takes the policy out");
  assert.deepEqual(withRetry({ note: "x" }, { policy: "exponential", count: 3, minutes: 5 }), { note: "x", retry: { policy: "exponential", count: 3, minutes: 5 } });
  assert.equal(retryWords({ policy: "fixed", count: 2, minutes: 10 }), "If it does not work, it tries 2 more times, 10 minutes apart.");
  assert.equal(retryWords({ policy: "none" }), "If it does not work, it does not try again.");
  assert.match(retryWords({ policy: "exponential", count: 1, minutes: 1 }), /first after 1 minute, then twice as long each time \(never more than a day\)/);
  assert.deepEqual(retryProblems({ policy: "fixed", count: 11, minutes: 0 }), ["Say how many more tries, from 1 to 10.", "Say how many minutes to wait, from 1 to 1440."]);
});

test("Apply to each's list field is read as a list picker and stored as a reference, never as words", () => {
  const form = parseForm(JSON.stringify([{ key: "items", label: "For each item in", type: "list_ref", required: true }]));
  assert.equal(form[0].type, "list_ref");
  const ref = { node: "trigger", output: "tags" };
  assert.deepEqual(fromFormValue(form[0], toFormValue(form[0], ref)), ref);
  assert.equal(fromFormValue(form[0], ""), "");
  assert.deepEqual(listRefOf(listRefText(ref)), ref);
  assert.equal(listRefOf("not json"), null);
});

test("the builder: the boxes, the list picker (lists only), Do until's editor, the retry options on every action, History's iteration", () => {
  const code = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.match(code, /groupBoxes\(def, /);
  assert.match(code, /data-flow-group=\{b\.id\}/);
  assert.match(code, /if \(field\.type === "list_ref"\) return <ListRefInput /);
  assert.match(code, /filter=\{\(o\) => o\.type === "list"\}/);
  assert.match(code, /\{isUntil && <ConditionEditor node=\{node\} def=\{def\} index=\{index\} onConfig=\{onConfig\} groups=\{untilGroups\(def, node\.id, index\)\} until \/>\}/);
  assert.match(code, /\{step\?\.kind === "action" && <RetryEditor config=\{node\.config\} onConfig=\{onConfig\} \/>\}/);
  assert.match(code, /iterationWords\(s\.iteration, def, index\)/);
  assert.match(code, /backWords\(def, n\.id\)/);
  const editors = stripComments(read("src/components/flows/FlowConditionEditors.tsx"));
  assert.match(editors, /\{!until && <DecideAfter /, "Do until has no Decide after");
  const words = [read("src/lib/flowLoops.ts"), code].join("\n").split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n");
  assert.doesNotMatch(words.replace(/stage(Ref|d)?\w*/g, ""), /"[^"]*\b(tenant|journey|stage)\b[^"]*"/i, "plain words: no tenant, journey or stage in what a person reads");
});

test("a step after a container may read the steps inside it in the dynamic content (they ran before it)", () => {
  const d = loop();
  const after = dynamicGroups(d, "n4", INDEX).map((g) => g.node);
  assert.ok(after.includes("n2") && after.includes("n5"), "the note and the call task inside are above the End");
  assert.ok(!dynamicGroups(d, "n1", INDEX).some((g) => g.node === "n2"), "never above the loop itself");
});
