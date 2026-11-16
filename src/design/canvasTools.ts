/**
 * design/canvasTools.ts — the canvas modes' hands (parity spec, canvas
 * basics K1-K4, K10, K24; 1 Nov 2026): resize from any of the eight handles
 * (Shift or Lock ratio keeps the shape), turn from the round handle (Shift
 * snaps to 15 degrees), snap to the page's edges and middle and to the other
 * elements with a guide line, align to the page, and arrange front to back.
 *
 * Pure numbers in, numbers out (canvas px), so the tests read the same math
 * the stage uses.
 */
import type { Frame } from "./schema";

export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const MIN = 8;

/** The frame after dragging a handle by (dx, dy). With `lock`, width and height keep their ratio. */
export function resizeFrame(f: Frame, h: Handle, dx: number, dy: number, lock = false): Frame {
  let { x, y, w, h: hh } = f;
  if (h.includes("e")) w = f.w + dx;
  if (h.includes("w")) { w = f.w - dx; x = f.x + dx; }
  if (h.includes("s")) hh = f.h + dy;
  if (h.includes("n")) { hh = f.h - dy; y = f.y + dy; }
  if (lock && f.w > 0 && f.h > 0) {
    const ratio = f.w / f.h;
    if (h === "n" || h === "s") w = hh * ratio;
    else if (h === "e" || h === "w") hh = w / ratio;
    else if (Math.abs(w / f.w) > Math.abs(hh / f.h)) hh = w / ratio; else w = hh * ratio;
    if (h.includes("w")) x = f.x + f.w - w;
    if (h.includes("n")) y = f.y + f.h - hh;
    if (h === "n" || h === "s") x = f.x + (f.w - w) / 2;
    if (h === "e" || h === "w") y = f.y + (f.h - hh) / 2;
  }
  if (w < MIN) { if (h.includes("w")) x -= MIN - w; w = MIN; }
  if (hh < MIN) { if (h.includes("n")) y -= MIN - hh; hh = MIN; }
  return { ...f, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(hh) };
}

/** The turn (degrees, clockwise, 0 = upright) for a pointer at (px, py) around the frame's middle; Shift snaps to 15. */
export function rotateTo(f: Frame, px: number, py: number, snap = false): number {
  const cx = f.x + f.w / 2;
  const cy = f.y + f.h / 2;
  let deg = (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90;
  if (snap) deg = Math.round(deg / 15) * 15;
  deg = ((Math.round(deg) % 360) + 360) % 360;
  return deg > 180 ? deg - 360 : deg;
}

export interface Guides {
  /** Vertical guide lines at these x. */
  x: number[];
  /** Horizontal guide lines at these y. */
  y: number[];
}

/**
 * Snap a frame's left, middle or right (and top, middle, bottom) to the
 * page's edges and middle and to the other elements' edges and middles, when
 * within `tol` px. Answers the snapped frame and the guide lines to draw.
 */
export function snapFrame(f: Frame, page: { width: number; height: number }, others: Frame[], tol = 6): { frame: Frame; guides: Guides } {
  const xs = [0, page.width / 2, page.width, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])];
  const ys = [0, page.height / 2, page.height, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])];
  const best = (edges: number[], targets: number[]) => {
    let d = Infinity, shift = 0, at = NaN;
    for (const e of edges) for (const t of targets) { const k = t - e; if (Math.abs(k) < Math.abs(d) && Math.abs(k) <= tol) { d = k; shift = k; at = t; } }
    return { shift, at };
  };
  const bx = best([f.x, f.x + f.w / 2, f.x + f.w], xs);
  const by = best([f.y, f.y + f.h / 2, f.y + f.h], ys);
  return {
    frame: { ...f, x: Math.round(f.x + bx.shift), y: Math.round(f.y + by.shift) },
    guides: { x: Number.isNaN(bx.at) ? [] : [Math.round(bx.at)], y: Number.isNaN(by.at) ? [] : [Math.round(by.at)] },
  };
}

export type PageAlign = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** Align to page: one edge or the middle of the page. */
export function alignToPage(f: Frame, page: { width: number; height: number }, where: PageAlign): Frame {
  const x = where === "left" ? 0 : where === "center" ? (page.width - f.w) / 2 : where === "right" ? page.width - f.w : f.x;
  const y = where === "top" ? 0 : where === "middle" ? (page.height - f.h) / 2 : where === "bottom" ? page.height - f.h : f.y;
  return { ...f, x: Math.round(x), y: Math.round(y) };
}

