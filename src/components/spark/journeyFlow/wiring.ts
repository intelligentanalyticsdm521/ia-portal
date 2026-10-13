// wiring — how adding, removing and branching a step rewires the journey.
// PURE: each function answers with the API writes to make; the modal makes them.
//
// The engine walks pointers (next_step_id_default, next_step_id_branch_yes,
// next_step_id_branch_no) and starts at the first step by saved order
// (automationRuntime.js line 753). So every change here keeps two things true:
// the arrows on the canvas are the pointers in the database, and the step the
// canvas draws first is the step the engine starts at.
import { isForkStep } from "./stepCatalog";
import { findEntryId, outgoing, type FlowLayout, type FlowStep } from "./layout";

export type Side = "next" | "yes" | "no";
export type PointerField = "next_step_id_default" | "next_step_id_branch_yes" | "next_step_id_branch_no";

export interface StepPatch {
  next_step_id_default?: number | null;
  next_step_id_branch_yes?: number | null;
  next_step_id_branch_no?: number | null;
  sort_order?: number;
}
export interface StepUpdate { id: number; patch: StepPatch }

/** The pointer column a side is stored in. */
export function sideField(side: Side): PointerField {
  return side === "yes" ? "next_step_id_branch_yes" : side === "no" ? "next_step_id_branch_no" : "next_step_id_default";
}

/** Where this side of a step leads now, the way the engine reads it (fallbacks included). */
export function targetOf(steps: FlowStep[], fromId: number, side: Side): number | null {
  const ids = new Set(steps.map((s) => s.id));
  const from = steps.find((s) => s.id === fromId);
  if (!from) return null;
  const want = isForkStep(from.step_type) ? (side === "next" ? "yes" : side) : "next";
  return outgoing(from, ids).find((e) => e.label === want)?.to ?? null;
}

/** The step the engine starts at: first by saved order, then lowest id. */
export function engineStartId(steps: FlowStep[]): number | null {
  if (!steps.length) return null;
  return [...steps].sort((a, b) => (Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)) || a.id - b.id)[0].id;
}

function sortOrders(steps: FlowStep[]): number[] {
  return steps.map((s) => Number(s.sort_order ?? 0));
}

export interface InsertPlan {
  /** The body for POST /automations/:id/steps. */
  create: {
    step_type: string;
    config: Record<string, unknown>;
    sort_order: number;
    next_step_id_default: number | null;
    next_step_id_branch_yes: number | null;
    next_step_id_branch_no: number | null;
  };
  /** The parent side to point at the new step once its id is known; null when inserting before the first step. */
  parent: { id: number; field: PointerField } | null;
}

/**
 * Insert a new step on an edge (A -> new -> B), after a leaf (A -> new), or
 * before the first step (new -> first; `fromId` null).
 *
 * The new step points at whatever the side pointed at before (on its yes side
 * when it is a branch). A step inserted before the first step takes a saved
 * order below every other, so the engine starts at it; any other new step goes
 * after every other.
 */
export function insertBetween(
  steps: FlowStep[],
  at: { fromId: number | null; side: Side },
  stepType: string,
  config: Record<string, unknown> = {},
): InsertPlan {
  const orders = sortOrders(steps);
  let child: number | null;
  let sortOrder: number;
  let parent: InsertPlan["parent"] = null;
  if (at.fromId == null) {
    child = findEntryId(steps);
    sortOrder = orders.length ? Math.min(...orders) - 1 : 0;
  } else {
    const from = steps.find((s) => s.id === at.fromId);
    if (!from) throw new Error(`Step ${at.fromId} is not in this journey.`);
    const side: Side = isForkStep(from.step_type) ? (at.side === "next" ? "yes" : at.side) : "next";
    child = targetOf(steps, from.id, side);
    sortOrder = orders.length ? Math.max(...orders) + 1 : 0;
    parent = { id: from.id, field: sideField(side) };
  }
  const forks = isForkStep(stepType);
  return {
    create: {
      step_type: stepType,
      config,
      sort_order: sortOrder,
      next_step_id_default: forks ? null : child,
      next_step_id_branch_yes: forks ? child : null,
      next_step_id_branch_no: null,
    },
    parent,
  };
}

