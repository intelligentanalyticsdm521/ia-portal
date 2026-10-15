// layout - where each step of a flow sits on the builder's canvas. PURE: no
// React, no DOM.
//
// Brandon (2026-10-13): "research what's easier ... or let them choose
// top>down or left>right". Decided: positions come from this one function,
// top to bottom by default, and a per-user toggle swaps the axes.
//
// The grid:
//   rank  = how far down the flow a step is. A step two paths meet at (a
//           merge) takes the GREATEST rank of its parents plus one, so it
//           always sits below both.
//   lane  = which column (or row, left to right). A plain step keeps its
//           parent's lane; a split's first outcome keeps the lane and every
//           other outcome gets the next free lane to the right.
//
// Cycles are allowed by the data (a step may point back up the flow). The
// edge that closes a cycle is flagged `back`, drawn dashed, and never walked
// twice: every pass below is iterative with a visited set, so a cycle cannot
// recurse forever.
//
// Steps nothing reaches from the entry are returned in `orphans`, laid out in
// a strip of their own after the flow, so they can still be clicked.
//
// Process-flow phase 3 (2026-10-15): moved here from
// components/spark/journeyFlow/layout.ts when the legacy journey editor
// (journeyFlow/*, lumen.automation journeys) was deleted. Only the generic
// graph layout stayed; the legacy yes/no journey adapter (layoutJourney,
// rawTarget, outgoing, findEntryId) went with the editor.

export type FlowDirection = "TB" | "LR";

/** Card size and the gaps between cards. The renderer draws with these. */
export const NODE_W = 232;
export const NODE_H = 72;
/** Gap between ranks (down the flow). Room for an edge label and a "+". */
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
 * One node of any flow graph, for layoutGraph: its id and where it goes next,
 * in drawing order. `slot` is the edge's place in the node's declared outcome
 * order; slot 0 keeps the parent's lane, every other slot opens the next free
 * lane to the right (a split with named outcomes, e.g. opened / clicked / not
 * opened: one lane each, in that order).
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
 * Lay any flow graph out on the grid (the one algorithm the builder uses).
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

