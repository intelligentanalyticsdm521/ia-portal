/**
 * design/multiSelect.ts — more than one thing selected at once (parity spec
 * K6 and the multi-select ask, 1 Nov 2026): Shift-click adds or takes away,
 * a box dragged on an empty part of a canvas picks what it touches, and the
 * group moves, aligns, spreads out, deletes and duplicates together.
 *
 * Pure: frames and ids in, frames and ids out (canvas px), so the tests read
 * the same math the stage and the panel use.
 */
import type { DesignSite, Frame, StyleProps } from "./schema";
import { deleteNode, duplicateNode, findInSite, setFrame, setStyle } from "./editOps";

/** Shift-click: the selection with `id` added (at the end) or taken away. The first one stays the one the panel shows. */
export function toggleInSelection(current: string[], id: string): string[] {
  return current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
}

export interface Box { x: number; y: number; w: number; h: number }

/** The box between two pointer points, in either direction. */
export function boxFrom(x0: number, y0: number, x1: number, y1: number): Box {
  return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
}

/** A drag box picks every element it touches (hidden ones are left out), in paint order. */
export function boxHits(items: { id: string; frame: Frame }[], b: Box): string[] {
  return items.filter(({ frame: f }) => !f.hidden && f.x < b.x + b.w && f.x + f.w > b.x && f.y < b.y + b.h && f.y + f.h > b.y).map((i) => i.id);
}

/** The box around them all. */
export function boundsOf(frames: Frame[]): Box {
  if (!frames.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...frames.map((f) => f.x));
  const y = Math.min(...frames.map((f) => f.y));
  return { x, y, w: Math.max(...frames.map((f) => f.x + f.w)) - x, h: Math.max(...frames.map((f) => f.y + f.h)) - y };
}

export type GroupAlign = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** Align each frame to the selection's own box (its left edge, middle, right edge...). Locked ones stay. */
export function alignFrames(items: { id: string; frame: Frame }[], how: GroupAlign): Record<string, Partial<Frame>> {
  const b = boundsOf(items.map((i) => i.frame));
  const out: Record<string, Partial<Frame>> = {};
  for (const { id, frame: f } of items) {
    if (f.lock) continue;
    const x = how === "left" ? b.x : how === "center" ? b.x + (b.w - f.w) / 2 : how === "right" ? b.x + b.w - f.w : f.x;
    const y = how === "top" ? b.y : how === "middle" ? b.y + (b.h - f.h) / 2 : how === "bottom" ? b.y + b.h - f.h : f.y;
    if (Math.round(x) !== f.x || Math.round(y) !== f.y) out[id] = { x: Math.round(x), y: Math.round(y) };
  }
  return out;
}

/** Spread out: equal space between them, across (left to right) or down; the first and last stay. Needs three. */
export function distributeFrames(items: { id: string; frame: Frame }[], axis: "across" | "down"): Record<string, Partial<Frame>> {
  if (items.length < 3) return {};
  const k = axis === "across" ? "x" : "y";
  const size = axis === "across" ? "w" : "h";
  const sorted = [...items].sort((a, b) => a.frame[k] - b.frame[k]);
  const first = sorted[0].frame, last = sorted[sorted.length - 1].frame;
  const total = sorted.reduce((n, i) => n + i.frame[size], 0);
  const space = (last[k] + last[size] - first[k] - total) / (sorted.length - 1);
  const out: Record<string, Partial<Frame>> = {};
  let at = first[k] + first[size] + space;
  for (const i of sorted.slice(1, -1)) {
    const v = Math.round(at);
    if (!i.frame.lock && v !== i.frame[k]) out[i.id] = { [k]: v } as Partial<Frame>;
    at += i.frame[size] + space;
  }
  return out;
}

/** Move them all by the same step (a drag or the arrow keys); locked ones stay. */
export function moveFrames(items: { id: string; frame: Frame }[], dx: number, dy: number): Record<string, Partial<Frame>> {
  const out: Record<string, Partial<Frame>> = {};
  for (const { id, frame: f } of items) if (!f.lock && (dx || dy)) out[id] = { x: f.x + dx, y: f.y + dy };
  return out;
}

/* ── On the site (one undo step each) ── */

/** Write many frame changes at once. */
export function setFrames(site: DesignSite, page: number, patches: Record<string, Partial<Frame>>): DesignSite {
  let s = site;
  for (const [id, p] of Object.entries(patches)) s = setFrame(s, page, id, p);
  return s;
}

/** The same Style change on each (a page's group Align). */
export function setStyleMany(site: DesignSite, page: number, ids: string[], device: "base" | "tablet" | "phone", patch: Partial<StyleProps>): DesignSite {
  let s = site;
  for (const id of ids) if (findInSite(s, page, id)) s = setStyle(s, page, id, device, patch);
  return s;
}

/** Delete them all; says how many went. A section's last column is kept, as for one. */
export function deleteMany(site: DesignSite, page: number, ids: string[]): { site: DesignSite; count: number } {
  let s = site;
  let count = 0;
  for (const id of ids) {
    if (!findInSite(s, page, id)) continue; // inside one already deleted
    const r = deleteNode(s, page, id);
    if (r.what) { s = r.site; count++; }
  }
  return { site: s, count };
}

/** Duplicate each one (each copy lands after its original); the copies' ids, in order. */
export function duplicateMany(site: DesignSite, page: number, ids: string[]): { site: DesignSite; ids: string[] } {
  let s = site;
  const out: string[] = [];
  for (const id of ids) {
    if (!findInSite(s, page, id)) continue;
    const r = duplicateNode(s, page, id);
    if (r.site !== s) { s = r.site; out.push(r.id); }
  }
  return { site: s, ids: out };
}

/** Group: the members share a group id, so a click on one picks them all. Ungroup clears it. */
export function groupFrames(site: DesignSite, page: number, ids: string[], group: string | null): DesignSite {
  let s = site;
  for (const id of ids) s = setFrame(s, page, id, { group: group ?? undefined });
  return s;
}

/** The ids sharing `id`'s group (itself alone when it has none). */
export function groupOf(items: { id: string; frame: Frame }[], id: string): string[] {
  const g = items.find((i) => i.id === id)?.frame.group;
  return g ? items.filter((i) => i.frame.group === g).map((i) => i.id) : [id];
}
