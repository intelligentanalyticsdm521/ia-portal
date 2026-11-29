// placeTooltip.ts — pick a spot for a coach-mark card that does NOT cover the
// thing it points at.
//
// WHY THIS IS SHARED
// ------------------
// GuidedTour and InteractiveWalkthroughRunner each had their own copy of this
// maths, and each hardcoded an assumed card height (200px and "180; // approx").
// Real cards run taller — two to four sentences of teaching copy, sometimes a
// warning note — so with placement:"top" the card's top was set an assumed
// height above the target and the extra real height hung down OVER it.
//
// In the interactive runner that made the step impossible to complete: the card
// has pointer-events:auto, so it swallowed the click the step was waiting for
// (measured on the contact delete step — the button hit-tested to the card).
// In the tour it silently hides the control being explained, which is the whole
// point of the step.
//
// Fix: callers measure the rendered card and pass its real height, and we treat
// a step's `placement` as a PREFERENCE — trying the other sides when the
// preferred one would go off-screen or cover the target.
//
// 28 Nov 2026 (Help engine rules, PBP-15 and PBP-32): "a Self Guided box sits beside what it points
// at, never over it; one rule in the engine". Three things changed:
//   1. A side is tried at three places along the target's edge (its start, its middle, its end),
//      not one, so a wide or tall target still has a clean spot beside it.
//   2. `avoid`: other boxes the card must keep clear of, named by the step (`keepClear`): the list a
//      search box opens under itself, the button the step's words name, the window's X.
//   3. When no spot is clean (the target fills the screen), the spot that covers the LEAST of the
//      target is used, not the first one that fits on screen.
export type Placement = "top" | "bottom" | "left" | "right" | "auto" | "center";

export interface PlacedTooltip {
  top: number;
  left: number;
  width: number;
}

/** A box on screen (a DOMRect fits). */
export interface Box { top: number; left: number; right: number; bottom: number }

export interface PlaceOptions {
  /** The element being pointed at. Null → caller should centre the card. */
  targetRect: Box | null;
  /** Card width (fixed by design). */
  width: number;
  /** MEASURED card height. Pass a fallback only until the first measurement. */
  height: number;
  /** The step author's preference. */
  placement?: Placement;
  /** Gap between card and target. */
  pad?: number;
  /** Other boxes the card keeps clear of when it can (the step's `keepClear`). */
  avoid?: Box[];
  viewportWidth?: number;
  viewportHeight?: number;
}

type Side = "top" | "bottom" | "left" | "right";

/** How much of `b` a card at (left, top) of the given size covers, in square pixels. */
export function overlapArea(c: { top: number; left: number }, width: number, height: number, b: Box): number {
  const w = Math.min(c.left + width, b.right) - Math.max(c.left, b.left);
  const h = Math.min(c.top + height, b.bottom) - Math.max(c.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Returns the card's position: beside the target, on screen, clear of the target and of `avoid`.
 * The step's `placement` is a preference, tried first. When nothing is fully clear, the spot that
 * covers the least of the target wins, then the least of `avoid`; a visible card the person can
 * dismiss beats one positioned off-screen.
 */
export function placeTooltip(opts: PlaceOptions): PlacedTooltip | null {
  const {
    targetRect, width, height, placement, pad = 12, avoid = [],
    viewportWidth = window.innerWidth,
    viewportHeight = window.innerHeight,
  } = opts;

  if (!targetRect || placement === "center") return null; // caller centres it

  const t = targetRect;
  const clampL = (l: number) => Math.max(8, Math.min(l, viewportWidth - width - 8));
  const clampT = (y: number) => Math.max(8, Math.min(y, viewportHeight - height - 8));

  // Along the target's edge: its start, its middle, its end.
  const alongX = [t.left, (t.left + t.right) / 2 - width / 2, t.right - width].map(clampL);
  const alongY = [t.top, (t.top + t.bottom) / 2 - height / 2, t.bottom - height].map(clampT);
  const spots: Record<Side, Array<{ top: number; left: number }>> = {
    bottom: alongX.map((left) => ({ top: t.bottom + pad, left })),
    top: alongX.map((left) => ({ top: t.top - height - pad, left })),
    right: alongY.map((top) => ({ top, left: t.right + pad })),
    left: alongY.map((top) => ({ top, left: t.left - width - pad })),
  };

  const preferred: Side = placement && placement !== "auto"
    ? placement
    : t.top > viewportHeight / 2 ? "top" : "bottom";
  const order = ([preferred, "bottom", "top", "right", "left"] as Side[])
    .filter((p, i, a) => a.indexOf(p) === i);

  const onScreen = (c: { top: number; left: number }) =>
    c.top >= 8 && c.left >= 8
    && c.top + height <= viewportHeight - 8
    && c.left + width <= viewportWidth - 8;

  // In preference order; the corners of the screen come last (only a target that fills the screen needs them).
  const candidates: Array<{ top: number; left: number }> = [];
  for (const side of order) for (const c of spots[side]) if (onScreen(c)) candidates.push(c);
  const far = { x: viewportWidth - width - 8, y: viewportHeight - height - 8 };
  for (const c of [{ top: far.y, left: far.x }, { top: far.y, left: 8 }, { top: 8, left: far.x }, { top: 8, left: 8 }]) {
    if (onScreen(c)) candidates.push(c);
  }

  let best: { top: number; left: number } | null = null;
  let bestOnTarget = Infinity;
  let bestOnAvoid = Infinity;
  for (const c of candidates) {
    const onTarget = overlapArea(c, width, height, t);
    const onAvoid = avoid.reduce((n, b) => n + overlapArea(c, width, height, b), 0);
    if (onTarget < bestOnTarget || (onTarget === bestOnTarget && onAvoid < bestOnAvoid)) {
      best = c; bestOnTarget = onTarget; bestOnAvoid = onAvoid;
    }
    if (onTarget === 0 && onAvoid === 0) break; // the first fully clear spot, in preference order
  }
  if (best) return { ...best, width };

  // A screen smaller than the card: keep it reachable.
  const f = spots[preferred][0];
  return { top: clampT(f.top), left: clampL(f.left), width };
}

/**
 * The boxes of what a step's `keepClear` names (a CSS selector list), for placeTooltip's `avoid`.
 * Only what is drawn counts: a list that has not opened yet has no box.
 */
export function keepClearBoxes(selector: string | undefined, root: ParentNode = document): Box[] {
  if (!selector) return [];
  let found: Element[] = [];
  try { found = Array.from(root.querySelectorAll(selector)); } catch { return []; }
  const out: Box[] = [];
  for (const el of found) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) out.push({ top: r.top, left: r.left, right: r.right, bottom: r.bottom });
  }
  return out;
}

/** Have the boxes moved (by more than a pixel) or changed in number? Keeps a tick from redrawing for nothing. */
export function boxesChanged(a: Box[], b: Box[]): boolean {
  if (a.length !== b.length) return true;
  return a.some((x, i) => Math.abs(x.top - b[i].top) > 1 || Math.abs(x.left - b[i].left) > 1
    || Math.abs(x.right - b[i].right) > 1 || Math.abs(x.bottom - b[i].bottom) > 1);
}
