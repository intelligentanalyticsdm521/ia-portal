// The flow builder's layout (process-flow phase 1, 2026-10-14): the one
// layout engine (flows/layout.ts layoutGraph) with NAMED outcomes. A split has
// one lane per outcome, in the catalog's order. Phase 3 (2026-10-15) deleted
// the legacy yes/no journey editor and its adapter (layoutJourney, and
// test/journey-flow-layout.test.mjs with it); the cases that file pinned on
// the shared algorithm (a fork that never merges, orphans after the flow) are
// pinned here on layoutGraph.
//
// MUTATION RUN (edit -> npm test -> restore):
//   L1 in layoutGraph, make every slot keep the parent's lane
//      (`k.slot > 0 ? null : ...` -> `null && ...` i.e. always the parent lane)
//      -> "one lane per outcome" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutGraph, slotPosition } from "../src/components/flows/layout.ts";
import { toGraph, catalogIndex, normalizeCatalog, parseDefinition } from "../src/lib/flowDefinition.ts";

const CATALOG = normalizeCatalog({
  data: [
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", form_json: "[{\"key\":\"campaign_id\",\"label\":\"Campaign\",\"type\":\"campaign\",\"required\":true}]", allowed: true },
      { step_key: "spark.split_engagement", kind: "split", display_name: "Did they open it?", outcomes_json: "[\"opened\",\"clicked\",\"not_opened\"]", allowed: true },
      { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", allowed: true },
    ] },
    { connector_key: "global", product_key: null, display_name: "Global", sort: 60, steps: [
      { step_key: "global.wait", kind: "wait", display_name: "Wait", allowed: true },
      { step_key: "global.end", kind: "end", display_name: "End", allowed: true },
    ] },
  ],
});
const INDEX = catalogIndex(CATALOG);

// n1 send -> n2 wait -> n3 split: opened -> n4, clicked -> n5, not_opened -> n6; n4,n5,n6 -> n7 end
const DEF = parseDefinition({
  version: 1,
  start: { step_key: "spark.start_schedule", config: {} },
  entry: "n1",
  nodes: [
    { id: "n1", step_key: "spark.send_campaign", config: { campaign_id: 3 }, next: "n2" },
    { id: "n2", step_key: "global.wait", config: { days: 3 }, next: "n3" },
    { id: "n3", step_key: "spark.split_engagement", config: {}, outcomes: { opened: "n4", clicked: "n5", not_opened: "n6" } },
    { id: "n4", step_key: "spark.add_tag", config: { tag_name: "warm" }, next: "n7" },
    { id: "n5", step_key: "spark.add_tag", config: { tag_name: "hot" }, next: "n7" },
    { id: "n6", step_key: "spark.add_tag", config: { tag_name: "cold" }, next: "n7" },
    { id: "n7", step_key: "global.end", config: {} },
  ],
  exit_tags: ["replied"],
});

const pick = (l) => Object.fromEntries(l.nodes.map((n) => [n.id, [n.rank, n.lane]]));

test("one lane per outcome, in the catalog's order; the merge sits below every parent", () => {
  const l = layoutGraph(toGraph(DEF, INDEX), "TB", { entryId: DEF.entry });
  const p = pick(l);
  assert.deepEqual(p.n3, [2, 0]);
  assert.deepEqual(p.n4, [3, 0], "the first outcome (opened) keeps the split's lane");
  assert.deepEqual(p.n5, [3, 1], "clicked opens the next lane");
  assert.deepEqual(p.n6, [3, 2], "did not open opens the one after");
  assert.equal(p.n7[0], 4, "the end sits below all three");
  const splitEdges = l.edges.filter((e) => e.from === "n3").map((e) => [e.label, e.to, e.slot]);
  assert.deepEqual(splitEdges, [["opened", "n4", 0], ["clicked", "n5", 1], ["not_opened", "n6", 2]]);
});

test("a longer tail on a later outcome stays in that outcome's lane, under it", () => {
  // opened -> n4 end ; clicked -> n5 end ; not_opened -> n6 tag -> n8 wait -> n9 end
  const def = parseDefinition({
    ...DEF,
    nodes: [
      ...DEF.nodes.filter((n) => !["n4", "n5", "n6", "n7"].includes(n.id)),
      { id: "n4", step_key: "global.end", config: {} },
      { id: "n5", step_key: "global.end", config: {} },
      { id: "n6", step_key: "spark.add_tag", config: {}, next: "n8" },
      { id: "n8", step_key: "global.wait", config: {}, next: "n9" },
      { id: "n9", step_key: "global.end", config: {} },
    ],
  });
  const p = pick(layoutGraph(toGraph(def, INDEX), "TB", { entryId: def.entry }));
  assert.equal(p.n8[1], p.n6[1], "the wait sits in the did-not-open lane");
  assert.equal(p.n9[1], p.n6[1], "and so does its end");
  assert.notEqual(p.n6[1], p.n4[1]);
});

