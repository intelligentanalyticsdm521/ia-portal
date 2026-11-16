/**
 * design/glyphs.ts — Words to shapes (Media Studio parity build, approved
 * mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, row "Turn words into shapes so
 * the file needs no font"): the letters' own outlines, read from the font
 * file, so a sign shop or printer opens the SVG without the font.
 *
 * Reads TrueType outlines (glyf) from a TTF or WOFF 1.0 file: head, hhea,
 * maxp, hmtx, loca, cmap (formats 4 and 12) and glyf (simple and compound
 * glyphs). A WOFF's tables are zlib-packed; the caller unpacks them (the
 * browser's DecompressionStream, node's zlib in the tests), so this file has
 * no I/O. No kerning table is read: letters sit at their own advance widths,
 * plus the letter spacing the Text mark already has.
 *
 * Our code, never a model and never a font service. Pure.
 */
import { flattenPath, type Pt } from "./pathGeom";

export interface FontTable {
  tag: string;
  /** The bytes as stored (zlib-packed when `packed`). */
  data: Uint8Array;
  packed: boolean;
}

const u16 = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const i16 = (b: Uint8Array, o: number) => { const v = u16(b, o); return v & 0x8000 ? v - 0x10000 : v; };
const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
const tagOf = (b: Uint8Array, o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

/** The tables of a TTF or a WOFF 1.0 file (a WOFF's may still be packed). */
export function fontTables(bytes: Uint8Array): FontTable[] {
  const sig = tagOf(bytes, 0);
  const out: FontTable[] = [];
  if (sig === "wOFF") {
    const n = u16(bytes, 12);
    for (let i = 0; i < n; i++) {
      const at = 44 + i * 20;
      const offset = u32(bytes, at + 4), comp = u32(bytes, at + 8), orig = u32(bytes, at + 12);
      out.push({ tag: tagOf(bytes, at), data: bytes.subarray(offset, offset + comp), packed: comp < orig });
    }
    return out;
  }
  if (sig === "wOF2") throw new Error("WOFF2 fonts are not read here; use the WOFF or TTF file.");
  const n = u16(bytes, 4);
  for (let i = 0; i < n; i++) {
    const at = 12 + i * 16;
    const offset = u32(bytes, at + 8), len = u32(bytes, at + 12);
    out.push({ tag: tagOf(bytes, at), data: bytes.subarray(offset, offset + len), packed: false });
  }
  return out;
}

interface Contour { x: number; y: number; on: boolean }

export interface GlyphFont {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  /** Advance width of a character, font units. */
  advance(ch: string): number;
  /** A character's outline as an SVG path at `size` px, its left edge at x and its baseline at y. */
  glyphPath(ch: string, size: number, x: number, y: number): string;
}

/** Read the outlines of a font whose tables are unpacked. */
export function parseFont(tables: Record<string, Uint8Array>): GlyphFont {
  const head = tables.head, hhea = tables.hhea, maxp = tables.maxp, hmtx = tables.hmtx, loca = tables.loca, glyf = tables.glyf, cmap = tables.cmap;
  if (!head || !hhea || !maxp || !hmtx || !loca || !glyf || !cmap) throw new Error("This font has no TrueType outlines.");
  const unitsPerEm = u16(head, 18);
  const longLoca = i16(head, 50) === 1;
  const ascender = i16(hhea, 4), descender = i16(hhea, 6), nH = u16(hhea, 34);
  const numGlyphs = u16(maxp, 4);
  const offsetOf = (g: number) => (longLoca ? u32(loca, g * 4) : u16(loca, g * 2) * 2);
  const adv = (g: number) => u16(hmtx, Math.min(g, nH - 1) * 4);

  // cmap: the Windows Unicode subtable (format 12 if there is one, else 4).
  const map = new Map<number, number>();
  const nSub = u16(cmap, 2);
  const subs: { pid: number; eid: number; off: number }[] = [];
  for (let i = 0; i < nSub; i++) subs.push({ pid: u16(cmap, 4 + i * 8), eid: u16(cmap, 6 + i * 8), off: u32(cmap, 8 + i * 8) });
  const pick = subs.find((s) => u16(cmap, s.off) === 12) ?? subs.find((s) => u16(cmap, s.off) === 4 && (s.pid === 3 || s.pid === 0)) ?? subs.find((s) => u16(cmap, s.off) === 4);
  if (pick) {
    const o = pick.off, fmt = u16(cmap, o);
    if (fmt === 4) {
      const segX2 = u16(cmap, o + 6);
      const ends = o + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = u16(cmap, ends + s * 2), start = u16(cmap, starts + s * 2), delta = i16(cmap, deltas + s * 2), ro = u16(cmap, ranges + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let g: number;
          if (ro === 0) g = (c + delta) & 0xffff;
          else { const at = ranges + s * 2 + ro + (c - start) * 2; g = u16(cmap, at); if (g) g = (g + delta) & 0xffff; }
          if (g) map.set(c, g);
        }
      }
    } else if (fmt === 12) {
      const n = u32(cmap, o + 12);
      for (let k = 0; k < n; k++) {
        const at = o + 16 + k * 12;
        const s = u32(cmap, at), e = u32(cmap, at + 4), g0 = u32(cmap, at + 8);
        for (let c = s; c <= e && c - s < 0x10000; c++) map.set(c, g0 + (c - s));
      }
    }
  }
  const glyphOf = (ch: string) => map.get(ch.codePointAt(0) ?? 0) ?? 0;

  const contoursOf = (g: number, depth = 0): Contour[][] => {
    if (g < 0 || g >= numGlyphs || depth > 6) return [];
    const start = offsetOf(g), end = offsetOf(g + 1);
    if (end <= start) return [];
    const b = glyf, o = start;
    const nC = i16(b, o);
    if (nC >= 0) {
      const endPts: number[] = [];
      for (let i = 0; i < nC; i++) endPts.push(u16(b, o + 10 + i * 2));
      const nPts = nC ? endPts[nC - 1] + 1 : 0;
      let p = o + 10 + nC * 2;
      p += 2 + u16(b, p);
      const flags: number[] = [];
      while (flags.length < nPts) {
        const f = b[p++]; flags.push(f);
        if (f & 8) { let r = b[p++]; while (r-- > 0) flags.push(f); }
      }
      const xs: number[] = [], ys: number[] = [];
      let v = 0;
      for (const f of flags) {
        if (f & 2) { const d = b[p++]; v += f & 16 ? d : -d; } else if (!(f & 16)) { v += i16(b, p); p += 2; }
        xs.push(v);
      }
      v = 0;
      for (const f of flags) {
        if (f & 4) { const d = b[p++]; v += f & 32 ? d : -d; } else if (!(f & 32)) { v += i16(b, p); p += 2; }
        ys.push(v);
      }
      const out: Contour[][] = [];
      let s = 0;
      for (const e of endPts) { const c: Contour[] = []; for (let k = s; k <= e; k++) c.push({ x: xs[k], y: ys[k], on: !!(flags[k] & 1) }); out.push(c); s = e + 1; }
      return out;
    }
    // A compound glyph: other glyphs moved (and scaled) into place.
    const out: Contour[][] = [];
    let p = o + 10;
    for (let guard = 0; guard < 64; guard++) {
      const flags = u16(b, p), gi = u16(b, p + 2); p += 4;
      let dx: number, dy: number;
      if (flags & 1) { dx = i16(b, p); dy = i16(b, p + 2); p += 4; } else { dx = (b[p] << 24) >> 24; dy = (b[p + 1] << 24) >> 24; p += 2; }
      let a = 1, bb = 0, c = 0, d = 1;
      const f2 = (at: number) => i16(b, at) / 16384;
      if (flags & 8) { a = d = f2(p); p += 2; } else if (flags & 0x40) { a = f2(p); d = f2(p + 2); p += 4; } else if (flags & 0x80) { a = f2(p); bb = f2(p + 2); c = f2(p + 4); d = f2(p + 6); p += 8; }
      const parts = contoursOf(gi, depth + 1);
      const move = flags & 2 ? [dx, dy] : [0, 0];
      for (const ct of parts) out.push(ct.map((q) => ({ x: a * q.x + c * q.y + move[0], y: bb * q.x + d * q.y + move[1], on: q.on })));
      if (!(flags & 0x20)) break;
    }
    return out;
  };

  const r = (n: number) => String(Math.round(n * 100) / 100);
  return {
    unitsPerEm, ascender, descender,
    advance: (ch) => adv(glyphOf(ch)),
    glyphPath(ch, size, x, y) {
      const k = size / unitsPerEm;
      const X = (v: number) => r(x + v * k), Y = (v: number) => r(y - v * k);
      let d = "";
      for (const c of contoursOf(glyphOf(ch))) {
        if (!c.length) continue;
        // Start on a point on the curve (or, when none is, the middle of the last and first points).
        const first = c.findIndex((q) => q.on);
        let startPt: Contour, seq: Contour[];
        if (first < 0) {
          const z = c[c.length - 1];
          startPt = { x: (z.x + c[0].x) / 2, y: (z.y + c[0].y) / 2, on: true };
          seq = [...c, startPt];
        } else {
          const pts = [...c.slice(first), ...c.slice(0, first)];
          startPt = pts[0];
          seq = [...pts.slice(1), pts[0]];
        }
        d += `M${X(startPt.x)} ${Y(startPt.y)}`;
        let ctrl: Contour | null = null;
        for (const q of seq) {
          if (q.on) { d += ctrl ? `Q${X(ctrl.x)} ${Y(ctrl.y)} ${X(q.x)} ${Y(q.y)}` : `L${X(q.x)} ${Y(q.y)}`; ctrl = null; }
          else if (ctrl) { const mx = (ctrl.x + q.x) / 2, my = (ctrl.y + q.y) / 2; d += `Q${X(ctrl.x)} ${Y(ctrl.y)} ${X(mx)} ${Y(my)}`; ctrl = q; }
          else ctrl = q;
        }
        if (ctrl) d += `Q${X(ctrl.x)} ${Y(ctrl.y)} ${X(startPt.x)} ${Y(startPt.y)}`;
        d += "Z";
      }
      return d;
    },
  };
}

