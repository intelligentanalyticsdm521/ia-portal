/**
 * design/canvasSizes.ts — the sizes + New Canvas and + New Media offer, a
 * truly blank design at the chosen size, and This design > Size changed at
 * any time (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02,
 * screens 2, 4 and 5).
 *
 * Social sizes first, then print (print keeps its 1/8 inch bleed), then
 * presentation and Custom. A change of size asks how: "Keep things where they
 * are" (the author moves things) or "Fit things to the new size" (scaled and
 * centered); Undo puts it back either way (one commit).
 *
 * Pure: no DOM, no random.
 */
import { canvasBox } from "./canvas";
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type ModeId, type PageSize, type WidgetNode } from "./schema";

export interface NamedSize {
  /** The size's name on the document (PageSize.name). */
  id: string;
  label: string;
  size: PageSize;
  /** Older names for the same size (a design saved before keeps its match). */
  aliases?: string[];
}

const PX = (id: string, label: string, w: number, h: number, aliases?: string[]): NamedSize => ({ id, label, size: { name: id, width: w, height: h, unit: "px" }, aliases });
const IN = (id: string, label: string, w: number, h: number): NamedSize => ({ id, label, size: { name: id, width: w, height: h, unit: "in", bleed: 0.125, margin: 0.75 } });

/** + New Canvas and This design > Size, exactly as the mockup lists them (Custom is offered beside them). */
export const CANVAS_SIZES: NamedSize[] = [
  PX("square", "Square post", 1080, 1080, ["instagram-square"]),
  PX("portrait", "Portrait post", 1080, 1350, ["instagram-portrait"]),
  PX("story", "Story", 1080, 1920),
  PX("facebook-link", "Facebook link", 1200, 630),
  PX("linkedin", "LinkedIn", 1200, 627),
  PX("x", "X post", 1600, 900),
  PX("google-business", "Google Business", 1200, 900),
  IN("flyer-letter", "Flyer", 8.5, 11),
  IN("postcard", "Postcard", 4, 6),
  IN("business-card", "Business card", 3.5, 2),
  IN("poster", "Poster", 24, 36),
  PX("presentation", "Presentation", 1920, 1080),
];

/** + New Media (Blank Media) and Media Studio's Size. */
export const MEDIA_SIZES: NamedSize[] = [
  PX("primary", "Logo", 800, 800),
  PX("horizontal", "Wide logo", 1200, 400),
  PX("icon", "Icon", 512, 512),
  PX("banner", "Banner", 1500, 500),
];

/** The size list for a canvas mode. */
export function sizesFor(mode: ModeId): NamedSize[] {
  return mode === "logo" ? MEDIA_SIZES : CANVAS_SIZES;
}

/** "1080 x 1080" or "8.5 x 11 in". */
export function sizeText(s: PageSize): string {
  return `${s.width} x ${s.height}${s.unit === "px" ? "" : ` ${s.unit}`}`;
}

/** The named size a document's size is (by name, an older name, or the same width, height and unit); null: Custom. */
export function matchSize(mode: ModeId, s: PageSize | undefined): NamedSize | null {
  if (!s) return null;
  const list = sizesFor(mode);
  return list.find((n) => n.id === s.name || (s.name && n.aliases?.includes(s.name)))
    ?? list.find((n) => n.size.unit === s.unit && n.size.width === s.width && n.size.height === s.height)
    ?? null;
}

/** A Custom size: pixels, or inches with the print bleed. */
export function customSize(width: number, height: number, unit: "px" | "in" = "px"): PageSize {
  const w = Math.max(unit === "px" ? 16 : 0.5, Number(width) || 0);
  const h = Math.max(unit === "px" ? 16 : 0.5, Number(height) || 0);
  return unit === "px" ? { width: Math.round(w), height: Math.round(h), unit: "px" } : { width: w, height: h, unit: "in", bleed: 0.125, margin: 0.75 };
}

/**
 * A BLANK design at this size: nothing on it but the page's background (the
 * brand's), named as asked. Never a sample (D-DESIGN-NEW-OPENS-LAST:
 * "Start from blank doesn't open a blank page").
 */
