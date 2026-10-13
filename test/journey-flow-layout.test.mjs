// The visual journey builder's layout: ranks, lanes, edges, orphans, cycles
// and the left-to-right swap. Pure function, no DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  layoutJourney, findEntryId, slotPosition, rawTarget, NODE_W, NODE_H, RANK_GAP, LANE_GAP,
} from "../src/components/spark/journeyFlow/layout.ts";

const step = (id, step_type, next = {}, sort_order = id) => ({
  id, step_type, config: {}, sort_order,
  next_step_id_default: next.d ?? null,
  next_step_id_branch_yes: next.y ?? null,
  next_step_id_branch_no: next.n ?? null,
});
const pick = (layout) => Object.fromEntries(layout.nodes.map((n) => [n.id, [n.rank, n.lane]]));

test("a straight line: one lane, ranks count down from the entry", () => {
  const steps = [step(3, "end"), step(1, "send_email", { d: 2 }), step(2, "wait", { d: 3 })];
  const l = layoutJourney(steps);
  assert.equal(l.entryId, 1);
  assert.deepEqual(pick(l), { 1: [0, 0], 2: [1, 0], 3: [2, 0] });
  assert.deepEqual(l.edges.map((e) => [e.from, e.to, e.label, e.back]), [[1, 2, "next", false], [2, 3, "next", false]]);
  assert.deepEqual(l.orphans, []);
});

test("a yes/no fork that merges: yes keeps the lane, no opens the next lane, the merge sits below both parents", () => {
  // 1 wait -> 2 branch; yes -> 3 email -> 4 wait -> 6 end ; no -> 5 tag -> 6
  const steps = [
    step(1, "wait", { d: 2 }),
    step(2, "branch_score", { y: 3, n: 5 }),
    step(3, "send_email", { d: 4 }),
    step(4, "wait", { d: 6 }),
    step(5, "tag", { d: 6 }),
    step(6, "end"),
  ];
  const l = layoutJourney(steps);
  const p = pick(l);
  assert.deepEqual(p[2], [1, 0]);
  assert.deepEqual(p[3], [2, 0], "yes side keeps the branch's lane");
  assert.deepEqual(p[5], [2, 1], "no side gets the next lane to the right");
  assert.deepEqual(p[6], [4, 0], "merge takes the greatest parent rank (+1): rank of 4 is 3");
  const labels = l.edges.filter((e) => e.from === 2).map((e) => [e.to, e.label]);
  assert.deepEqual(labels, [[3, "yes"], [5, "no"]]);
});

test("a merge where the no side is longer: the merge and the step under it sit below the deeper parent", () => {
  // 1 branch; yes -> 2 -> 5 ; no -> 3 -> 4 -> 5 ; 5 -> 6 end.
  // The yes side's 2 (rank 1) reaches 5 before the no side's 4 (rank 2) does,
  // so 5 must wait for both parents: rank = max(1, 2) + 1 = 3, and 6 under it is 4.
  const steps = [
    step(1, "branch_score", { y: 2, n: 3 }),
    step(2, "send_email", { d: 5 }),
    step(3, "wait", { d: 4 }),
    step(4, "send_sms", { d: 5 }),
    step(5, "tag", { d: 6 }),
    step(6, "end"),
  ];
  const p = pick(layoutJourney(steps));
  assert.deepEqual(p[2], [1, 0]);
  assert.deepEqual(p[4], [2, 1]);
  assert.equal(p[5][0], Math.max(p[2][0], p[4][0]) + 1, "merge rank = greatest parent rank + 1");
  assert.equal(p[5][0], 3);
  assert.equal(p[6][0], 4, "the step under the merge moves down with it");
});

test("a branch side that is empty falls back to the default next; a side set to a deleted step is a stop", () => {
  // Only branch_no and next_step_id_default are set: the engine takes the default on yes.
  const steps = [step(1, "branch_score", { n: 3, d: 2 }), step(2, "end"), step(3, "end")];
  const l = layoutJourney(steps);
  assert.deepEqual(l.edges.map((e) => [e.from, e.to, e.label]), [[1, 2, "yes"], [1, 3, "no"]]);
  assert.equal(rawTarget(steps[0], "yes"), 2);

  // Yes set to a step that was deleted (99): the engine follows 99 and the
  // enrollment completes, so there is no yes arrow and the default is not used.
  const dangling = [step(1, "branch_score", { y: 99, n: 3, d: 2 }), step(2, "end"), step(3, "end")];
  const ld = layoutJourney(dangling);
  assert.equal(ld.entryId, 1);
  assert.deepEqual(ld.edges.map((e) => [e.from, e.to, e.label]), [[1, 3, "no"]]);
  assert.deepEqual(ld.orphans.map((n) => n.id), [2], "the default is not reached through the yes side");
  assert.equal(rawTarget(dangling[0], "yes"), 99);
});

