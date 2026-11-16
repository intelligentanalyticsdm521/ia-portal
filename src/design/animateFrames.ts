/**
 * design/animateFrames.ts — one frame of a moving design as one SVG (Animate,
 * approved Canvas mockup piece 14, 16 Nov 2026): the page that shows at that
 * moment, each widget where its moves put it (canvas.ts compileCanvas with
 * `motion`), and while a page is coming in, its Page move over the page
 * before it (Dissolve, Slide, Circle wipe, Match and move).
 *
 * The MP4 and GIF downloads draw these frames and encode them in the browser
 * (ui/videoExport.ts); Present draws them on the screen. Code converts, never
 * a model.
 *
 * Pure: no DOM.
 */
import { compileCanvas, canvasBox, type CanvasOptions } from "./canvas";
import { frameAt, pageSeconds, timeline, type PageMove, type Timeline } from "./animate";
import { resizeDesign } from "./canvasSizes";
import type { DesignDoc, DesignSite, Frame, WidgetNode } from "./schema";

const r = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Every id in an SVG made unique with `prefix` (two pages drawn in one frame
 * may both hold "title", "page-bg" or a gradient of the same name).
 */
export function scopeIds(svg: string, prefix: string): string {
  const ids = new Set<string>();
  svg.replace(/\sid="([^"]+)"/g, (_m, id: string) => { ids.add(id); return ""; });
  if (!ids.size) return svg;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const any = [...ids].sort((a, b) => b.length - a.length).map(esc).join("|");
  return svg
    .replace(new RegExp(`(\\sid=")(${any})"`, "g"), (_m, a: string, id: string) => `${a}${prefix}${id}"`)
    .replace(new RegExp(`url\\(#(${any})\\)`, "g"), (_m, id: string) => `url(#${prefix}${id})`)
    .replace(new RegExp(`(href=")#(${any})"`, "g"), (_m, a: string, id: string) => `${a}#${prefix}${id}"`);
}

/** The inside of a compiled SVG (its children), to nest in a frame. */
function body(svg: string): string {
  const open = svg.indexOf(">", svg.indexOf("<svg"));
  const close = svg.lastIndexOf("</svg>");
  return open < 0 || close < 0 ? "" : svg.slice(open + 1, close);
}

/** Pages refit to a video size (Copy into other sizes' Fit: scaled, centered); a page already that size is kept. */
export function pagesAtSize(pages: DesignDoc[], width: number, height: number): DesignDoc[] {
  return pages.map((p) => {
    const b = canvasBox(p);
    if (b.width === width && b.height === height && !b.bleed) return p;
    const one: DesignSite = { schema: "ia-design-site", version: 1, id: "video", name: "", theme: p.theme, header: [], footer: [], pages: [p] };
    const fitted = resizeDesign(one, 0, { name: "video", width, height, unit: "px" }, "fit").pages[0];
    return { ...fitted, size: { name: "video", width, height, unit: "px" } };
  });
}

/** Every widget of a page, in paint order. */
function widgetsOf(doc: DesignDoc): WidgetNode[] {
  return doc.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets));
}

/** A page with these widgets in place of its own (its background kept). */
function withWidgets(doc: DesignDoc, widgets: WidgetNode[]): DesignDoc {
  const s0 = doc.sections[0];
  return { ...doc, sections: [{ ...(s0 ?? { id: "canvas" }), columns: [{ id: `${s0?.id ?? "canvas"}-c1`, widgets }] }] };
}

/**
 * Match and move: the same piece on both pages (same kind, the same words and
 * the same settings, else the same name) glides from where it was to where it is; the rest of the
 * page before fades out and the rest of this page fades in. Matched pieces do
 * not play their own arrival.
 */