export function blankCanvasSite(mode: ModeId, size: PageSize, name: string, business: string): DesignSite {
  const title = name.trim() || (mode === "logo" ? "Untitled media" : "Untitled canvas");
  const theme = { ...DEFAULT_THEME, preset: "classic" as const };
  const doc: DesignDoc = {
    schema: "ia-design", version: 1, mode: mode === "logo" ? "logo" : "designhub", id: mode === "logo" ? "logo" : "canvas-design", title, size: { ...size },
    theme,
    sections: [{ id: "canvas", style: { base: { background: "@bg" } }, columns: [{ id: "canvas-c1", widgets: [] }] }],
  };
  return { schema: "ia-design-site", version: 1, id: mode === "logo" ? "design-logo" : "design-canvas", name: business || "Your Business", theme, header: [], footer: [], pages: [doc] };
}

/** A design opened from a template is a NEW design under the template's name (the template itself never changes). */
export function fromTemplate(site: DesignSite, name: string): DesignSite {
  const copy = JSON.parse(JSON.stringify(site)) as DesignSite;
  const t = name.trim();
  return t ? { ...copy, pages: copy.pages.map((p, i) => (i === 0 ? { ...p, title: t } : p)) } : copy;
}

export type ResizeHow = "keep" | "fit";

const scaleFont = (style: WidgetNode["style"], k: number): WidgetNode["style"] => {
  if (!style) return style;
  const out: Record<string, unknown> = { ...style };
  for (const slot of ["base", "tablet", "phone", "hover"] as const) {
    const s = (style as Record<string, Record<string, unknown> | undefined>)[slot];
    if (s && typeof s.fontSize === "number") out[slot] = { ...s, fontSize: Math.max(6, Math.round(s.fontSize * k)) };
  }
  return out as WidgetNode["style"];
};

/**
 * This design > Size: the page takes the new size. "keep" leaves everything
 * where it is; "fit" scales every piece (place, size and type) to fit the new
 * page and centers it. One new site, so Undo puts it back.
 */
export function resizeDesign(site: DesignSite, page: number, size: PageSize, how: ResizeHow): DesignSite {
  const doc = site.pages[page];
  if (!doc) return site;
  const next: DesignDoc = { ...doc, size: { ...size } };
  if (how === "fit") {
    const a = canvasBox(doc), b = canvasBox(next);
    const k = Math.min(b.width / Math.max(1, a.width), b.height / Math.max(1, a.height));
    const dx = (b.width - a.width * k) / 2, dy = (b.height - a.height * k) / 2;
    const fit = (w: WidgetNode): WidgetNode => {
      const out: WidgetNode = { ...w, style: scaleFont(w.style, k) };
      if (!w.style) delete out.style;
      if (w.frame) out.frame = { ...w.frame, x: Math.round(w.frame.x * k + dx), y: Math.round(w.frame.y * k + dy), w: Math.max(4, Math.round(w.frame.w * k)), h: Math.max(4, Math.round(w.frame.h * k)) };
      return out;
    };
    next.sections = doc.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(fit) })) }));
  }
  return { ...site, pages: site.pages.map((p, i) => (i === page ? next : p)) };
}

/** The New Canvas / New Media "Custom" tile's id. */
export const CUSTOM_SIZE = "custom";

/**
 * The size a New Canvas or New Media dialog creates: a named size from the
 * mode's list (print keeps its bleed), or Custom from the width, height and
 * unit typed in. An id the list does not know falls back to the first size.
 */
export function chosenSize(mode: ModeId, id: string, custom?: { width: number; height: number; unit: "px" | "in" }): PageSize {
  if (id === CUSTOM_SIZE) return customSize(custom?.width ?? 1080, custom?.height ?? 1080, custom?.unit ?? "px");
  const list = sizesFor(mode);
  return { ...(list.find((s) => s.id === id) ?? list[0]).size };
}

/** The name a new design starts with when the box is left empty. */
export function defaultDesignName(mode: ModeId): string {
  return mode === "logo" ? "Untitled media" : "Untitled canvas";
}
