// layout — where each journey step sits on the canvas. PURE: no React, no DOM.
//
// Brandon (2026-10-13): "research what's easier ... or let them choose
// top>down or left>right". Decided: positions come from this one function,
// top to bottom by default, and a per-user toggle swaps the axes.
//
// The grid:
//   rank  = how far down the journey a step is. Breadth-first from the entry;
//           a step two paths meet at (a merge) takes the GREATEST rank of its
//           parents plus one, so it always sits below both.
//   lane  = which column (or row, left to right). A plain step keeps its
//           parent's lane; a branch's yes side keeps the lane and its no side
//           gets the next free lane to the right.
//
// Cycles are allowed by the data (a step may point back up the journey). The
// edge that closes a cycle is flagged `back`, drawn dashed, and never walked
// twice: every pass below is iterative with a visited set, so a cycle cannot
// recurse forever.
//
// Steps nothing reaches from the entry are returned in `orphans`, laid out in
// a strip of their own after the journey, so they can still be clicked.
import { isForkStep } from "./stepCatalog";

export type FlowDirection = "TB" | "LR";
export type EdgeLabel = "next" | "yes" | "no";

export interface FlowStep {
  id: number;
  step_type: string;
  config?: unknown;
  sort_order?: number | null;
  next_step_id_default?: number | null;
  next_step_id_branch_yes?: number | null;
  next_step_id_branch_no?: number | null;
}

export interface FlowEdge {
  from: number;
  to: number;
  label: EdgeLabel;
  /** True when this edge points back up the journey (closes a cycle). */
  back: boolean;
}

export interface FlowNode {
  id: number;
  step: FlowStep;
  rank: number;
  lane: number;
  /** Top-left corner on the canvas, in px. */
  x: number;
  y: number;
}

export interface FlowLayout {
  direction: FlowDirection;
  entryId: number | null;
  nodes: FlowNode[];
  edges: FlowEdge[];
  orphans: FlowNode[];
  /** Canvas size in px, including the slots reserved before rank 0. */
  width: number;
  height: number;
}

/** Card size and the gaps between cards. The renderer draws with these. */
export const NODE_W = 232;
export const NODE_H = 72;
/** Gap between ranks (down the journey). Room for an edge label and a "+". */
export const RANK_GAP = 64;
/** Gap between lanes (side by side). */
export const LANE_GAP = 40;

/** Top-left of a grid slot. `rank` runs down (TB) or across (LR). */
export function slotPosition(rank: number, lane: number, direction: FlowDirection): { x: number; y: number } {
  if (direction === "LR") {
    return { x: rank * (NODE_W + RANK_GAP), y: lane * (NODE_H + LANE_GAP) };
  }
  return { x: lane * (NODE_W + LANE_GAP), y: rank * (NODE_H + RANK_GAP) };
}

/**
 * The step id the engine goes to from this side of a step, whether or not
 * that step still exists (null = the side is empty).
 *
 * Mirrors the engine (automationRuntime.js lines 798-800): a branch follows
 * branch_yes (or branch_no) and falls back to the default next ONLY when that
 * side is empty (`side || default`); any other step follows only
 * next_step_id_default. A side that is set to a deleted step does NOT fall
 * back: the engine follows the dangling id and the enrollment completes.
 */
export function rawTarget(step: FlowStep, side: EdgeLabel): number | null {
  const set = (v: number | null | undefined): v is number => v != null && Number(v) !== 0;
  if (isForkStep(step.step_type)) {
    if (side === "next") return null;
    const own = side === "yes" ? step.next_step_id_branch_yes : step.next_step_id_branch_no;
    if (set(own)) return Number(own);
    return set(step.next_step_id_default) ? Number(step.next_step_id_default) : null;
  }
  return side === "next" && set(step.next_step_id_default) ? Number(step.next_step_id_default) : null;
}

/**
 * Where each step goes next, in drawing order: a branch's yes side first,
 * then its no side; anything else, its one next step. A side whose pointer
 * names a step that does not exist is left out, so the canvas shows the
 * journey stopping there, which is what the engine does.
 */
export function outgoing(step: FlowStep, ids: Set<number>): Array<{ to: number; label: EdgeLabel }> {
  const labels: EdgeLabel[] = isForkStep(step.step_type) ? ["yes", "no"] : ["next"];
  const out: Array<{ to: number; label: EdgeLabel }> = [];
  for (const label of labels) {
    const to = rawTarget(step, label);
    if (to != null && ids.has(to)) out.push({ to, label });
  }
  return out;
}

function byOrder(a: FlowStep, b: FlowStep): number {
  const sa = Number(a.sort_order ?? 0), sb = Number(b.sort_order ?? 0);
  return sa !== sb ? sa - sb : a.id - b.id;
}

