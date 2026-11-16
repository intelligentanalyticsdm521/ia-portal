/**
 * design/logoOps.ts — the logo tools that change widgets (Media Studio
 * parity build, approved mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, built
 * 16 Nov 2026). Each answers a new design (Undo puts the old one back):
 *
 *   combineShapes   Shift-click two or more shapes > Combine shapes: Join,
 *                   Cut out, Keep overlap, Knock out. The answer is ONE shape
 *                   (kind "custom", its outline on the widget), traced from
 *                   the shapes painted together, so a sign shop can cut it.
 *                   Break apart puts the shapes back.
 *   outlineToShape  Shape > Outline > Outline to shape: the outline becomes
 *                   a shape of its own, in the outline's color.
 *   traceInto       Image > Trace into clean shapes: the picture becomes an
 *                   Icon widget (one clean path you can recolor).
 *   wordsToShapes   Text mark > Advanced > Words to shapes: the words become
 *                   shapes (the letters' outlines), one per color.
 *
 * Our code only (memory feedback_ai_writes_content_code_converts). Pure.
 */
import type { BrandKit } from "../lib/brandKit";
import { cleanPathD, compileCanvas } from "./canvas";
import { boundsOfPolys, combineMasks, fillMask, flattenPath, frameMatrix, strokeMask, transformPolys, type CombineOp, type Polys } from "./pathGeom";
import type { DesignDoc, DesignSite, Frame, IconValue, ThemeRef, WidgetNode } from "./schema";
import { outlineD } from "./shapes";
import { traceMask, type Traced } from "./trace";

const r2 = (n: number) => Math.round(n * 100) / 100;

function widgets(doc: DesignDoc): WidgetNode[] {
  return doc.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets));
}

/** Replace the page's canvas widgets (they all live in its first column). */
function withWidgets(site: DesignSite, page: number, ws: WidgetNode[]): DesignSite {
  return {
    ...site,
    pages: site.pages.map((p, i) => {
      if (i !== page) return p;
      const first = p.sections[0];
      return { ...p, sections: [{ ...first, columns: [{ ...first.columns[0], widgets: ws }, ...first.columns.slice(1)] }, ...p.sections.slice(1).map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: [] })) }))] };
    }),
  };
}

function freshId(taken: Set<string>, base: string): string {
  let n = 1, id = base;
  while (taken.has(id)) id = `${base}-${++n}`;
  return id;
}

/** A shape widget's outline in the page's pixels (its turn included), or null for a line or a shape with no outline. */
export function shapeOutline(w: WidgetNode): Polys | null {
  if (!w.frame || w.type !== "shape") return null;
  const kind = String(w.options?.kind ?? "rect");
  if (kind === "line") return null;
  const f = w.frame;
  let d: string | null;
  if (kind === "custom") d = cleanPathD(w.ext?.path) || null;
  else if (kind === "rect") {
    const rad = Math.max(0, Number(w.options?.radius ?? 0));
    const rx = Math.min(50, (rad / Math.max(1, f.w)) * 100), ry = Math.min(50, (rad / Math.max(1, f.h)) * 100);
    d = rad > 0 ? `M${rx} 0H${100 - rx}A${rx} ${ry} 0 0 1 100 ${ry}V${100 - ry}A${rx} ${ry} 0 0 1 ${100 - rx} 100H${rx}A${rx} ${ry} 0 0 1 0 ${100 - ry}V${ry}A${rx} ${ry} 0 0 1 ${rx} 0Z` : "M0 0H100V100H0Z";
  } else d = outlineD(kind);
  if (!d) return null;
  return transformPolys(flattenPath(d, 0.15), frameMatrix(f));
}

/** A traced path (in mask pixels) as a 100 x 100 path for a frame, and that frame in page pixels. */
function toFramePath(t: Traced, m: { k: number; ox: number; oy: number }, box: { x: number; y: number; w: number; h: number }): string {
  return t.d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_s, xs: string, ys: string) => {
    const px = (Number(xs) - m.ox) / m.k, py = (Number(ys) - m.oy) / m.k;
    return `${r2(((px - box.x) / Math.max(1e-6, box.w)) * 100)} ${r2(((py - box.y) / Math.max(1e-6, box.h)) * 100)}`;
  });
}

