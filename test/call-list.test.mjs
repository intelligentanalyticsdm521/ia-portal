// SPARK -> Sales -> Call list (process-flow phase 1, 2026-10-14): hot first,
// five outcome buttons, completed calls leave the open list. Pure, no DOM.
//
// MUTATIONS RUN (edit -> npm test -> restore):
//   C1 sortCallTasks: drop the score comparison          -> "hot first" RED
//   C2 applyOutcome: keep completed rows                  -> "a completed call leaves" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { sortCallTasks, heatOf, applyOutcome, CALL_OUTCOMES, outcomeWords, normalizeCallTask } from "../src/lib/callList.ts";

const row = (task_id, score, last_engagement = null, extra = {}) => ({
  task_id, contact_id: task_id * 10, name: `Person ${task_id}`, business: null, score, last_engagement,
  due_at: null, priority: "normal", flow_name: "Weekly outreach", status: "open", ...extra,
});

test("hot first: score high to low, then the latest open or click, then no score last", () => {
  const rows = [
    row(1, 55, "2026-10-10T10:00:00Z"),
    row(2, 90, null),
    row(3, null, "2026-10-13T10:00:00Z"),
    row(4, 55, "2026-10-12T10:00:00Z"),
    row(5, 90, "2026-10-01T10:00:00Z"),
  ];
  assert.deepEqual(sortCallTasks(rows).map((r) => r.task_id), [5, 2, 4, 1, 3]);
  assert.deepEqual(rows.map((r) => r.task_id), [1, 2, 3, 4, 5], "the input is not reordered in place");
});

test("the heat label uses the 80 / 55 ladder", () => {
  assert.equal(heatOf(80).label, "Hot");
  assert.equal(heatOf(79).label, "Warm");
  assert.equal(heatOf(55).label, "Warm");
  assert.equal(heatOf(54).label, "Cold");
  assert.equal(heatOf(null).label, "No score");
});

test("the five outcomes, in order, with the words the contract names", () => {
  assert.deepEqual(CALL_OUTCOMES.map((o) => o.key), ["called", "left_message", "call_later", "not_interested", "booked"]);
  assert.deepEqual(CALL_OUTCOMES.map((o) => o.label), ["Called", "Left a message", "Call later", "Not interested", "Booked"]);
  assert.equal(outcomeWords("booked", "Dana"), "Dana is booked.");
  assert.equal(outcomeWords("call_later", null), "this contact moves to two days from now.");
});

test("a completed call leaves the open list; a message left stays, updated, and the list re-sorts", () => {
  const rows = [row(1, 90), row(2, 60), row(3, 30)];
  assert.deepEqual(applyOutcome(rows, { ...rows[0], status: "completed" }, 1).map((r) => r.task_id), [2, 3]);
  const kept = applyOutcome(rows, { ...rows[2], status: "in_progress", score: 95 }, 3);
  assert.deepEqual(kept.map((r) => r.task_id), [3, 1, 2]);
  assert.equal(kept[0].status, "in_progress");
  assert.deepEqual(applyOutcome(rows, null, 2).map((r) => r.task_id), [1, 3], "no row back: it leaves");
});

test("an answer row with numbers as strings reads as numbers", () => {
  const r = normalizeCallTask({ id: "7", contact_id: "70", score: "82", flow: "Outreach", name: "", status: "open" });
  assert.equal(r.task_id, 7);
  assert.equal(r.score, 82);
  assert.equal(r.flow_name, "Outreach");
  assert.equal(r.name, null);
  assert.equal(normalizeCallTask({ task_id: 1, contact_id: 2, score: null }).score, null);
});
