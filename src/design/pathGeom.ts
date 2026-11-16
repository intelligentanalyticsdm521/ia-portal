/**
 * design/pathGeom.ts — our own geometry for the logo tools (Media Studio
 * parity build, approved mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, 16 Nov
 * 2026): read an SVG path, flatten it to polygons, paint polygons into a
 * mask, and the four ways two masks combine. Combine shapes and Outline to
 * shape paint into a mask here and trace the mask back to one clean path
 * (design/trace.ts), so the answer is always ONE shape a sign shop can cut.
 *
 * Our code only, no model and no outside service
 * (memory feedback_ai_writes_content_code_converts). Pure: no DOM.
 */

export type Pt = [number, number];
/** Closed outlines, each a list of points. */
export type Polys = Pt[][];

/* ── Read a path ─────────────────────────────────────────────────────────── */

const CMD = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;

function tokens(d: string): (string | number)[] {
  const out: (string | number)[] = [];
  for (const m of String(d || "").matchAll(CMD)) out.push(m[1] ? m[1] : Number(m[2]));
  return out;
}

/** An arc as cubic-free points (SVG arc parameterization, F.6.5). */
function arcPoints(x1: number, y1: number, rx: number, ry: number, phi: number, large: boolean, sweep: boolean, x2: number, y2: number, tol: number): Pt[] {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const s = Math.sin((phi * Math.PI) / 180), c = Math.cos((phi * Math.PI) / 180);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = c * dx + s * dy, y1p = -s * dx + c * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / (den || 1)));
  const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
  const cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(4, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / Math.max(0.05, tol * 4)));
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    out.push([c * rx * Math.cos(t) - s * ry * Math.sin(t) + cx, s * rx * Math.cos(t) + c * ry * Math.sin(t) + cy]);
  }
  return out;
}

function cubicPoints(p0: Pt, p1: Pt, p2: Pt, p3: Pt, tol: number): Pt[] {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
  const n = Math.max(2, Math.min(200, Math.ceil(len / Math.max(0.05, tol * 3))));
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}

function quadPoints(p0: Pt, p1: Pt, p2: Pt, tol: number): Pt[] {
  return cubicPoints(p0, [p0[0] + (2 / 3) * (p1[0] - p0[0]), p0[1] + (2 / 3) * (p1[1] - p0[1])], [p2[0] + (2 / 3) * (p1[0] - p2[0]), p2[1] + (2 / 3) * (p1[1] - p2[1])], p2, tol);
}

/**
 * An SVG path's outlines as polygons (every curve and arc flattened to within
 * `tol` units). Each subpath is one polygon; an open one is closed (a fill
 * closes it too).
 */