test("a fork that does not merge: two separate tails in two lanes", () => {
  const steps = [
    step(1, "branch_email_opened", { y: 2, n: 3 }),
    step(2, "send_sms", { d: 4 }),
    step(3, "send_email", { d: 5 }),
    step(4, "end"),
    step(5, "end"),
  ];
  const p = pick(layoutJourney(steps));
  assert.deepEqual(p, { 1: [0, 0], 2: [1, 0], 4: [2, 0], 3: [1, 1], 5: [2, 1] });
});

test("an orphan is returned on its own list, placed after the journey", () => {
  const steps = [step(1, "send_email", { d: 2 }), step(2, "end"), step(9, "tag", { d: 2 }, 0)];
  // 9 points at 2 but nothing points at 9 and it has the lowest order, so it
  // would be the entry: pin the entry to 1 to make 9 the orphan.
  const l = layoutJourney(steps, "TB", { entryId: 1 });
  assert.deepEqual(l.nodes.map((n) => n.id), [1, 2]);
  assert.deepEqual(l.orphans.map((n) => n.id), [9]);
  assert.ok(l.orphans[0].rank > Math.max(...l.nodes.map((n) => n.rank)), "orphans sit past the last rank");
  assert.ok(!l.edges.some((e) => e.from === 9), "no edges are drawn from an orphan");

  // And an unreachable step that nothing points at and that sorts last.
  const l2 = layoutJourney([step(1, "send_email", { d: 2 }), step(2, "end"), step(7, "wait")]);
  assert.equal(l2.entryId, 1);
  assert.deepEqual(l2.orphans.map((n) => n.id), [7]);
});

test("a cycle: the closing edge is flagged back, and the layout finishes", () => {
  // 1 -> 2 -> 3 -> back to 2
  const steps = [step(1, "send_email", { d: 2 }), step(2, "wait", { d: 3 }), step(3, "send_email", { d: 2 })];
  const l = layoutJourney(steps);
  assert.deepEqual(pick(l), { 1: [0, 0], 2: [1, 0], 3: [2, 0] });
  const back = l.edges.filter((e) => e.back);
  assert.deepEqual(back.map((e) => [e.from, e.to]), [[3, 2]]);
  // A self-loop and an all-loop journey also finish.
  const self = layoutJourney([step(1, "wait", { d: 1 })]);
  assert.equal(self.edges[0].back, true);
  const ring = layoutJourney([step(1, "wait", { d: 2 }), step(2, "wait", { d: 1 })]);
  assert.equal(ring.entryId, 1, "when every step is pointed to, the first by order starts");
  assert.equal(ring.nodes.length, 2);
});

test("the entry is the step nothing points to; ties go to the first by saved order, then the lowest id", () => {
  assert.equal(findEntryId([]), null);
  assert.equal(findEntryId([step(5, "end"), step(4, "wait", { d: 5 })]), 4);
  assert.equal(findEntryId([step(8, "end", {}, 0), step(3, "end", {}, 0)]), 3);
  assert.equal(findEntryId([step(8, "end", {}, -1), step(3, "end", {}, 0)]), 8);
  // A branch whose side falls back to the default pointer still points there.
  assert.equal(findEntryId([step(2, "end", {}, 0), step(1, "branch_score", { d: 2 }, 1)]), 1);
});

test("LR swaps the axes: rank runs across, lane runs down", () => {
  const steps = [step(1, "branch_score", { y: 2, n: 3 }), step(2, "end"), step(3, "end")];
  const tb = layoutJourney(steps, "TB");
  const lr = layoutJourney(steps, "LR");
  const at = (l, id) => l.nodes.find((n) => n.id === id);
  assert.deepEqual([at(tb, 3).rank, at(tb, 3).lane], [at(lr, 3).rank, at(lr, 3).lane], "same grid either way");
  assert.deepEqual({ x: at(tb, 3).x, y: at(tb, 3).y }, { x: NODE_W + LANE_GAP, y: NODE_H + RANK_GAP });
  assert.deepEqual({ x: at(lr, 3).x, y: at(lr, 3).y }, { x: NODE_W + RANK_GAP, y: NODE_H + LANE_GAP });
  assert.equal(lr.direction, "LR");
  assert.deepEqual(slotPosition(2, 0, "LR"), { x: 2 * (NODE_W + RANK_GAP), y: 0 });
});

test("rankOffset reserves the start card's slot and counts it in the canvas size", () => {
  const l = layoutJourney([step(1, "end")], "TB", { rankOffset: 1 });
  assert.equal(l.nodes[0].rank, 0);
  assert.equal(l.nodes[0].y, NODE_H + RANK_GAP);
  assert.equal(l.height, 2 * NODE_H + RANK_GAP);
  const empty = layoutJourney([], "TB", { rankOffset: 1 });
  assert.equal(empty.entryId, null);
  assert.equal(empty.height, NODE_H);
});