export type Arrange = "front" | "forward" | "backward" | "back";

/** The new paint order (later = on top) after an arrange, by id. */
export function arrangeOrder(ids: string[], id: string, how: Arrange): string[] {
  const i = ids.indexOf(id);
  if (i < 0) return ids;
  const rest = ids.filter((x) => x !== id);
  const to = how === "front" ? rest.length : how === "back" ? 0 : how === "forward" ? Math.min(rest.length, i + 1) : Math.max(0, i - 1);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}

/** How far each new item steps down and to the right of the one before it: 3% of the page's short side. */
export function cascadeStep(page: { width: number; height: number }): number {
  return Math.max(10, Math.round(Math.min(page.width, page.height) * 0.03));
}

/**
 * A new item's place on a canvas (DEFECT 11 Nov 2026: every new item landed on
 * the same middle spot, exactly on the one before). Sized for its kind; the
 * first sits in the middle of the page, as it always did. When an item already
 * sits on that spot (its middle on the spot's middle), the new one steps down
 * and to the right of it, the way design editors cascade new elements; when a
 * step would leave the page, it wraps back to the page's left or top edge.
 * Always inside the page.
 */
export function newCanvasFrame(page: { width: number; height: number }, type: string, taken: Frame[] = []): { x: number; y: number; w: number; h: number } {
  const square = type === "qr-code" || type === "icon" || type === "graphic";
  // A line is long and low; a table and a text combination need room (Canvas parity 16 Nov 2026).
  if (type === "review-card" || type === "product-card" || type === "countdown" || type === "mockup") {
    const w = Math.round(Math.min(page.width, page.height) * (type === "countdown" ? 0.6 : 0.45));
    const h = Math.round(type === "countdown" ? w * 0.3 : type === "product-card" ? w * 1.3 : type === "mockup" ? w * 0.7 : w * 0.7);
    return cascade(page, w, Math.min(h, page.height), taken);
  }
  if (type === "drawing") return cascade(page, Math.round(page.width * 0.6), Math.round(page.height * 0.4), taken);
  // A Template or Your designs box covers most of the page until something is picked.
  if (type === "template" || type === "your-designs") return { x: Math.round(page.width * 0.05), y: Math.round(page.height * 0.05), w: Math.round(page.width * 0.9), h: Math.round(page.height * 0.9) };
  if (type === "line" || type === "table" || type === "text-combo") {
    const w = Math.round(page.width * (type === "line" ? 0.4 : 0.6));
    const h = type === "line" ? Math.max(24, Math.round(page.height * 0.06)) : Math.round(Math.min(page.height * 0.3, w * (type === "table" ? 0.45 : 0.5)));
    return cascade(page, w, h, taken);
  }
  // A Frame is a square photo; a Grid and a Chart need room for their pictures and bars (11 Nov 2026 port).
  const roomy = type === "frame" || type === "photo-grid" || type === "chart";
  const w = Math.round(Math.min(page.width, roomy ? page.height : page.width) * (square ? 0.25 : roomy ? 0.5 : 0.6));
  const h = square || type === "frame" || type === "photo-grid" ? w : type === "chart" ? Math.round(w * 0.6) : Math.round(page.height * (type === "text" ? 0.15 : type === "shape" ? 0.2 : 0.12));
  return cascade(page, w, h, taken);
}

/** The first free spot for a `w` x `h` item: the middle, else stepped down and to the right (wrapping inside the page). */
function cascade(page: { width: number; height: number }, w: number, h: number, taken: Frame[]): { x: number; y: number; w: number; h: number } {
  const x0 = Math.round((page.width - w) / 2);
  const y0 = Math.round((page.height - h) / 2);
  const step = cascadeStep(page);
  const roomX = Math.max(1, page.width - w + 1);
  const roomY = Math.max(1, page.height - h + 1);
  const busy = (x: number, y: number) => {
    const cx = x + w / 2, cy = y + h / 2;
    return taken.some((t) => Math.abs(t.x + t.w / 2 - cx) < step / 2 && Math.abs(t.y + t.h / 2 - cy) < step / 2);
  };
  for (let i = 0; i < 500; i++) {
    const x = (x0 + i * step) % roomX;
    const y = (y0 + i * step) % roomY;
    if (!busy(x, y)) return { x, y, w, h };
  }
  return { x: x0, y: y0, w, h };
}
