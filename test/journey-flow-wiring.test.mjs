// Adding, removing and branching a step in the visual journey builder: the
// API writes each one makes, and the check that runs before Save / Activate.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  insertBetween, finishInsert, removeStep, wireBranch, orderUpdates, engineStartId, targetOf,
} from "../src/components/spark/journeyFlow/wiring.ts";
import { validateJourney } from "../src/components/spark/journeyFlow/validate.ts";
import { layoutJourney } from "../src/components/spark/journeyFlow/layout.ts";

const step = (id, step_type, next = {}, sort_order = id) => ({
  id, step_type, config: {}, sort_order,
  next_step_id_default: next.d ?? null,
  next_step_id_branch_yes: next.y ?? null,
  next_step_id_branch_no: next.n ?? null,
});

/** Apply a plan the way the modal does, against an in-memory copy. */
function apply(steps, updates) {
  const copy = steps.map((s) => ({ ...s }));
  for (const u of updates) Object.assign(copy.find((s) => s.id === u.id), u.patch);
  return copy;
}

test("insertBetween on an edge: A -> new -> B, written as POST new (pointing at B) then PUT A", () => {
  const steps = [step(1, "send_email", { d: 2 }), step(2, "end")];
  const plan = insertBetween(steps, { fromId: 1, side: "next" }, "wait", { days: 3 });
  assert.equal(plan.create.step_type, "wait");
  assert.deepEqual(plan.create.config, { days: 3 });
  assert.equal(plan.create.next_step_id_default, 2);
  assert.equal(plan.create.sort_order, 3, "after every other step, so it never becomes the start");
  assert.deepEqual(finishInsert(plan, 10), { id: 1, patch: { next_step_id_default: 10 } });
  const after = apply([...steps, { id: 10, ...plan.create }], [finishInsert(plan, 10)]);
  const l = layoutJourney(after);
  assert.deepEqual(l.edges.map((e) => [e.from, e.to]), [[1, 10], [10, 2]]);
});

test("insertBetween after a leaf, on a branch side, and before the first step", () => {
  const leaf = insertBetween([step(1, "send_email")], { fromId: 1, side: "next" }, "end");
  assert.equal(leaf.create.next_step_id_default, null);
  assert.deepEqual(leaf.parent, { id: 1, field: "next_step_id_default" });

  const fork = [step(1, "branch_score", { y: 2, n: 3 }), step(2, "end"), step(3, "end")];
  const no = insertBetween(fork, { fromId: 1, side: "no" }, "tag", { tag_name: "cold" });
  assert.equal(no.create.next_step_id_default, 3);
  assert.deepEqual(finishInsert(no, 9), { id: 1, patch: { next_step_id_branch_no: 9 } });

  // A branch inserted on an edge keeps the old child on its yes side.
  const newFork = insertBetween([step(1, "wait", { d: 2 }), step(2, "end")], { fromId: 1, side: "next" }, "branch_email_opened");
  assert.equal(newFork.create.next_step_id_branch_yes, 2);
  assert.equal(newFork.create.next_step_id_default, null);

  // Before the first step: no parent write, and the lowest saved order so the engine starts there.
  const steps = [step(1, "send_email", { d: 2 }, 0), step(2, "end", {}, 1)];
  const first = insertBetween(steps, { fromId: null, side: "next" }, "wait", { days: 1 });
  assert.equal(first.parent, null);
  assert.equal(first.create.next_step_id_default, 1);
  assert.equal(first.create.sort_order, -1);
  assert.equal(engineStartId([...steps, { id: 5, ...first.create }]), 5);

  // The very first step of an empty journey.
  const empty = insertBetween([], { fromId: null, side: "next" }, "send_email");
  assert.equal(empty.create.sort_order, 0);
  assert.equal(empty.create.next_step_id_default, null);
});

test("removeStep rewires the parent to the child, then deletes", () => {
  const steps = [step(1, "send_email", { d: 2 }), step(2, "wait", { d: 3 }), step(3, "end")];
  const plan = removeStep(steps, 2);
  assert.equal(plan.deleteId, 2);
  assert.equal(plan.child, 3);
  assert.deepEqual(plan.updates, [{ id: 1, patch: { next_step_id_default: 3 } }]);
  const after = apply(steps, plan.updates).filter((s) => s.id !== 2);
  assert.deepEqual(layoutJourney(after).edges.map((e) => [e.from, e.to]), [[1, 3]]);
});