export function flattenPath(d: string, tol = 0.25): Polys {
  const t = tokens(d);
  const polys: Polys = [];
  let cur: Pt[] = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  let lastC: Pt | null = null, lastQ: Pt | null = null;
  let cmd = "";
  let i = 0;
  const num = () => { const v = t[i++]; return typeof v === "number" ? v : NaN; };
  const flush = () => { if (cur.length > 2) polys.push(cur); cur = []; };
  while (i < t.length) {
    if (typeof t[i] === "string") cmd = t[i++] as string;
    else if (!cmd) { i++; continue; }
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    if (C === "Z") { flush(); x = sx; y = sy; lastC = lastQ = null; cmd = ""; continue; }
    if (C === "M") {
      flush();
      const nx = num(), ny = num(); if (!Number.isFinite(nx) || !Number.isFinite(ny)) break;
      x = rel ? x + nx : nx; y = rel ? y + ny : ny; sx = x; sy = y; cur = [[x, y]];
      cmd = rel ? "l" : "L"; lastC = lastQ = null; continue;
    }
    if (C === "L") { const nx = num(), ny = num(); if (!Number.isFinite(ny)) break; x = rel ? x + nx : nx; y = rel ? y + ny : ny; cur.push([x, y]); lastC = lastQ = null; continue; }
    if (C === "H") { const nx = num(); if (!Number.isFinite(nx)) break; x = rel ? x + nx : nx; cur.push([x, y]); lastC = lastQ = null; continue; }
    if (C === "V") { const ny = num(); if (!Number.isFinite(ny)) break; y = rel ? y + ny : ny; cur.push([x, y]); lastC = lastQ = null; continue; }
    if (C === "C" || C === "S") {
      let p1: Pt;
      if (C === "C") { const a = num(), b = num(); p1 = rel ? [x + a, y + b] : [a, b]; }
      else p1 = lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
      const c1 = num(), c2 = num(), e1 = num(), e2 = num();
      if (!Number.isFinite(e2)) break;
      const p2: Pt = rel ? [x + c1, y + c2] : [c1, c2];
      const p3: Pt = rel ? [x + e1, y + e2] : [e1, e2];
      cur.push(...cubicPoints([x, y], p1, p2, p3, tol));
      lastC = p2; lastQ = null; x = p3[0]; y = p3[1]; continue;
    }
    if (C === "Q" || C === "T") {
      let p1: Pt;
      if (C === "Q") { const a = num(), b = num(); p1 = rel ? [x + a, y + b] : [a, b]; }
      else p1 = lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y];
      const e1 = num(), e2 = num();
      if (!Number.isFinite(e2)) break;
      const p2: Pt = rel ? [x + e1, y + e2] : [e1, e2];
      cur.push(...quadPoints([x, y], p1, p2, tol));
      lastQ = p1; lastC = null; x = p2[0]; y = p2[1]; continue;
    }
    if (C === "A") {
      const rx = num(), ry = num(), phi = num(), large = num(), sweep = num(), e1 = num(), e2 = num();
      if (!Number.isFinite(e2)) break;
      const nx = rel ? x + e1 : e1, ny = rel ? y + e2 : e2;
      cur.push(...arcPoints(x, y, rx, ry, phi, !!large, !!sweep, nx, ny, tol));
      x = nx; y = ny; lastC = lastQ = null; continue;
    }
    i++;
  }
  flush();
  return polys;
}

/** Apply a 2D matrix [a b c d e f] (as SVG's matrix()) to every point. */
export function transformPolys(polys: Polys, m: [number, number, number, number, number, number]): Polys {
  const [a, b, c, d, e, f] = m;
  return polys.map((p) => p.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f] as Pt));
}

/** A frame's matrix: a 100 x 100 drawing stretched into the frame, turned about its middle. */
export function frameMatrix(f: { x: number; y: number; w: number; h: number; rotate?: number }, unit = 100): [number, number, number, number, number, number] {
  const sx = f.w / unit, sy = f.h / unit;
  const r = ((f.rotate ?? 0) * Math.PI) / 180;
  const cos = Math.cos(r), sin = Math.sin(r);
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  // translate(cx,cy) rotate(r) translate(-w/2,-h/2) scale(sx,sy)
  const a = cos * sx, b = sin * sx, c = -sin * sy, d = cos * sy;
  const e = cx + cos * (-f.w / 2) - sin * (-f.h / 2);
  const ff = cy + sin * (-f.w / 2) + cos * (-f.h / 2);
  return [a, b, c, d, e, ff];
}

export function boundsOfPolys(polys: Polys): { x: number; y: number; w: number; h: number } | null {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { if (x < x1) x1 = x; if (y < y1) y1 = y; if (x > x2) x2 = x; if (y > y2) y2 = y; }
  return Number.isFinite(x1) ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : null;
}

/* ── Paint into a mask ───────────────────────────────────────────────────── */

export interface Mask {
  w: number;
  h: number;
  /** 1 = inside. Row by row. */
  px: Uint8Array;
}

export function emptyMask(w: number, h: number): Mask {
  return { w, h, px: new Uint8Array(w * h) };
}