/** The parent write that finishes an insert, once POST has answered with the new id. */
export function finishInsert(plan: InsertPlan, newId: number): StepUpdate | null {
  if (!plan.parent) return null;
  return { id: plan.parent.id, patch: { [plan.parent.field]: newId } };
}

export interface RemovePlan {
  /** Writes to make BEFORE the delete, so nothing points at a step that is gone. */
  updates: StepUpdate[];
  deleteId: number;
  /** The child that took the removed step's place, or null when it was a leaf. */
  child: number | null;
  /** A branch's no side, which is no longer reached through this spot. */
  detached: number | null;
}

/**
 * Remove a step and close the gap: every pointer to it now points at its
 * child (its next step; for a branch, its yes side). When it was the first
 * step, its child takes the lowest saved order so the engine starts there.
 */
export function removeStep(steps: FlowStep[], id: number): RemovePlan {
  const removed = steps.find((s) => s.id === id);
  if (!removed) throw new Error(`Step ${id} is not in this journey.`);
  const forks = isForkStep(removed.step_type);
  let child = targetOf(steps, id, forks ? "yes" : "next");
  if (child === id) child = null;
  let detached = forks ? targetOf(steps, id, "no") : null;
  if (detached === id || detached === child) detached = null;

  const fields: PointerField[] = ["next_step_id_default", "next_step_id_branch_yes", "next_step_id_branch_no"];
  const updates: StepUpdate[] = [];
  for (const s of steps) {
    if (s.id === id) continue;
    const patch: StepPatch = {};
    for (const f of fields) if (s[f] != null && Number(s[f]) === id) patch[f] = child;
    if (Object.keys(patch).length) updates.push({ id: s.id, patch });
  }
  const wasEntry = findEntryId(steps) === id || engineStartId(steps) === id;
  if (wasEntry && child != null) {
    const rest = steps.filter((s) => s.id !== id);
    if (engineStartId(rest) !== child) {
      const min = Math.min(...sortOrders(rest));
      const existing = updates.find((u) => u.id === child);
      if (existing) existing.patch.sort_order = min - 1;
      else updates.push({ id: child, patch: { sort_order: min - 1 } });
    }
  }
  return { updates, deleteId: id, child, detached };
}

export type WireResult = { ok: true; update: StepUpdate } | { ok: false; error: string };

/**
 * Point a branch's yes and no sides at two steps (null = the journey stops on
 * that side). The default pointer is cleared, because the engine falls back to
 * it when a side is empty, and a hidden fallback would make "stops here" untrue.
 */
export function wireBranch(steps: FlowStep[], id: number, yesId: number | null, noId: number | null): WireResult {
  const step = steps.find((s) => s.id === id);
  if (!step) return { ok: false, error: "That step is no longer in this journey. Close the panel and try again." };
  if (!isForkStep(step.step_type)) return { ok: false, error: "Only a branch step has a yes side and a no side." };
  const ids = new Set(steps.map((s) => s.id));
  for (const [side, target] of [["yes", yesId], ["no", noId]] as const) {
    if (target == null) continue;
    if (target === id) return { ok: false, error: `The ${side} side cannot lead back to the branch itself.` };
    if (!ids.has(target)) return { ok: false, error: `The step picked for the ${side} side is no longer in this journey.` };
  }
  return {
    ok: true,
    update: { id, patch: { next_step_id_branch_yes: yesId, next_step_id_branch_no: noId, next_step_id_default: null } },
  };
}

/**
 * Saved order that matches the picture: steps numbered down the journey
 * (rank, then lane), not-connected steps last. Only the steps whose order
 * changes are returned. This is what makes the engine start at the first card.
 */
export function orderUpdates(layout: FlowLayout): StepUpdate[] {
  const placed = [...layout.nodes].sort((a, b) => (a.rank - b.rank) || (a.lane - b.lane));
  const all = [...placed, ...layout.orphans];
  const updates: StepUpdate[] = [];
  all.forEach((n, i) => {
    if (Number(n.step.sort_order ?? NaN) !== i) updates.push({ id: n.id, patch: { sort_order: i } });
  });
  return updates;
}