test("removeStep of the first step makes its child the start; of a branch keeps the yes side and reports the no side", () => {
  const steps = [step(1, "send_email", { d: 2 }, 0), step(2, "wait", { d: 3 }, 5), step(3, "end", {}, 1)];
  const plan = removeStep(steps, 1);
  assert.deepEqual(plan.updates, [{ id: 2, patch: { sort_order: 0 } }]);
  const after = apply(steps, plan.updates).filter((s) => s.id !== 1);
  assert.equal(engineStartId(after), 2);

  const fork = [step(1, "wait", { d: 2 }), step(2, "branch_score", { y: 3, n: 4 }), step(3, "end"), step(4, "end")];
  const fp = removeStep(fork, 2);
  assert.equal(fp.child, 3);
  assert.equal(fp.detached, 4);
  assert.deepEqual(fp.updates, [{ id: 1, patch: { next_step_id_default: 3 } }]);

  // A leaf: the parent's pointer is cleared.
  const lp = removeStep([step(1, "send_email", { d: 2 }), step(2, "end")], 2);
  assert.deepEqual(lp.updates, [{ id: 1, patch: { next_step_id_default: null } }]);
  // A step pointing at itself does not become its own child.
  assert.equal(removeStep([step(1, "wait", { d: 1 })], 1).child, null);
});

test("wireBranch sets both sides and clears the hidden default; refuses bad targets", () => {
  const steps = [step(1, "branch_score", { d: 2 }), step(2, "end"), step(3, "end"), step(4, "wait")];
  const ok = wireBranch(steps, 1, 2, 3);
  assert.deepEqual(ok, { ok: true, update: { id: 1, patch: { next_step_id_branch_yes: 2, next_step_id_branch_no: 3, next_step_id_default: null } } });
  assert.equal(wireBranch(steps, 1, 1, 3).ok, false, "cannot loop to itself");
  assert.equal(wireBranch(steps, 1, 99, 3).ok, false, "target must exist");
  assert.equal(wireBranch(steps, 4, 2, 3).ok, false, "only a branch has sides");
  assert.equal(wireBranch(steps, 1, null, null).ok, true, "stopping on both sides is allowed");
  // Fallback reading matches the engine: an empty side falls back to the default.
  assert.equal(targetOf(steps, 1, "no"), 2);
});

test("orderUpdates numbers the steps down the picture, so the engine starts at the first card", () => {
  const steps = [step(1, "send_email", { d: 2 }, 7), step(2, "end", {}, 0), step(5, "wait", {}, 3)];
  const l = layoutJourney(steps, "TB", { entryId: 1 });
  const ups = orderUpdates(l);
  assert.deepEqual(ups, [{ id: 1, patch: { sort_order: 0 } }, { id: 2, patch: { sort_order: 1 } }, { id: 5, patch: { sort_order: 2 } }]);
  assert.equal(engineStartId(apply(steps, ups)), 1);
  assert.deepEqual(orderUpdates(layoutJourney(apply(steps, ups), "TB", { entryId: 1 })), [], "nothing to write the second time");
});

test("validate: a complete journey passes; each rule names its step", () => {
  const good = [step(1, "wait", { d: 2 }, 0), step(2, "branch_email_opened", { y: 3, n: 4 }, 1), step(3, "end", {}, 2), step(4, "end", {}, 3)];
  assert.deepEqual(validateJourney(good, layoutJourney(good)), { ok: true, problems: [] });

  const none = validateJourney([], layoutJourney([]));
  assert.equal(none.ok, false);

  // Missing next, missing no side, orphan, unknown type.
  const bad = [
    step(1, "send_email", { d: 2 }, 0),
    step(2, "branch_score", { y: 3 }, 1),
    step(3, "tag", {}, 2),
    step(8, "mystery_step", { d: 1 }, 9),
  ];
  const l = layoutJourney(bad, "TB", { entryId: 1 });
  const r = validateJourney(bad, l);
  assert.equal(r.ok, false);
  const errs = r.problems.filter((p) => p.level === "error");
  assert.ok(errs.some((p) => p.stepId === 2 && /no side/.test(p.message)), "branch without a no side");
  assert.ok(errs.some((p) => p.stepId === 3 && /nothing after it/.test(p.message)), "tag with no next");
  assert.ok(errs.some((p) => p.stepId === 8 && /does not run/.test(p.message)), "unknown type");
  assert.ok(errs.some((p) => p.stepId === 8 && /not connected/.test(p.message)), "orphan");
});

test("validate warns (does not refuse) when no Wait comes before Branch on email opened", () => {
  const steps = [step(1, "send_email", { d: 2 }, 0), step(2, "branch_email_opened", { y: 3, n: 3 }, 1), step(3, "end", {}, 2)];
  const r = validateJourney(steps, layoutJourney(steps));
  assert.equal(r.ok, true);
  assert.deepEqual(r.problems.map((p) => [p.level, p.stepId]), [["warning", 2]]);
  // A wait further up (not just the step before) counts.
  const withWait = [step(1, "wait", { d: 2 }, 0), step(2, "send_email", { d: 3 }, 1), step(3, "branch_email_opened", { y: 4, n: 4 }, 2), step(4, "end", {}, 3)];
  assert.deepEqual(validateJourney(withWait, layoutJourney(withWait)).problems, []);
});

test("validate warns when the saved order would start the engine elsewhere", () => {
  const steps = [step(1, "send_email", { d: 2 }, 5), step(2, "end", {}, 0)];
  const r = validateJourney(steps, layoutJourney(steps));
  assert.equal(r.ok, true);
  assert.ok(r.problems.some((p) => p.level === "warning" && /saved order/.test(p.message)));
});
