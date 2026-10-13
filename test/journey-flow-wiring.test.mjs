// Adding, removing and branching a step in the visual journey builder: the
// API writes each one makes, and the check that runs before Save / Activate.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  insertBetween, finishInsert, removeStep, wireBranch, orderUpdates, engineStartId, targetOf,
} from "../src/components/spark/journeyFlow/wiring.ts";
import { validateJourney } from "../src/components/spark/journeyFlow/validate.ts";
import { layoutJourney } from "../src/components/spark/journeyFlow/layout.ts";

/** Settings that satisfy each step's required rule, so a fixture only fails the rule a test is about. */
const READY = {
  send_email: { subject: "Hi", body_html: "Hello" },
  send_sms: { message: "Hi" },
  wait: { days: 1 },
  tag: { tag_name: "VIP" },
  remove_tag: { tag_name: "VIP" },
  update_field: { field: "lifecycle_stage", value: "customer" },
  subautomation_call: { task_id: 4 },
  crm_task_create: { title: "Call them" },
  goal: { when: { contact_field: "lifecycle_stage", equals: "customer" } },
  branch_score: { gte: 50 },
};

const step = (id, step_type, next = {}, sort_order = id, config = READY[step_type] ?? {}) => ({
  id, step_type, config, sort_order,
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

test("validate: a step without the settings the engine needs is an error, one per step, from the catalog's rule", () => {
  // Every step type with a required rule, each with empty settings, chained to an End.
  const types = ["send_email", "send_sms", "wait", "tag", "remove_tag", "update_field", "subautomation_call", "crm_task_create", "goal"];
  const empty = types.map((t, i) => step(i + 1, t, { d: i + 2 }, i, {}));
  empty.push(step(types.length + 1, "end", {}, types.length));
  const r = validateJourney(empty, layoutJourney(empty));
  assert.equal(r.ok, false, "Switch on is refused");
  const needs = r.problems.filter((p) => p.level === "error" && /needs /.test(p.message));
  assert.deepEqual(needs.map((p) => p.stepId), types.map((_, i) => i + 1), "one error per step, naming the step");
  assert.match(needs[0].message, /^"Send an email" needs a template, or both a subject and a message\./);
  assert.match(needs[2].message, /^"Wait" needs a number of days, hours or minutes above 0\./);

  // Filled in, the same journey passes.
  const filled = types.map((t, i) => step(i + 1, t, { d: i + 2 }, i));
  filled.push(step(types.length + 1, "end", {}, types.length));
  assert.deepEqual(validateJourney(filled, layoutJourney(filled)), { ok: true, problems: [] });

  // A template alone is enough for an email; a wait of 0 is not a wait; an old add_tag { tag } counts.
  const alt = [
    step(1, "send_email", { d: 2 }, 0, { template_key: "marketing.welcome" }),
    step(2, "wait", { d: 3 }, 1, { days: 0, hours: 0 }),
    step(3, "add_tag", { d: 4 }, 2, { tag: "VIP" }),
    step(4, "end", {}, 3),
  ];
  const ra = validateJourney(alt, layoutJourney(alt));
  assert.deepEqual(ra.problems.map((p) => p.stepId), [2]);
});

test("validate: a branch side set to a deleted step is an error that says so (the engine follows it and stops)", () => {
  const steps = [step(1, "branch_score", { y: 99, n: 2, d: 3 }, 0), step(2, "end", {}, 1), step(3, "end", {}, 2)];
  const r = validateJourney(steps, layoutJourney(steps, "TB", { entryId: 1 }));
  assert.equal(r.ok, false);
  const yes = r.problems.filter((p) => p.stepId === 1);
  assert.equal(yes.length, 1, "one finding for the yes side, not a second 'nothing on its yes side'");
  assert.match(yes[0].message, /^Yes side of "Branch on score" points at a step that was deleted/);
  assert.equal(targetOf(steps, 1, "yes"), null, "the panel shows the yes side as stopping");
  // A plain step whose next was deleted says so too.
  const plain = [step(1, "send_email", { d: 42 }, 0)];
  assert.match(validateJourney(plain, layoutJourney(plain)).problems[0].message, /leads to a step that was deleted/);
});