/** How wide a line of words is at `size` px, with `spacing` px after every letter (as the canvas adds it). */
export function wordsWidth(font: GlyphFont, text: string, size: number, spacing = 0): number {
  let w = 0;
  for (const ch of text) w += (font.advance(ch) * size) / font.unitsPerEm + spacing;
  return w;
}

/** A line of words as one path: anchored at x (start, middle or end) on the baseline y. */
export function wordsPath(font: GlyphFont, text: string, size: number, o: { x: number; y: number; spacing?: number; anchor?: "start" | "middle" | "end" }): string {
  const spacing = o.spacing ?? 0;
  const w = wordsWidth(font, text, size, spacing) - (text.length ? spacing : 0);
  let pen = o.anchor === "middle" ? o.x - w / 2 : o.anchor === "end" ? o.x - w : o.x;
  let d = "";
  for (const ch of text) {
    if (ch.trim()) d += font.glyphPath(ch, size, pen, o.y);
    pen += (font.advance(ch) * size) / font.unitsPerEm + spacing;
  }
  return d;
}

/**
 * Words set along a path (a curve or a circle), centered on it, each letter
 * turned to the path's direction at its middle: the curved lettering as
 * shapes. The letters sit on the path as SVG's textPath puts them.
 */
export function wordsAlongPath(font: GlyphFont, text: string, size: number, pathD: string, spacing = 0, at = 0.5): string {
  const pts: Pt[] = flattenPath(pathD, 0.2)[0] ?? [];
  if (pts.length < 2) return "";
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[lens.length - 1];
  const pointAt = (s: number): { x: number; y: number; a: number } => {
    const t = Math.max(0, Math.min(total, s));
    let i = 1;
    while (i < lens.length - 1 && lens[i] < t) i++;
    const seg = lens[i] - lens[i - 1] || 1;
    const u = (t - lens[i - 1]) / seg;
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, a: Math.atan2(y1 - y0, x1 - x0) };
  };
  const width = wordsWidth(font, text, size, spacing) - (text.length ? spacing : 0);
  let s = total * at - width / 2;
  let d = "";
  for (const ch of text) {
    const advPx = (font.advance(ch) * size) / font.unitsPerEm;
    if (ch.trim()) {
      const mid = pointAt(s + advPx / 2);
      // The letter drawn at the origin (its middle on x = 0), then turned and moved onto the path.
      const g = font.glyphPath(ch, size, -advPx / 2, 0);
      const cos = Math.cos(mid.a), sin = Math.sin(mid.a);
      d += g.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, xs: string, ys: string) => {
        const x = Number(xs), y = Number(ys);
        return `${Math.round((mid.x + x * cos - y * sin) * 100) / 100} ${Math.round((mid.y + x * sin + y * cos) * 100) / 100}`;
      });
    }
    s += advPx + spacing;
  }
  return d;
}

/* ── The fonts the builder has read, by family and weight ────────────────── */

const READ = new Map<string, GlyphFont>();

/** The family a CSS font stack names first ("'Bebas Neue', sans-serif" is Bebas Neue). */
export function familyOf(stack: string): string {
  return String(stack || "").split(",")[0].trim().replace(/^['"]|['"]$/g, "");
}

export function registerGlyphFont(family: string, weight: number, font: GlyphFont): void {
  READ.set(`${family.toLowerCase()}|${weight}`, font);
}

/** The read font closest in weight to the one asked for, or null (its words stay words). */
export function glyphFontFor(stack: string, weight: number): GlyphFont | null {
  const fam = familyOf(stack).toLowerCase();
  let best: GlyphFont | null = null, gap = Infinity;
  for (const [k, f] of READ) {
    const [name, w] = k.split("|");
    if (name !== fam) continue;
    const g = Math.abs(Number(w) - weight);
    if (g < gap) { gap = g; best = f; }
  }
  return best;
}

/** For the tests: forget every font read. */
export function clearGlyphFonts(): void {
  READ.clear();
}