/**
 * Fill polygons into a w x h mask (each pixel's center tested), with the
 * nonzero rule (an SVG path's default) or evenodd. Coordinates in pixels.
 */
export function fillMask(polys: Polys, w: number, h: number, rule: "nonzero" | "evenodd" = "nonzero"): Mask {
  const m = emptyMask(w, h);
  const edges: { x1: number; y1: number; x2: number; y2: number; dir: number }[] = [];
  for (const p of polys) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if (a[1] === b[1]) continue;
    edges.push(a[1] < b[1] ? { x1: a[0], y1: a[1], x2: b[0], y2: b[1], dir: 1 } : { x1: b[0], y1: b[1], x2: a[0], y2: a[1], dir: -1 });
  }
  for (let row = 0; row < h; row++) {
    const yc = row + 0.5;
    const xs: { x: number; dir: number }[] = [];
    for (const e of edges) if (yc >= e.y1 && yc < e.y2) xs.push({ x: e.x1 + ((yc - e.y1) * (e.x2 - e.x1)) / (e.y2 - e.y1), dir: e.dir });
    if (!xs.length) continue;
    xs.sort((a, b) => a.x - b.x);
    let wind = 0;
    for (let k = 0; k < xs.length - 1; k++) {
      wind = rule === "evenodd" ? wind ^ 1 : wind + xs[k].dir;
      if (wind === 0) continue;
      const from = Math.max(0, Math.ceil(xs[k].x - 0.5)), to = Math.min(w - 1, Math.floor(xs[k + 1].x - 0.5));
      for (let col = from; col <= to; col++) m.px[row * w + col] = 1;
    }
  }
  return m;
}

/** Every pixel within `half` of an outline's edge: the outline's own band (Outline to shape). */
export function strokeMask(polys: Polys, w: number, h: number, half: number): Mask {
  const m = emptyMask(w, h);
  const r = Math.max(0.5, half);
  for (const p of polys) for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r));
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      const qx = ax + t * dx - px, qy = ay + t * dy - py;
      if (qx * qx + qy * qy <= r * r) m.px[y * w + x] = 1;
    }
  }
  return m;
}

export type CombineOp = "join" | "cut" | "overlap" | "knock";

/** On screen, in the order the right panel shows them (approved mockup: Combine shapes). */
export const COMBINE_CHOICES: { value: CombineOp; label: string }[] = [
  { value: "join", label: "Join" },
  { value: "cut", label: "Cut out" },
  { value: "overlap", label: "Keep overlap" },
  { value: "knock", label: "Knock out" },
];

/**
 * Two or more masks, bottom first, combined: Join keeps every inside; Cut out
 * takes every shape above out of the bottom one; Keep overlap keeps where they
 * all are; Knock out keeps where an odd number are (the overlaps become holes).
 */
export function combineMasks(masks: Mask[], op: CombineOp): Mask {
  const { w, h } = masks[0];
  const out = emptyMask(w, h);
  for (let i = 0; i < w * h; i++) {
    let v: number;
    if (op === "join") v = masks.some((m) => m.px[i]) ? 1 : 0;
    else if (op === "overlap") v = masks.every((m) => m.px[i]) ? 1 : 0;
    else if (op === "cut") v = masks[0].px[i] && !masks.slice(1).some((m) => m.px[i]) ? 1 : 0;
    else v = masks.reduce((n, m) => n + m.px[i], 0) % 2;
    out.px[i] = v;
  }
  return out;
}

export function maskArea(m: Mask): number {
  let n = 0;
  for (let i = 0; i < m.px.length; i++) n += m.px[i];
  return n;
}

/** Polygons as one path, every outline closed (fill-rule evenodd keeps the holes). */
export function pathOfPolys(polys: Polys, digits = 2): string {
  const k = 10 ** digits;
  const r = (n: number) => String(Math.round(n * k) / k);
  return polys.filter((p) => p.length > 2).map((p) => `M${p.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`).join("");
}
