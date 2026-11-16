/**
 * design/trace.ts — Trace into clean shapes (Media Studio parity build,
 * approved mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, rows "Trace a picture
 * logo into clean shapes" and "Clean vector: yes or no, with Trace").
 *
 * A picture logo blurs when made big, a sign shop cannot cut it, and the
 * one-color versions cannot recolor it. Tracing turns it into ONE outline
 * path: the picture's pixels are split into the mark and its background
 * (see-through pixels, or Otsu's threshold on lightness), and the edge of the
 * mark is followed with marching squares, then thinned with
 * Ramer-Douglas-Peucker so the path is small. The answer is drawn with
 * fill-rule evenodd, so holes (the inside of an O) stay holes.
 *
 * Our code, never a model (memory feedback_ai_writes_content_code_converts):
 * free, the same answer every time. Pure: no DOM; the builder hands in the
 * picture's pixels.
 */
import { pathOfPolys, type Mask, type Polys, type Pt } from "./pathGeom";

/** The picture split into the mark (1) and its background (0), and the mark's average color. */
export function markOfPixels(rgba: ArrayLike<number>, w: number, h: number): { mask: Mask; color: string } {
  const n = w * h;
  const px = new Uint8Array(n);
  let clear = 0;
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] < 200) clear++;
  if (clear > n * 0.04) {
    // A see-through picture: the mark is what is not see-through.
    for (let i = 0; i < n; i++) px[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
  } else {
    // Lightness, then Otsu's threshold between the two groups.
    const lum = new Uint8Array(n);
    const hist = new Array(256).fill(0);
    for (let i = 0; i < n; i++) {
      const v = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
      lum[i] = v; hist[v]++;
    }
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = n - wB; if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = t; }
    }
    // The background is the side the picture's border is on.
    let border = 0, cnt = 0;
    for (let x = 0; x < w; x++) { border += lum[x] > thr ? 1 : 0; border += lum[(h - 1) * w + x] > thr ? 1 : 0; cnt += 2; }
    for (let y = 0; y < h; y++) { border += lum[y * w] > thr ? 1 : 0; border += lum[y * w + w - 1] > thr ? 1 : 0; cnt += 2; }
    const lightBackground = border >= cnt / 2;
    for (let i = 0; i < n; i++) px[i] = (lightBackground ? lum[i] <= thr : lum[i] > thr) ? 1 : 0;
  }
  let r = 0, g = 0, b = 0, k = 0;
  for (let i = 0; i < n; i++) if (px[i]) { r += rgba[i * 4]; g += rgba[i * 4 + 1]; b += rgba[i * 4 + 2]; k++; }
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  const color = k ? `#${hex(r / k)}${hex(g / k)}${hex(b / k)}` : "#000000";
  return { mask: { w, h, px }, color };
}

/** The edges of a mask as closed outlines (marching squares on the pixel centers). */
export function maskOutlines(m: Mask): Polys {
  const { w, h, px } = m;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[y * w + x]);
  // Points as doubled integers so they are exact keys; a cell (i, j) spans the centers of pixels i..i+1, j..j+1.
  const segs: [number, number, number, number][] = [];
  for (let j = -1; j < h; j++) for (let i = -1; i < w; i++) {
    const tl = at(i, j), tr = at(i + 1, j), br = at(i + 1, j + 1), bl = at(i, j + 1);
    const c = tl * 8 + tr * 4 + br * 2 + bl;
    if (c === 0 || c === 15) continue;
    const T: [number, number] = [2 * i + 2, 2 * j + 1], B: [number, number] = [2 * i + 2, 2 * j + 3];
    const L: [number, number] = [2 * i + 1, 2 * j + 2], R: [number, number] = [2 * i + 3, 2 * j + 2];
    const add = (a: [number, number], b: [number, number]) => segs.push([a[0], a[1], b[0], b[1]]);
    switch (c) {
      case 1: case 14: add(L, B); break;
      case 2: case 13: add(B, R); break;
      case 3: case 12: add(L, R); break;
      case 4: case 11: add(T, R); break;
      case 6: case 9: add(T, B); break;
      case 7: case 8: add(L, T); break;
      // The two diagonal cases join (the corners touching count as one mark).
      case 5: add(L, T); add(B, R); break;
      case 10: add(T, R); add(L, B); break;
    }
  }
  const key = (x: number, y: number) => x * 1_000_003 + y;
  const by = new Map<number, number[]>();
  segs.forEach((s, k) => {
    for (const p of [key(s[0], s[1]), key(s[2], s[3])]) { const l = by.get(p); if (l) l.push(k); else by.set(p, [k]); }
  });
  const used = new Uint8Array(segs.length);
  const out: Polys = [];
  for (let k0 = 0; k0 < segs.length; k0++) {
    if (used[k0]) continue;
    used[k0] = 1;
    const loop: Pt[] = [[segs[k0][0] / 2, segs[k0][1] / 2]];
    let [cx, cy] = [segs[k0][2], segs[k0][3]];
    const start = key(segs[k0][0], segs[k0][1]);
    for (let guard = 0; guard < segs.length + 2; guard++) {
      loop.push([cx / 2, cy / 2]);
      const here = key(cx, cy);
      if (here === start) break;
      const next = (by.get(here) ?? []).find((s) => !used[s]);
      if (next === undefined) break;
      used[next] = 1;
      const s = segs[next];
      if (key(s[0], s[1]) === here) { cx = s[2]; cy = s[3]; } else { cx = s[0]; cy = s[1]; }
    }
    if (loop.length > 3) { loop.pop(); out.push(loop); }
  }
  return out;
}

function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (!len) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
}

function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = perpDist(pts[i], pts[0], pts[pts.length - 1]); if (d > max) { max = d; idx = i; } }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  const a = rdp(pts.slice(0, idx + 1), eps), b = rdp(pts.slice(idx), eps);
  return [...a.slice(0, -1), ...b];
}

/** A closed outline with fewer points: no point further than `eps` from where the edge was. */
export function simplifyLoop(loop: Pt[], eps: number): Pt[] {
  if (loop.length < 4) return loop;
  // Split at the point furthest from the first, then thin each half.
  let far = 0, max = -1;
  for (let i = 1; i < loop.length; i++) { const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]); if (d > max) { max = d; far = i; } }
  const a = rdp(loop.slice(0, far + 1), eps), b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function area(p: Pt[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
}

export interface Traced {
  /** One path, fill-rule evenodd, in the mask's pixels. */
  d: string;
  width: number;
  height: number;
  /** How many outlines are in it (0 = nothing to trace). */
  outlines: number;
}

/** A mask's mark as one clean path: specks smaller than `minArea` pixels dropped, edges thinned to `eps`. */
export function traceMask(m: Mask, o: { eps?: number; minArea?: number } = {}): Traced {
  const eps = o.eps ?? 0.8;
  const minArea = o.minArea ?? Math.max(4, (m.w * m.h) / 20000);
  const loops = maskOutlines(m).map((l) => simplifyLoop(l, eps)).filter((l) => l.length > 2 && area(l) >= minArea);
  return { d: pathOfPolys(loops, 2), width: m.w, height: m.h, outlines: loops.length };
}

/** A picture's pixels traced: the path and the mark's color (the Icon widget it becomes is painted in it). */
export function tracePixels(rgba: ArrayLike<number>, w: number, h: number): Traced & { color: string } {
  const { mask, color } = markOfPixels(rgba, w, h);
  return { ...traceMask(mask, { eps: Math.max(0.6, Math.max(w, h) / 400) }), color };
}