export function matchMoveDoc(prev: DesignDoc, cur: DesignDoc, p: number): DesignDoc {
  const before = widgetsOf(prev).filter((w) => w.frame && !w.frame.hidden);
  const used = new Set<string>();
  const keyOf = (w: WidgetNode) => `${w.type}|${JSON.stringify(w.content ?? {})}|${JSON.stringify(w.options ?? {})}`;
  const find = (w: WidgetNode) => before.find((b) => !used.has(b.id) && keyOf(b) === keyOf(w))
    ?? (w.label ? before.find((b) => !used.has(b.id) && b.type === w.type && b.label === w.label) : undefined);
  const lerp = (a: number, b: number) => a + (b - a) * p;
  const now = widgetsOf(cur).map((w) => {
    const was = w.frame ? find(w) : undefined;
    if (!w.frame || !was?.frame) return { w, moved: false };
    used.add(was.id);
    const a = was.frame, b = w.frame;
    const { anim: _a, ...rest } = b;
    void _a;
    const f: Frame = { ...rest, x: lerp(a.x, b.x), y: lerp(a.y, b.y), w: lerp(a.w, b.w), h: lerp(a.h, b.h), rotate: lerp(a.rotate ?? 0, b.rotate ?? 0), opacity: lerp(a.opacity ?? 1, b.opacity ?? 1) };
    return { w: { ...w, frame: f }, moved: true };
  });
  const out: WidgetNode[] = [];
  // The page before's pieces with no match fade out, under this page's.
  for (const b of before) {
    if (used.has(b.id) || !b.frame) continue;
    const { anim: _a, ...rest } = b.frame;
    void _a;
    out.push({ ...b, id: `was-${b.id}`, frame: { ...rest, opacity: (b.frame.opacity ?? 1) * (1 - p) } });
  }
  // Pieces only on this page fade in with the move (and still play their own arrival).
  for (const { w, moved } of now) out.push(moved || !w.frame ? w : { ...w, frame: { ...w.frame, opacity: (w.frame.opacity ?? 1) * p } });
  return withWidgets(cur, out);
}

export interface FrameOptions extends Omit<CanvasOptions, "motion" | "annotate" | "withBleed"> {
  /** Worked out once for the pages (frameSvg works it out when absent). */
  tl?: Timeline;
}

/**
 * The SVG of the moment `t` seconds into the design. The pages should all be
 * one size (pagesAtSize); the frame is the size of the page that shows.
 */
export function frameSvg(pages: DesignDoc[], t: number, o: FrameOptions = {}): { svg: string; width: number; height: number; images: string[]; page: number } {
  const tl = o.tl ?? timeline(pages);
  const at = frameAt(pages, t, tl);
  const cur = pages[at.page];
  const base: CanvasOptions = { ...o, withBleed: false };
  delete (base as { tl?: unknown }).tl;
  const draw = (doc: DesignDoc, local: number, extra: Partial<CanvasOptions> = {}) => compileCanvas(doc, { ...base, motion: { t: local, length: pageSeconds(doc) }, ...extra });
  const now = draw(cur, at.local);
  const W = now.width, H = now.height;
  const images = new Set(now.images);
  const wrap = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
  if (!at.move) return { svg: now.svg, width: W, height: H, images: [...images].sort(), page: at.page };
  const prevDoc = pages[at.move.from];
  // The page before holds still at its last moment while this one comes in.
  const before = draw(prevDoc, pageSeconds(prevDoc));
  before.images.forEach((s) => images.add(s));
  const was = scopeIds(body(before.svg), "pa-");
  const is = scopeIds(body(now.svg), "pb-");
  const p = at.move.p;
  const kind: PageMove = at.move.kind;
  let inner: string;
  if (kind === "dissolve") inner = `<g>${was}</g><g opacity="${r(p)}">${is}</g>`;
  else if (kind === "slide") inner = `<g transform="translate(${r(-p * W)} 0)">${was}</g><g transform="translate(${r((1 - p) * W)} 0)">${is}</g>`;
  else if (kind === "circle-wipe") {
    const radius = (Math.hypot(W, H) / 2) * p;
    inner = `<g>${was}</g><clipPath id="page-move-circle"><circle cx="${r(W / 2)}" cy="${r(H / 2)}" r="${r(radius)}"/></clipPath><g clip-path="url(#page-move-circle)">${is}</g>`;
  } else {
    // Match and move: the two backgrounds dissolve; the pieces glide, fade out or fade in.
    const bgWas = scopeIds(body(compileCanvas(withWidgets(prevDoc, []), base).svg), "pc-");
    const bgIs = scopeIds(body(compileCanvas(withWidgets(cur, []), base).svg), "pd-");
    const moving = compileCanvas(matchMoveDoc(prevDoc, cur, p), { ...base, transparent: true, motion: { t: at.local, length: pageSeconds(cur) } });
    moving.images.forEach((s) => images.add(s));
    inner = `<g>${bgWas}</g><g opacity="${r(p)}">${bgIs}</g>${scopeIds(body(moving.svg), "pe-")}`;
  }
  return { svg: wrap(inner), width: W, height: H, images: [...images].sort(), page: at.page };
}