/**
 * The step a journey starts at: the one no other step points to. When several
 * qualify, the first by saved order then the lowest id, which is the same tie
 * the engine breaks when it picks a first step (automationRuntime.js line 753,
 * ORDER BY sort_order ASC, id ASC). When every step is pointed to (the whole
 * journey is a loop), the first by that same order.
 */
export function findEntryId(steps: FlowStep[]): number | null {
  if (!steps.length) return null;
  const ids = new Set(steps.map((s) => s.id));
  const pointed = new Set<number>();
  for (const s of steps) for (const e of outgoing(s, ids)) if (e.to !== s.id) pointed.add(e.to);
  const free = steps.filter((s) => !pointed.has(s.id)).sort(byOrder);
  if (free.length) return free[0].id;
  return [...steps].sort(byOrder)[0].id;
}

/**
 * One node of any flow graph, for layoutGraph: its id and where it goes next,
 * in drawing order. `slot` is the edge's place in the node's declared outcome
 * order; slot 0 keeps the parent's lane, every other slot opens the next free
 * lane to the right. (A yes/no branch: yes is slot 0, no is slot 1. A split
 * with named outcomes, e.g. opened / clicked / not opened: one lane each, in
 * that order.)
 */
export interface GraphNode<Id extends string | number = string | number, T = unknown> {
  id: Id;
  data: T;
  edges: Array<{ to: Id; label: string; slot: number }>;
}

export interface GraphEdge<Id extends string | number = string | number> {
  from: Id;
  to: Id;
  label: string;
  slot: number;
  /** True when this edge points back up the flow (closes a cycle). */
  back: boolean;
}

export interface GraphPlaced<Id extends string | number = string | number, T = unknown> {
  id: Id;
  data: T;
  rank: number;
  lane: number;
  x: number;
  y: number;
}

export interface GraphLayout<Id extends string | number = string | number, T = unknown> {
  direction: FlowDirection;
  entryId: Id | null;
  nodes: GraphPlaced<Id, T>[];
  edges: GraphEdge<Id>[];
  orphans: GraphPlaced<Id, T>[];
  width: number;
  height: number;
}

/**
 * Lay any flow graph out on the grid (the one algorithm both builders use).
 * Edges to ids that are not in `graph` are ignored. Orphans keep the order
 * they have in `graph`.
 */
