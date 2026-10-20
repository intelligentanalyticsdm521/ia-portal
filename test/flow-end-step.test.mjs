// Every flow ends in an End card (Brandon, 20 Oct 2026): a new flow is a Trigger
// and one End; every "Go to" lists the flow's Ends and "A new End"; End is in
// the steps library under Timing and control; the End card says why a person leaves.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  newFlowDefinition, addEndAt, NEW_END_VALUE, END_STEP_KEY, normalizeCatalog, catalogIndex, libraryGroupOf, LIBRARY_GROUPS, nodeSummary, nodeExits,
} from "../src/lib/flowDefinition.ts";

const CAT = normalizeCatalog({ data: [
  { connector_key: "global", display_name: "Flow", steps: [
    { step_key: "global.end", kind: "end", display_name: "End", description: "The person leaves the flow.", category: "timing", form: [{ key: "reason", label: "Why they leave (shows in History)", type: "text" }] },
    { step_key: "global.condition", kind: "split", display_name: "Condition", description: "", category: "condition", outcomes: ["yes", "no"], form: [] },
  ] },
  { connector_key: "oliver", display_name: "OLIVER", steps: [
    { step_key: "oliver.start_x", kind: "start", display_name: "Month ends", description: "", subject: "business", form: [] },
  ] },
] });
const index = catalogIndex(CAT);

test("a new flow is a Trigger card and one End card", () => {
  const d = newFlowDefinition();
  assert.deepEqual(d.nodes, [{ id: "n1", step_key: "global.end", config: {} }]);
  assert.equal(d.entry, "n1");
  assert.equal(d.start.step_key, "spark.start_manual");
  assert.equal(nodeSummary(d.nodes[0], d, index), "The person leaves the flow");
});

test("the End card says the flow is done after a business trigger, and shows its reason", () => {
  const d = { ...newFlowDefinition("oliver.start_x") };
  assert.equal(nodeSummary(d.nodes[0], d, index), "The flow is done");
  d.nodes[0].config = { reason: "no response" };
  assert.equal(nodeSummary(d.nodes[0], d, index), "Why they leave: no response");
});

test("End is in the steps library under Timing and control", () => {
  assert.equal(LIBRARY_GROUPS.find((g) => g.key === libraryGroupOf(index.get("global.end"))).label, "Timing and control");
});

test("A new End on a Condition's If yes / If no exit points that exit at a new End card", () => {
  let d = newFlowDefinition();
  d.nodes.push({ id: "n2", step_key: "global.condition", config: {}, outcomes: { yes: "n1", no: null } });
  d.entry = "n2";
  const r = addEndAt(d, { fromId: "n2", exit: "no" });
  assert.equal(r.id, "n3");
  assert.equal(r.def.nodes.find((n) => n.id === "n2").outcomes.no, "n3");
  assert.equal(r.def.nodes.find((n) => n.id === "n3").step_key, END_STEP_KEY);
  assert.equal(NEW_END_VALUE, "__new_end__");
  assert.deepEqual(nodeExits(r.def.nodes[1], index.get("global.condition")).map((e) => e.to), ["n1", "n3"]);
});

test("the Go to dropdown lists the Ends, A new End, then the steps; the old Nothing line no longer says the flow ends", () => {
  const src = fs.readFileSync(new URL("../src/components/flows/FlowBuilderModal.tsx", import.meta.url), "utf8");
  assert.match(src, /ends\.map\(\(n, i\)[\s\S]{0,200}<option value=\{NEW_END_VALUE\}>A new End<\/option>[\s\S]{0,120}steps\.map/);
  assert.doesNotMatch(src, /Nothing: the \$\{noun\} ends here/);
  assert.match(src, /to === NEW_END_VALUE/);
  const list = fs.readFileSync(new URL("../src/components/flows/FlowsList.tsx", import.meta.url), "utf8");
  assert.match(list, /definition: newFlowDefinition\(\)/);
});