/** The page box the polygons need, the mask's scale and offset, and the mask's size. */
function maskSpace(all: Polys, pad: number, res: number) {
  const b = boundsOfPolys(all)!;
  const box = { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
  const k = res / Math.max(1, box.w, box.h);
  const ox = 2 - box.x * k, oy = 2 - box.y * k;
  return { box, k, ox, oy, W: Math.ceil(box.w * k) + 4, H: Math.ceil(box.h * k) + 4 };
}

export type OpResult = { ok: true; site: DesignSite; id: string } | { ok: false; why: string };

/**
 * Combine shapes (bottom first, as they are painted): Join keeps every inside;
 * Cut out takes the shapes above out of the bottom one; Keep overlap keeps
 * where they all are; Knock out keeps where an odd number are. The answer
 * takes the bottom shape's place, fill and outline.
 */
export function combineShapes(site: DesignSite, page: number, ids: string[], op: CombineOp, res = 900): OpResult {
  const doc = site.pages[page];
  if (!doc) return { ok: false, why: "No design is open." };
  const all = widgets(doc);
  const picked = all.filter((w) => ids.includes(w.id));
  if (picked.length < 2) return { ok: false, why: "Pick two or more shapes (Shift-click) to combine them." };
  const notShape = picked.find((w) => w.type !== "shape" || !shapeOutline(w));
  if (notShape) return { ok: false, why: "Only shapes combine. Take the words, icons and pictures out of the selection." };
  const outlines = picked.map((w) => shapeOutline(w)!);
  const sp = maskSpace(outlines.flat(), 0, res);
  const masks = outlines.map((p) => fillMask(transformPolys(p, [sp.k, 0, 0, sp.k, sp.ox, sp.oy]), sp.W, sp.H, "nonzero"));
  const traced = traceMask(combineMasks(masks, op), { eps: 0.6, minArea: 6 });
  if (!traced.outlines) return { ok: false, why: op === "overlap" ? "These shapes do not overlap, so nothing is left. Move them over each other first." : "Nothing is left of the shapes. Try another way to combine them." };
  // The answer's own box: the traced outline's bounds, in page pixels.
  const tb = boundsOfPolys(flattenPath(traced.d, 0.5))!;
  const box = { x: (tb.x - sp.ox) / sp.k, y: (tb.y - sp.oy) / sp.k, w: tb.w / sp.k, h: tb.h / sp.k };
  const bottom = picked[0];
  const taken = new Set(all.map((w) => w.id));
  const id = freshId(taken, "combined-shape");
  const o = { ...(bottom.options ?? {}) };
  delete o.radius;
  const made: WidgetNode = {
    id, type: "shape", content: {},
    options: { ...o, kind: "custom" },
    frame: { x: r2(box.x), y: r2(box.y), w: r2(box.w), h: r2(box.h) },
    ext: { ...(bottom.ext ?? {}), path: toFramePath(traced, sp, box), combinedFrom: picked, combineOp: op },
  };
  const at = all.indexOf(bottom);
  const next = all.flatMap((w, i) => (i === at ? [made] : ids.includes(w.id) ? [] : [w]));
  return { ok: true, site: withWidgets(site, page, next), id };
}

/** Break apart: a combined shape back to the shapes it was made from. */
export function breakApart(site: DesignSite, page: number, id: string): OpResult {
  const doc = site.pages[page];
  const all = doc ? widgets(doc) : [];
  const w = all.find((x) => x.id === id);
  const from = w?.ext?.combinedFrom;
  if (!w || !Array.isArray(from) || !from.length) return { ok: false, why: "This shape was not made with Combine shapes." };
  const back = from as WidgetNode[];
  const next = all.flatMap((x) => (x.id === id ? back : [x]));
  return { ok: true, site: withWidgets(site, page, next), id: back[0].id };
}

/** Outline to shape: the outline becomes its own shape (in the outline's color, above), and the shape keeps no outline. */
export function outlineToShape(site: DesignSite, page: number, id: string, res = 900): OpResult {
  const doc = site.pages[page];
  if (!doc) return { ok: false, why: "No design is open." };
  const all = widgets(doc);
  const w = all.find((x) => x.id === id);
  const sw = Number(w?.options?.strokeWidth ?? 0);
  const stroke = String(w?.options?.stroke ?? "");
  if (!w || !stroke || !(sw > 0)) return { ok: false, why: "This shape has no outline. Set an Outline color and width first." };
  const poly = shapeOutline(w);
  if (!poly) return { ok: false, why: "A line has no outline to turn into a shape." };
  const sp = maskSpace(poly, sw / 2 + 1, res);
  const mask = strokeMask(transformPolys(poly, [sp.k, 0, 0, sp.k, sp.ox, sp.oy]), sp.W, sp.H, (sw / 2) * sp.k);
  const traced = traceMask(mask, { eps: 0.6, minArea: 6 });
  if (!traced.outlines) return { ok: false, why: "The outline is too thin to make a shape." };
  const tb = boundsOfPolys(flattenPath(traced.d, 0.5))!;
  const box = { x: (tb.x - sp.ox) / sp.k, y: (tb.y - sp.oy) / sp.k, w: tb.w / sp.k, h: tb.h / sp.k };
  const taken = new Set(all.map((x) => x.id));
  const nid = freshId(taken, `${w.id}-outline`);
  const made: WidgetNode = {
    id: nid, type: "shape", content: {},
    options: { kind: "custom", fill: stroke },
    frame: { x: r2(box.x), y: r2(box.y), w: r2(box.w), h: r2(box.h) },
    ext: { path: toFramePath(traced, sp, box) },
  };
  const plain: WidgetNode = { ...w, options: { ...(w.options ?? {}), strokeWidth: 0, stroke: "" } };
  const next = all.flatMap((x) => (x.id === id ? [plain, made] : [x]));
  return { ok: true, site: withWidgets(site, page, next), id: nid };
}

/** Trace into clean shapes: the picture's widget becomes an Icon widget holding the traced path, painted in the mark's color. */
export function traceInto(site: DesignSite, page: number, id: string, t: Traced & { color: string }): OpResult {
  const doc = site.pages[page];
  const all = doc ? widgets(doc) : [];
  const w = all.find((x) => x.id === id);
  if (!w) return { ok: false, why: "Pick the picture to trace." };
  if (!t.outlines) return { ok: false, why: "Nothing in this picture could be traced: it may be one flat color. Try a picture with a clear mark on a plain background." };
  const icon: IconValue = { name: "Traced logo", svg: `<path d="${t.d}" fill-rule="evenodd"/>`, viewBox: `0 0 ${t.width} ${t.height}`, paint: "fill" };
  const made: WidgetNode = {
    id: w.id, type: "icon", content: { icon: icon as unknown as WidgetNode["content"][string], label: String((w.content?.image as { alt?: string } | undefined)?.alt ?? "") },
    style: { base: { color: t.color } },
    ...(w.frame ? { frame: { ...w.frame } } : {}),
    ...(w.ext ? { ext: w.ext } : {}),
    ...(w.label ? { label: w.label } : {}),
  };
  return { ok: true, site: withWidgets(site, page, all.map((x) => (x.id === id ? made : x))), id: w.id };
}

/**
 * Words to shapes: the words drawn as their letters' outlines (only fonts the
 * builder has read: the logo fonts), one shape per color (the name, then the
 * tagline). An effect or a text gradient is left out; Undo puts the words back.
 */
export function wordsToShapes(site: DesignSite, page: number, id: string, kit: BrandKit, theme: ThemeRef): OpResult {
  const doc = site.pages[page];
  const all = doc ? widgets(doc) : [];
  const w = all.find((x) => x.id === id);
  if (!doc || !w?.frame) return { ok: false, why: "Pick the words to turn into shapes." };
  const f = w.frame;
  const base = { ...(w.style?.base ?? {}) } as Record<string, unknown>;
  delete base.textGradient;
  const plainW: WidgetNode = { ...w, options: { ...(w.options ?? {}), effect: "none" }, style: { ...(w.style ?? {}), base: base as never }, frame: { x: 0, y: 0, w: f.w, h: f.h } };
  const one: DesignDoc = { ...doc, theme, size: { width: Math.max(1, Math.ceil(f.w)), height: Math.max(1, Math.ceil(f.h)), unit: "px" }, sections: [{ id: "canvas", columns: [{ id: "c", widgets: [plainW] }] }], ext: undefined };
  const svg = compileCanvas(one, { kit, transparent: true, withBleed: false, outlineText: true }).svg;
  if (/<text\b/.test(svg)) return { ok: false, why: "These words are in a font whose letters cannot be read here. Pick one of the logo fonts (Montserrat, Playfair Display, Bebas Neue, Oswald, Lora or Poppins) under Style, then try again." };
  const groups = new Map<string, string>();
  for (const m of svg.matchAll(/<path d="([^"]+)"[^>]*\bfill="([^"]+)"/g)) groups.set(m[2], (groups.get(m[2]) ?? "") + m[1]);
  if (!groups.size) return { ok: false, why: "There are no words to turn into shapes." };
  const taken = new Set(all.map((x) => x.id));
  const made: WidgetNode[] = [...groups.entries()].map(([fill, d], i) => {
    const nid = i === 0 ? w.id : freshId(taken, `${w.id}-tagline`);
    taken.add(nid);
    const path = d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_s, xs: string, ys: string) => `${r2((Number(xs) / Math.max(1, f.w)) * 100)} ${r2((Number(ys) / Math.max(1, f.h)) * 100)}`);
    const frame: Frame = { ...f };
    return { id: nid, type: "shape", content: {}, options: { kind: "custom", fill }, frame, ext: { ...(i === 0 && w.ext ? w.ext : {}), path, wordsFrom: i === 0 ? w : undefined }, ...(w.label && i === 0 ? { label: w.label } : {}) } as WidgetNode;
  });
  return { ok: true, site: withWidgets(site, page, all.flatMap((x) => (x.id === id ? made : [x]))), id: made[0].id };
}