export function layoutGraph<Id extends string | number, T>(
  graph: GraphNode<Id, T>[],
  direction: FlowDirection = "TB",
  options: { entryId?: Id | null; rankOffset?: number } = {},
): GraphLayout<Id, T> {
  const rankOffset = options.rankOffset ?? 0;
  const byId = new Map<Id, GraphNode<Id, T>>(graph.map((g) => [g.id, g]));
  const entryId = options.entryId != null && byId.has(options.entryId) ? options.entryId : null;
  const out = new Map<Id, Array<{ to: Id; label: string; slot: number }>>();
  for (const g of graph) out.set(g.id, g.edges.filter((e) => byId.has(e.to)));
  const ek = (from: Id, to: Id, label: string) => `${from}>${to}>${label}`;

  // 1. Depth-first from the entry (iterative): the reachable set, the order
  //    nodes are first met in, and which edges point back to a node still on
  //    the current path (those close a cycle).
  const reach: Id[] = [];
  const state = new Map<Id, 1 | 2>(); // 1 = on the path, 2 = finished
  const backKeys = new Set<string>();
  if (entryId != null) {
    const stack: Array<{ id: Id; i: number }> = [{ id: entryId, i: 0 }];
    state.set(entryId, 1);
    reach.push(entryId);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const kids = out.get(top.id) || [];
      if (top.i >= kids.length) { state.set(top.id, 2); stack.pop(); continue; }
      const e = kids[top.i++];
      const st = state.get(e.to);
      if (st === 1) { backKeys.add(ek(top.id, e.to, e.label)); continue; }
      if (st === 2) continue;
      state.set(e.to, 1);
      reach.push(e.to);
      stack.push({ id: e.to, i: 0 });
    }
  }
  const reachable = new Set(reach);
  const edges: GraphEdge<Id>[] = [];
  for (const id of reach) {
    for (const e of out.get(id) || []) {
      edges.push({ from: id, to: e.to, label: e.label, slot: e.slot, back: backKeys.has(ek(id, e.to, e.label)) });
    }
  }
  const forward = edges.filter((e) => !e.back);

  // 2. Ranks: longest path from the entry over the forward edges (Kahn's
  //    order), so a merge sits below every parent.
  const rank = new Map<Id, number>();
  const indeg = new Map<Id, number>();
  for (const id of reach) indeg.set(id, 0);
  for (const e of forward) indeg.set(e.to, (indeg.get(e.to) || 0) + 1);
  const queue = reach.filter((id) => (indeg.get(id) || 0) === 0);
  for (const id of queue) rank.set(id, 0);
  for (let qi = 0; qi < queue.length; qi++) {
    const u = queue[qi];
    for (const e of forward) {
      if (e.from !== u) continue;
      rank.set(e.to, Math.max(rank.get(e.to) ?? 0, (rank.get(u) ?? 0) + 1));
      indeg.set(e.to, (indeg.get(e.to) || 0) - 1);
      if (indeg.get(e.to) === 0) queue.push(e.to);
    }
  }

  // 3. Lanes, in first-met order: slot 0 keeps the parent's lane, every other
  //    slot opens the next free lane to the right.
  const lane = new Map<Id, number>();
  let nextLane = 1;
  if (entryId != null) {
    const stack: Array<{ id: Id; lane: number | null }> = [{ id: entryId, lane: 0 }];
    while (stack.length) {
      const cur = stack.pop()!;
      if (lane.has(cur.id)) continue;
      lane.set(cur.id, cur.lane ?? nextLane++);
      const kids = (out.get(cur.id) || []).filter((e) => !backKeys.has(ek(cur.id, e.to, e.label)));
      for (let i = kids.length - 1; i >= 0; i--) {
        const k = kids[i];
        if (!lane.has(k.to)) stack.push({ id: k.to, lane: k.slot > 0 ? null : lane.get(cur.id)! });
      }
    }
  }
  // Two nodes in one slot (possible when a merge inherits a lane another node
  // already holds at that rank): the later one moves to a fresh lane.
  const taken = new Set<string>();
  const order = [...reach].sort((a, b) => (rank.get(a)! - rank.get(b)!) || reach.indexOf(a) - reach.indexOf(b));
  for (const id of order) {
    let key = `${rank.get(id)}:${lane.get(id)}`;
    if (taken.has(key)) { lane.set(id, nextLane++); key = `${rank.get(id)}:${lane.get(id)}`; }
    taken.add(key);
  }

  const place = (g: GraphNode<Id, T>, r: number, l: number): GraphPlaced<Id, T> => {
    const p = slotPosition(r + rankOffset, l, direction);
    return { id: g.id, data: g.data, rank: r, lane: l, x: p.x, y: p.y };
  };
  const nodes = reach.map((id) => place(byId.get(id)!, rank.get(id) ?? 0, lane.get(id) ?? 0));

  // 4. Orphans: a strip of their own, one rank past the flow's last.
  const maxRank = nodes.reduce((m, n) => Math.max(m, n.rank), -1);
  const orphans = graph.filter((g) => !reachable.has(g.id)).map((g, i) => place(g, maxRank + 2, i));

  let width = 0, height = 0;
  for (const n of [...nodes, ...orphans]) {
    width = Math.max(width, n.x + NODE_W);
    height = Math.max(height, n.y + NODE_H);
  }
  // The reserved slots before rank 0 (the entry card) count too.
  if (rankOffset > 0) {
    const p = slotPosition(rankOffset - 1, 0, direction);
    width = Math.max(width, p.x + NODE_W);
    height = Math.max(height, p.y + NODE_H);
  }
  return { direction, entryId, nodes, edges, orphans, width, height };
}

/**
 * Lay a journey out on the grid.
 *
 * `rankOffset` reserves that many ranks before the first step (the renderer
 * puts the "How people enter" card in rank 0).
 */
export function layoutJourney(
  steps: FlowStep[],
  direction: FlowDirection = "TB",
  options: { entryId?: number | null; rankOffset?: number } = {},
): FlowLayout {
  const ids = new Set(steps.map((s) => s.id));
  const entryId = options.entryId != null && ids.has(options.entryId) ? options.entryId : findEntryId(steps);
  // Orphans are listed in saved order, so the graph is handed over in that order.
  const graph: GraphNode<number, FlowStep>[] = [...steps].sort(byOrder).map((s) => ({
    id: s.id,
    data: s,
    edges: outgoing(s, ids).map((e) => ({ to: e.to, label: e.label, slot: e.label === "no" ? 1 : 0 })),
  }));
  const g = layoutGraph(graph, direction, { entryId, rankOffset: options.rankOffset ?? 0 });
  const toNode = (n: GraphPlaced<number, FlowStep>): FlowNode => ({ id: n.id, step: n.data, rank: n.rank, lane: n.lane, x: n.x, y: n.y });
  return {
    direction,
    entryId: g.entryId,
    nodes: g.nodes.map(toNode),
    edges: g.edges.map((e) => ({ from: e.from, to: e.to, label: e.label as EdgeLabel, back: e.back })),
    orphans: g.orphans.map(toNode),
    width: g.width,
    height: g.height,
  };
}