test("two outcomes to the same step draw two edges and place the step once", () => {
  const def = parseDefinition({ ...DEF, nodes: DEF.nodes.map((n) => (n.id === "n3" ? { ...n, outcomes: { opened: "n4", clicked: "n4", not_opened: "n6" } } : n)) });
  const l = layoutGraph(toGraph(def, INDEX), "TB", { entryId: def.entry });
  const ids = l.nodes.map((n) => n.id);
  assert.equal(ids.filter((x) => x === "n4").length, 1);
  assert.equal(l.edges.filter((e) => e.from === "n3" && e.to === "n4").length, 2);
  assert.ok(l.orphans.some((o) => o.id === "n5"), "nothing reaches n5 any more: it is Not connected");
});

test("21 Oct 2026: an outcome left empty draws its line into the one End; with no End stored it draws none", () => {
  const def = parseDefinition({ ...DEF, nodes: DEF.nodes.map((n) => (n.id === "n3" ? { ...n, outcomes: { opened: "n4", clicked: null, not_opened: "n6" } } : n)) });
  const g = toGraph(def, INDEX).find((x) => x.id === "n3");
  assert.deepEqual(g.edges.map((e) => [e.label, e.slot, e.to]), [["opened", 0, "n4"], ["clicked", 1, "n7"], ["not_opened", 2, "n6"]], "slots keep their place in the outcome order");
  const noEnd = { ...def, nodes: def.nodes.filter((n) => n.id !== "n7") };
  assert.deepEqual(toGraph(noEnd, INDEX).find((x) => x.id === "n3").edges.map((e) => e.label), ["opened", "not_opened"]);
});

test("rankOffset reserves the start card; LR swaps the axes", () => {
  const tb = layoutGraph(toGraph(DEF, INDEX), "TB", { entryId: "n1", rankOffset: 1 });
  const n1 = tb.nodes.find((n) => n.id === "n1");
  assert.deepEqual({ x: n1.x, y: n1.y }, slotPosition(1, 0, "TB"));
  const lr = layoutGraph(toGraph(DEF, INDEX), "LR", { entryId: "n1", rankOffset: 1 });
  const m1 = lr.nodes.find((n) => n.id === "n1");
  assert.deepEqual({ x: m1.x, y: m1.y }, slotPosition(1, 0, "LR"));
});

test("no entry (an empty journey): nothing placed, every node is an orphan, nothing loops", () => {
  const l = layoutGraph(toGraph(DEF, INDEX), "TB", { entryId: null });
  assert.equal(l.nodes.length, 0);
  assert.equal(l.orphans.length, DEF.nodes.length);
});

test("a loop back up the flow is flagged back and the layout finishes", () => {
  const def = parseDefinition({ ...DEF, nodes: DEF.nodes.map((n) => (n.id === "n6" ? { ...n, next: "n2" } : n)) });
  const l = layoutGraph(toGraph(def, INDEX), "TB", { entryId: "n1" });
  const back = l.edges.find((e) => e.from === "n6" && e.to === "n2");
  assert.equal(back.back, true);
});

test("a split that never merges: each outcome keeps its own tail in its own lane", () => {
  const def = parseDefinition({ ...DEF, nodes: [
    { id: "n3", step_key: "spark.split_engagement", config: {}, outcomes: { opened: "n4", clicked: null, not_opened: "n6" } },
    { id: "n4", step_key: "spark.add_tag", config: {}, next: "n5" },
    { id: "n5", step_key: "global.end", config: {} },
    { id: "n6", step_key: "spark.add_tag", config: {}, next: "n7" },
    { id: "n7", step_key: "global.end", config: {} },
  ], entry: "n3" });
  const l = layoutGraph(toGraph(def, INDEX), "TB", { entryId: "n3" });
  assert.deepEqual(pick(l), { n3: [0, 0], n4: [1, 0], n5: [2, 0], n6: [1, 1], n7: [2, 1] });
  assert.deepEqual(l.orphans, []);
});

test("a step nothing reaches is an orphan, in its own strip one rank past the flow, in the order given", () => {
  const def = parseDefinition({ ...DEF, nodes: [
    { id: "n1", step_key: "spark.add_tag", config: {}, next: "n2" },
    { id: "n2", step_key: "global.end", config: {} },
    { id: "n8", step_key: "spark.add_tag", config: {}, next: null },
    { id: "n9", step_key: "global.wait", config: {}, next: null },
  ], entry: "n1" });
  const l = layoutGraph(toGraph(def, INDEX), "TB", { entryId: "n1" });
  assert.deepEqual(l.nodes.map((n) => n.id), ["n1", "n2"]);
  assert.deepEqual(l.orphans.map((n) => [n.id, n.rank, n.lane]), [["n8", 3, 0], ["n9", 3, 1]]);
});
