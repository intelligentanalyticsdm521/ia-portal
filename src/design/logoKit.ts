/**
 * design/logoKit.ts — Media Studio's logo tools (approved mockup
 * knowledge-base/walks/MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11.html v4, "Media
 * mockup approved", Brandon 12 Nov 2026; built 16 Nov 2026).
 *
 * Everything here is about the WHOLE logo, so it lives in page settings (the
 * right panel with nothing selected) or in the Logo template widget's right
 * panel, never in a new rail or menu:
 *
 *   · the logo's parts: which widget is the shape, the icon and the name
 *     (a template marks them; an older design is read by kind);
 *   · Layout: icon above, left, right, badge, name only, icon only, in one
 *     click, the same widgets moved (and the page resized);
 *   · Logo templates by kind and by trade, Shuffle 8 new options, Start from
 *     your name (our code lays the options out: no AI, no image uses);
 *   · Styles: a palette or a font pair for the whole logo;
 *   · the one-color versions (all black, all white);
 *   · Clean vector: yes or no;
 *   · Guides (center lines, safe zone), drawn on the stage only;
 *   · the one-page brand sheet and Save all to Brand kit's proposal;
 *   · Download settings (see-through PNG, its size, PDF for sign shops).
 *
 * Settings ride on the page's own `ext.logo` (no schema change). Pure: no
 * React, no DOM.
 */
import type { BrandKit } from "../lib/brandKit";
import { colorResolver } from "./canvas";
import type { DesignDoc, DesignSite, Frame, PageSize, WidgetNode } from "./schema";
import { initialsOf } from "./samples/canvas";

/* ── Settings on the page ────────────────────────────────────────────────── */

export type LogoLayout = "above" | "left" | "right" | "badge" | "name" | "icon";

export const LOGO_LAYOUTS: { value: LogoLayout; label: string }[] = [
  { value: "above", label: "Icon above" },
  { value: "left", label: "Icon left" },
  { value: "right", label: "Icon right" },
  { value: "badge", label: "Badge" },
  { value: "name", label: "Name only" },
  { value: "icon", label: "Icon only" },
];

export interface DownloadSettings {
  /** PNG with a see-through background (default on). */
  clear?: boolean;
  /** PNG size: 1x, 2x or 4x the design, or a width in pixels. */
  scale?: 1 | 2 | 4;
  width?: number;
  /** The PDF for sign shops: vector, with the words turned into shapes (default on in Media Studio). */
  signPdf?: boolean;
}

export interface LogoSettings {
  layout?: LogoLayout;
  guides?: boolean;
  safe?: boolean;
  black?: boolean;
  white?: boolean;
  download?: DownloadSettings;
  /** Parts the Name only / Icon only layouts hid (shown again by the next layout). */
  hiddenByLayout?: string[];
}

export function logoSettings(doc: DesignDoc | null | undefined): LogoSettings {
  const v = doc?.ext?.logo;
  return v && typeof v === "object" && !Array.isArray(v) ? (v as LogoSettings) : {};
}

function withSettings(doc: DesignDoc, patch: Partial<LogoSettings>): DesignDoc {
  const next: Record<string, unknown> = { ...logoSettings(doc), ...patch };
  for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
  return { ...doc, ext: { ...(doc.ext ?? {}), logo: next } };
}

function onPage(site: DesignSite, page: number, f: (d: DesignDoc) => DesignDoc): DesignSite {
  return { ...site, pages: site.pages.map((p, i) => (i === page ? f(p) : p)) };
}

/** Change the logo's own settings (guides, versions, downloads); Undo puts them back. */
export function setLogoSettings(site: DesignSite, page: number, patch: Partial<LogoSettings>): DesignSite {
  return onPage(site, page, (d) => withSettings(d, patch));
}

export function downloadSettings(doc: DesignDoc | null | undefined): Required<Pick<DownloadSettings, "clear" | "scale" | "signPdf">> & { width?: number } {
  const d = logoSettings(doc).download ?? {};
  return { clear: d.clear !== false, scale: d.scale === 1 || d.scale === 4 ? d.scale : 2, signPdf: d.signPdf !== false, ...(d.width && d.width > 0 ? { width: Math.round(d.width) } : {}) };
}

/** The PNG's scale for these settings on a design `w` px wide. */
export function pngScale(s: { scale: number; width?: number }, w: number): number {
  return s.width ? s.width / Math.max(1, w) : s.scale;
}

/* ── The logo's parts ────────────────────────────────────────────────────── */

export type LogoRole = "shape" | "icon" | "name";

export function widgetsOf(doc: DesignDoc): WidgetNode[] {
  return doc.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets));
}

const roleOf = (w: WidgetNode) => (w.ext?.logoRole as LogoRole | undefined) ?? null;

const center = (f: Frame) => [f.x + f.w / 2, f.y + f.h / 2];
const inside = (f: Frame, x: number, y: number) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h;

/** Which widget is the logo's shape, icon and name: a template's marks first, then by kind. */
export function logoParts(doc: DesignDoc): { shape?: WidgetNode; icon?: WidgetNode; name?: WidgetNode; template?: WidgetNode } {
  const ws = widgetsOf(doc).filter((w) => w.frame);
  const out: { shape?: WidgetNode; icon?: WidgetNode; name?: WidgetNode; template?: WidgetNode } = {};
  out.template = ws.find((w) => w.type === "logo-template");
  for (const w of ws) { const r = roleOf(w); if (r && !out[r]) out[r] = w; }
  if (!out.name) out.name = ws.find((w) => w.type === "text-mark") ?? ws.find((w) => w.type === "heading" && !/^.{1,2}$/.test(String(w.content.text ?? "")));
  if (!out.icon) out.icon = ws.find((w) => w.type === "icon" || w.type === "monogram") ?? ws.find((w) => w.type === "heading" && w !== out.name) ?? ws.find((w) => w.type === "image");
  if (!out.shape) {
    const shapes = ws.filter((w) => w.type === "shape");
    const c = out.icon?.frame ? center(out.icon.frame) : null;
    out.shape = (c && shapes.find((s) => inside(s.frame!, c[0], c[1]))) || shapes[0];
  }
  return out;
}

/* ── Layout in one click ─────────────────────────────────────────────────── */

const SIZE: Record<"square" | "wide" | "icon", PageSize> = {
  square: { name: "primary", width: 800, height: 800, unit: "px" },
  wide: { name: "horizontal", width: 1200, height: 400, unit: "px" },
  icon: { name: "icon", width: 512, height: 512, unit: "px" },
};

function sizeFor(l: LogoLayout): PageSize {
  return l === "left" || l === "right" ? SIZE.wide : l === "icon" ? SIZE.icon : SIZE.square;
}

/** Where the mark (shape and icon together) and the name go for a layout, on its page. */
export function layoutBoxes(l: LogoLayout): { page: PageSize; mark: Frame | null; name: Frame | null; align: "left" | "center" | "right" } {
  const page = sizeFor(l);
  const W = page.width, H = page.height;
  switch (l) {
    case "left": return { page, mark: { x: 40, y: 40, w: H - 80, h: H - 80 }, name: { x: H + 10, y: H * 0.3, w: W - H - 50, h: H * 0.42 }, align: "left" };
    case "right": return { page, mark: { x: W - H + 40, y: 40, w: H - 80, h: H - 80 }, name: { x: 40, y: H * 0.3, w: W - H - 50, h: H * 0.42 }, align: "right" };
    case "badge": return { page, mark: { x: W * 0.06, y: H * 0.06, w: W * 0.88, h: H * 0.88 }, name: { x: W * 0.12, y: H * 0.1, w: W * 0.76, h: H * 0.26 }, align: "center" };
    case "name": return { page, mark: null, name: { x: W * 0.06, y: H * 0.38, w: W * 0.88, h: H * 0.24 }, align: "center" };
    case "icon": return { page, mark: { x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.8 }, name: null, align: "center" };
    default: return { page, mark: { x: W * 0.28, y: H * 0.08, w: W * 0.44, h: W * 0.44 }, name: { x: W * 0.06, y: H * 0.62, w: W * 0.88, h: H * 0.22 }, align: "center" };
  }
}

const rnd = (f: Frame): Frame => ({ ...f, x: Math.round(f.x), y: Math.round(f.y), w: Math.round(f.w), h: Math.round(f.h) });

/**
 * One click rearranges the same widgets (approved mockup: Page settings >
 * Layout). The shape and the icon move together as the mark (the icon sits
 * inside the shape at 60%); the name moves and lines up; Name only hides the
 * mark and Icon only hides the name (the next layout shows them again);
 * Badge bends the name over the top. Every other widget stays where it is.
 */
export function applyLogoLayout(site: DesignSite, page: number, layout: LogoLayout): DesignSite {
  const doc = site.pages[page];
  if (!doc) return site;
  const parts = logoParts(doc);
  const box = layoutBoxes(layout);
  const was = logoSettings(doc);
  const reshow = new Set(was.hiddenByLayout ?? []);
  const hide = new Set<string>();
  if (layout === "name") { if (parts.shape) hide.add(parts.shape.id); if (parts.icon) hide.add(parts.icon.id); }
  if (layout === "icon" && parts.name) hide.add(parts.name.id);
  const markIds = new Set([parts.shape?.id, parts.icon?.id].filter(Boolean) as string[]);
  const shapeOn = !!parts.shape && parts.shape.options?.kind !== "line";
  const move = (w: WidgetNode): WidgetNode => {
    if (!w.frame) return w;
    // The Logo template's frame follows the page.
    if (w.type === "logo-template") return { ...w, frame: { ...w.frame, x: 0, y: 0, w: box.page.width, h: box.page.height } };
    let f: Frame = { ...w.frame };
    if (reshow.has(w.id) && f.hidden) delete f.hidden;
    if (hide.has(w.id)) f.hidden = true;
    let next: WidgetNode = w;
    if (box.mark && markIds.has(w.id)) {
      const m = box.mark;
      if (w.id === parts.shape?.id) f = { ...f, x: m.x, y: m.y, w: m.w, h: m.h, rotate: 0 };
      else {
        const k = shapeOn ? (layout === "badge" ? 0.34 : 0.6) : 1;
        const s = Math.min(m.w, m.h) * k;
        const cy = layout === "badge" ? m.y + m.h * 0.56 : m.y + m.h / 2;
        f = { ...f, x: m.x + (m.w - s) / 2, y: cy - s / 2, w: s, h: s, rotate: 0 };
      }
    }
    if (box.name && w.id === parts.name?.id) {
      f = { ...f, ...box.name, rotate: 0 };
      const base = { ...(w.style?.base ?? {}), align: box.align } as NonNullable<WidgetNode["style"]>["base"];
      if (base && typeof base === "object") delete (base as Record<string, unknown>).fontSize;
      const options = { ...(w.options ?? {}) };
      if (w.type === "text-mark") {
        if (layout === "badge") { options.curve = "up"; options.curveAmount = 70; }
        else if (was.layout === "badge" && options.curve === "up") delete options.curve;
      }
      next = { ...w, options, style: { ...(w.style ?? {}), base } };
    }
    return { ...next, frame: rnd(f) };
  };
  const nextDoc: DesignDoc = {
    ...doc,
    size: { ...box.page },
    sections: doc.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(move) })) })),
  };
  return onPage(site, page, () => withSettings(nextDoc, { layout, hiddenByLayout: hide.size ? [...hide] : undefined }));
}

/* ── Templates, Styles, Start from your name ─────────────────────────────── */

export const TEMPLATE_KINDS = ["Icon and name", "Wordmark", "Monogram", "Badge", "Emblem", "App icon"] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

/** Trades and the icons a business in each looks for first (icon library names). */
export const TRADES: Readonly<Record<string, readonly string[]>> = {
  "Lawn and garden": ["leaf", "sprout", "trees", "tree-pine", "flower", "shovel"],
  "Home services": ["house", "wrench", "hammer", "paint-roller", "key", "droplet"],
  "Food": ["utensils", "coffee", "cake", "chef-hat", "pizza", "wheat"],
  "Health": ["heart-pulse", "stethoscope", "heart", "activity", "hand-heart", "smile"],
  "Auto": ["car", "car-front", "wrench", "fuel", "truck", "gauge"],
  "Retail": ["shopping-bag", "tag", "store", "gift", "gem", "package"],
  "Professional": ["briefcase", "building", "landmark", "scale", "chart-line", "handshake"],
  "Beauty": ["scissors", "sparkles", "flower-2", "gem", "heart", "star"],
  "Fitness": ["dumbbell", "bike", "activity", "footprints", "trophy", "zap"],
  "Pets": ["dog", "cat", "paw-print", "bone", "heart", "fish"],
  "Construction": ["hard-hat", "hammer", "construction", "ruler", "brick-wall", "drill"],
  "Cleaning": ["spray-can", "droplets", "sparkles", "shower-head", "recycle", "trash-2"],
};

export interface LogoPalette { name: string; shape: string; onShape: string; words: string; tag: string }
export interface FontPair { name: string; heading: string; weight: number; tag: string; caps?: boolean; spacing?: number }

/** Styles: a palette for the whole logo. "Your brand" follows the Brand kit. */
export const PALETTES: readonly LogoPalette[] = [
  { name: "Your brand", shape: "@primary", onShape: "@white", words: "@brand-text", tag: "@secondary" },
  { name: "Your brand, accent first", shape: "@brand-accent", onShape: "@white", words: "@primary", tag: "@brand-accent" },
  { name: "Gold on deep green", shape: "#16352A", onShape: "#E9B44C", words: "#16352A", tag: "#B8892E" },
  { name: "Clay", shape: "#C8553D", onShape: "#FFFFFF", words: "#3B2A25", tag: "#C8553D" },
  { name: "Navy and sky", shape: "#1E3A5F", onShape: "#9FD3F2", words: "#1E3A5F", tag: "#2F6FB0" },
  { name: "Black and white", shape: "#111418", onShape: "#FFFFFF", words: "#111418", tag: "#555B66" },
];

/**
 * Styles: a font pair for the whole logo. The families are the logo fonts a
 * download can carry (design/logoFonts: their files travel with the SVG and
 * their outlines turn into shapes), or the Brand kit's own two.
 */
export const FONT_PAIRS: readonly FontPair[] = [
  { name: "Your brand fonts", heading: "heading", weight: 800, tag: "body" },
  { name: "Classic serif and clean", heading: "'Playfair Display', serif", weight: 700, tag: "'Montserrat', sans-serif" },
  { name: "Strong and tall", heading: "'Bebas Neue', sans-serif", weight: 400, tag: "'Montserrat', sans-serif", caps: true, spacing: 6 },
  { name: "Rounded and friendly", heading: "'Poppins', sans-serif", weight: 700, tag: "'Poppins', sans-serif" },
  { name: "Bold and modern", heading: "'Oswald', sans-serif", weight: 700, tag: "'Lora', serif", caps: true, spacing: 4 },
  { name: "Warm serif", heading: "'Lora', serif", weight: 700, tag: "'Montserrat', sans-serif" },
];

export interface TemplateSpec { kind: TemplateKind; trade: string; icon: string; palette: number; fonts: number }

export interface LogoTemplate {
  id: string;
  /** On the tile. */
  name: string;
  spec: TemplateSpec;
  size: PageSize;
  widgets: WidgetNode[];
}

/** A small seeded shuffle (the same seed lays the same options out every time). */
function shuffled<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let s = (seed >>> 0) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Every template for a kind ("All" = every kind) and trade ("Any" = every trade), in a shuffled order for `seed`. */
export function templateSpecs(kind: TemplateKind | "All", trade: string, seed = 1): TemplateSpec[] {
  const kinds = kind === "All" ? [...TEMPLATE_KINDS] : [kind];
  const trades = trade === "Any" || !TRADES[trade] ? Object.keys(TRADES) : [trade];
  const out: TemplateSpec[] = [];
  for (const k of kinds) for (const t of trades) TRADES[t].forEach((icon, i) => {
    for (let p = 0; p < PALETTES.length; p++) out.push({ kind: k, trade: t, icon, palette: p, fonts: (i + p) % FONT_PAIRS.length });
  });
  return shuffled(out, seed);
}

/** The icon a template draws: the library's drawing for a name (passed in; the library loads only with the picker). */
export type IconLookup = (name: string) => string | null;

function iconContent(name: string, look: IconLookup): WidgetNode["content"] {
  const svg = look(name);
  return { icon: svg ? ({ name, svg, viewBox: "0 0 24 24", paint: "stroke" } as unknown as WidgetNode["content"][string]) : name };
}

/**
 * One template laid out for a business: its widgets carry their logo role
 * (shape, icon, name), so Layout, Styles and the next template find them.
 */
export function buildTemplate(spec: TemplateSpec, who: { name: string; tagline?: string }, look: IconLookup): LogoTemplate {
  const pal = PALETTES[spec.palette] ?? PALETTES[0];
  const fp = FONT_PAIRS[spec.fonts] ?? FONT_PAIRS[0];
  const name = who.name.trim() || "Your Business";
  const tagline = who.tagline ?? "";
  const id = `${spec.kind}-${spec.trade}-${spec.icon}-${spec.palette}-${spec.fonts}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const role = (r: LogoRole) => ({ logoRole: r });
  const words = (f: Frame, color: string, opts: Partial<{ upper: boolean; curve: string; align: "left" | "center" | "right" }> = {}): WidgetNode => ({
    id: "logo-name", type: "text-mark", ext: role("name"), frame: f,
    content: { text: name, tagline },
    options: { weight: String(fp.weight >= 700 ? 800 : fp.weight >= 600 ? 600 : 400), spacing: fp.spacing ?? 2, case: fp.caps || opts.upper ? "upper" : "none", taglineFont: fp.tag, taglineColor: pal.tag, ...(opts.curve ? { curve: opts.curve, curveAmount: 70 } : {}) },
    style: { base: { align: opts.align ?? "center", color: color, fontFamily: fp.heading } },
  });
  const shape = (f: Frame, kind: string, fill: string, extra: Record<string, string | number> = {}): WidgetNode => ({ id: "logo-shape", type: "shape", ext: role("shape"), frame: f, content: {}, options: { kind, fill, ...extra } });
  const icon = (f: Frame, color: string): WidgetNode => ({ id: "logo-icon", type: "icon", ext: role("icon"), frame: f, content: iconContent(spec.icon, look), style: { base: { color } } });
  let size: PageSize = SIZE.square;
  let widgets: WidgetNode[];
  switch (spec.kind) {
    case "Wordmark":
      widgets = [words({ x: 48, y: 300, w: 704, h: 200 }, pal.words)];
      break;
    case "Monogram":
      widgets = [
        { id: "logo-icon", type: "monogram", ext: role("icon"), frame: { x: 230, y: 90, w: 340, h: 340 }, content: { text: initialsOf(name) }, options: { kind: "ellipse", fill: pal.shape, letters: pal.onShape }, style: { base: { fontFamily: fp.heading } } },
        words({ x: 48, y: 500, w: 704, h: 170 }, pal.words),
      ];
      break;
    case "Badge":
      widgets = [
        shape({ x: 60, y: 60, w: 680, h: 680 }, "seal", pal.shape),
        icon({ x: 330, y: 150, w: 140, h: 140 }, pal.onShape),
        words({ x: 130, y: 330, w: 540, h: 170 }, pal.onShape, { upper: true }),
      ];
      widgets[2].options = { ...widgets[2].options, taglineColor: pal.onShape };
      break;
    case "Emblem":
      widgets = [
        shape({ x: 230, y: 60, w: 340, h: 340 }, "ring", pal.shape),
        icon({ x: 315, y: 145, w: 170, h: 170 }, pal.shape),
        words({ x: 48, y: 470, w: 704, h: 170 }, pal.words, { upper: true }),
      ];
      break;
    case "App icon":
      size = SIZE.icon;
      widgets = [
        shape({ x: 0, y: 0, w: 512, h: 512 }, "rect", pal.shape, { radius: 112 }),
        icon({ x: 136, y: 136, w: 240, h: 240 }, pal.onShape),
      ];
      break;
    default:
      widgets = [
        shape({ x: 250, y: 70, w: 300, h: 300 }, "ellipse", pal.shape),
        icon({ x: 310, y: 130, w: 180, h: 180 }, pal.onShape),
        words({ x: 48, y: 440, w: 704, h: 190 }, pal.words),
      ];
  }
  return { id, name: `${spec.kind}: ${spec.icon.replace(/-/g, " ")}`, spec, size, widgets };
}

/** Tidy ids for the design: a template's ids made unique among the page's own. */
function uniqueIds(ws: WidgetNode[], taken: Set<string>): WidgetNode[] {
  return ws.map((w) => {
    let id = w.id, n = 2;
    while (taken.has(id)) id = `${w.id}-${n++}`;
    taken.add(id);
    return { ...w, id };
  });
}

/**
 * Pick a template: its shape, icon and name replace the logo's own (the
 * business name and tagline already typed are kept); every other widget the
 * author added stays, and the Logo template widget stays first, behind them.
 * Each part stays its own widget. Undo puts the design back.
 */
export function applyTemplate(site: DesignSite, page: number, t: LogoTemplate): DesignSite {
  const doc = site.pages[page];
  if (!doc) return site;
  const parts = logoParts(doc);
  const keepName = parts.name ? String(parts.name.content.text ?? "") : "";
  const keepTag = parts.name ? String(parts.name.content.tagline ?? "") : "";
  const drop = new Set([parts.shape?.id, parts.icon?.id, parts.name?.id].filter(Boolean) as string[]);
  const all = widgetsOf(doc);
  const rest = all.filter((w) => !drop.has(w.id));
  const taken = new Set(rest.map((w) => w.id));
  const fresh = uniqueIds(t.widgets.map((w) => (w.ext?.logoRole === "name" && keepName ? { ...w, content: { ...w.content, text: keepName, tagline: keepTag || w.content.tagline || "" } } : w)), taken);
  const tpl = rest.filter((w) => w.type === "logo-template").map((w) => ({ ...w, frame: { ...(w.frame ?? { x: 0, y: 0, w: 0, h: 0 }), x: 0, y: 0, w: t.size.width, h: t.size.height, lock: true } }));
  const others = rest.filter((w) => w.type !== "logo-template");
  const widgets = [...tpl, ...fresh, ...others];
  const first = doc.sections[0];
  const nextDoc: DesignDoc = {
    ...withSettings(doc, { layout: undefined, hiddenByLayout: undefined }),
    size: { ...t.size },
    sections: [{ ...first, columns: [{ ...first.columns[0], widgets }, ...first.columns.slice(1)] }, ...doc.sections.slice(1)],
  };
  return onPage(site, page, () => nextDoc);
}

/** A whole design made from a template (the template picker's tiles draw it). */
export function templateDoc(base: DesignDoc, t: LogoTemplate): DesignDoc {
  const first = base.sections[0];
  return { ...base, id: `${base.id}-${t.id}`, size: { ...t.size }, sections: [{ ...(first ?? { id: "canvas", columns: [] }), columns: [{ id: "canvas-c1", widgets: t.widgets }] }] };
}

/** Start from your name: eight options laid out by our code (one of each kind, then two more), the same for the same name. */
export function optionsFromName(who: { name: string; tagline?: string; trade: string }, look: IconLookup, round = 0): LogoTemplate[] {
  const trade = TRADES[who.trade] ? who.trade : "Lawn and garden";
  const seed = seedOf(`${who.name}|${trade}|${round}`);
  const icons = shuffled([...TRADES[trade]], seed);
  const kinds: TemplateKind[] = [...TEMPLATE_KINDS, "Icon and name", "Emblem"];
  return kinds.map((kind, i) => buildTemplate({ kind, trade, icon: icons[i % icons.length], palette: (seed + i) % PALETTES.length, fonts: (seed + i * 7) % FONT_PAIRS.length }, who, look));
}

/** Apply a palette or a font pair to the whole logo (Logo template widget > Style > Styles). */
export function applyStyle(site: DesignSite, page: number, style: { palette?: number; fonts?: number }): DesignSite {
  const doc = site.pages[page];
  if (!doc) return site;
  const parts = logoParts(doc);
  const pal = style.palette !== undefined ? PALETTES[style.palette] : null;
  const fp = style.fonts !== undefined ? FONT_PAIRS[style.fonts] : null;
  const shapeFilled = !!parts.shape && !["ring", "line"].includes(String(parts.shape.options?.kind ?? "rect"));
  const iconOnShape = (() => {
    if (!parts.shape?.frame || !parts.icon?.frame) return false;
    const [cx, cy] = center(parts.icon.frame);
    return inside(parts.shape.frame, cx, cy);
  })();
  const nameOnShape = (() => {
    if (!parts.shape?.frame || !parts.name?.frame) return false;
    const [cx, cy] = center(parts.name.frame);
    return shapeFilled && inside(parts.shape.frame, cx, cy);
  })();
  const touch = (w: WidgetNode): WidgetNode => {
    if (pal && w.id === parts.shape?.id) return { ...w, options: { ...(w.options ?? {}), fill: pal.shape, fillType: "color" } };
    if (pal && w.id === parts.icon?.id) {
      if (w.type === "monogram") return { ...w, options: { ...(w.options ?? {}), fill: pal.shape, letters: pal.onShape } };
      return { ...w, style: { ...(w.style ?? {}), base: { ...(w.style?.base ?? {}), color: iconOnShape && shapeFilled ? pal.onShape : pal.shape } } };
    }
    if (w.id === parts.name?.id) {
      let next = w;
      if (pal) next = { ...next, options: { ...(next.options ?? {}), taglineColor: nameOnShape ? pal.onShape : pal.tag }, style: { ...(next.style ?? {}), base: { ...(next.style?.base ?? {}), color: nameOnShape ? pal.onShape : pal.words } } };
      if (fp) {
        const o: Record<string, string | number | boolean> = { ...(next.options ?? {}), taglineFont: fp.tag, weight: String(fp.weight >= 700 ? 800 : fp.weight >= 600 ? 600 : 400) };
        if (fp.caps) { o.case = "upper"; o.spacing = fp.spacing ?? 4; }
        next = { ...next, options: o, style: { ...(next.style ?? {}), base: { ...(next.style?.base ?? {}), fontFamily: fp.heading } } };
      }
      return next;
    }
    if (fp && w.id === parts.icon?.id && w.type === "monogram") return { ...w, style: { ...(w.style ?? {}), base: { ...(w.style?.base ?? {}), fontFamily: fp.heading } } };
    return w;
  };
  return onPage(site, page, (d) => ({ ...d, sections: d.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(touch) })) })) }));
}

/** Drop the Logo template widget: it covers the page, behind everything, and is the first widget. */
export function placeLogoTemplate(site: DesignSite, page: number, id: string): DesignSite {
  const doc = site.pages[page];
  if (!doc?.size) return site;
  const W = doc.size.width, H = doc.size.height;
  const all = widgetsOf(doc);
  const t = all.find((w) => w.id === id);
  if (!t) return site;
  // Locked, so dragging on an empty part of the logo never moves the frame.
  const placed: WidgetNode = { ...t, frame: { x: 0, y: 0, w: W, h: H, lock: true } };
  const rest = all.filter((w) => w.id !== id);
  const first = doc.sections[0];
  return onPage(site, page, (d) => ({ ...d, sections: [{ ...first, columns: [{ ...first.columns[0], widgets: [placed, ...rest] }, ...first.columns.slice(1)] }, ...d.sections.slice(1)] }));
}

/* ── One-color versions ──────────────────────────────────────────────────── */

const WORDS = new Set(["text-mark", "heading", "text", "curved-text"]);

/**
 * The logo in one color (all black, all white). Every part takes the ink;
 * a part that sits on a filled shape takes the other color, so the icon in a
 * black circle stays readable. A picture is filled with the ink where it is
 * not see-through (trace it first for a clean one).
 */
export function oneColorDoc(doc: DesignDoc, ink: string): DesignDoc {
  const knock = ink.toLowerCase() === "#000000" ? "#ffffff" : "#3a3f4a";
  const ws = widgetsOf(doc).filter((w) => w.frame && !w.frame.hidden);
  const filled = (w: WidgetNode) => w.type === "shape" && !["ring", "line"].includes(String(w.options?.kind ?? "rect")) && String(w.options?.fill ?? "@action") !== "@transparent";
  const onFilled = (w: WidgetNode) => {
    const i = ws.indexOf(w);
    if (i < 0 || !w.frame) return false;
    const [cx, cy] = center(w.frame);
    return ws.slice(0, i).some((s) => filled(s) && inside(s.frame!, cx, cy));
  };
  const recolor = (w: WidgetNode): WidgetNode => {
    if (!w.frame || w.frame.hidden) return w;
    const c = onFilled(w) ? knock : ink;
    const base = { ...(w.style?.base ?? {}) } as Record<string, unknown>;
    delete base.textGradient;
    if (w.type === "shape") return { ...w, options: { ...(w.options ?? {}), fill: c, fillType: "color", ...(w.options?.stroke ? { stroke: c } : {}) } };
    if (w.type === "monogram") return { ...w, options: { ...(w.options ?? {}), fill: c, letters: c === ink ? knock : ink } };
    if (w.type === "icon") return { ...w, style: { ...(w.style ?? {}), base: { ...base, color: c } } };
    if (WORDS.has(w.type)) return { ...w, options: { ...(w.options ?? {}), taglineColor: c, ...(w.options?.effectColor ? { effectColor: c } : {}) }, style: { ...(w.style ?? {}), base: { ...base, color: c } } };
    if (w.type === "image" || w.type === "site-logo") return { ...w, ext: { ...(w.ext ?? {}), oneColor: c } };
    return w;
  };
  return { ...doc, sections: doc.sections.map((s) => ({ ...s, style: undefined, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(recolor) })) })) };
}

/* ── Clean vector ────────────────────────────────────────────────────────── */

/** Is every part a shape or lettering (so the SVG stays sharp at any size and a sign shop can cut it)? */
export function cleanVector(doc: DesignDoc): { clean: boolean; pictures: WidgetNode[] } {
  const pictures = widgetsOf(doc).filter((w) => w.frame && !w.frame.hidden && (w.type === "image" || (w.type === "site-logo")));
  return { clean: pictures.length === 0, pictures };
}

/* ── Guides (the stage only): drawn by design/logoDraw.ts ───────────────── */

export { guidesSvg } from "./logoDraw";

/* ── The brand sheet and Save all to Brand kit ───────────────────────────── */

/** The colors the logo uses, resolved, in the order a brand kit reads them (the shape's first). */
export function logoColors(doc: DesignDoc, kit: BrandKit): string[] {
  const color = colorResolver(doc.theme, kit);
  const parts = logoParts(doc);
  const ordered = [parts.shape, parts.icon, parts.name, ...widgetsOf(doc)].filter(Boolean) as WidgetNode[];
  const out: string[] = [];
  const add = (v: unknown) => { if (typeof v !== "string" || !v) return; const c = color(v, ""); if (/^#[0-9a-f]{6}$/i.test(c) && !out.includes(c.toLowerCase())) out.push(c.toLowerCase()); };
  for (const w of ordered) {
    if (!w.frame || w.frame.hidden) continue;
    if (w.type === "shape") { add(w.options?.fill ?? "@action"); if (w.options?.fillType && w.options.fillType !== "color") add(w.options?.fill2); }
    if (w.type === "monogram") { add(w.options?.fill); add(w.options?.letters); }
    if (w.type === "icon") add(w.style?.base?.color ?? "@action");
    if (WORDS.has(w.type)) { add(w.style?.base?.color ?? "@text"); add(w.options?.taglineColor); }
  }
  return out.slice(0, 6);
}

/** The fonts the logo uses, by family name (the brand kit's own two read as their names). */
export function logoFonts(doc: DesignDoc, kit: BrandKit): string[] {
  const out: string[] = [];
  const name = (v: unknown) => {
    const s = String(v ?? "heading");
    const fam = s === "heading" ? kit.fonts.heading : s === "body" ? kit.fonts.body : s.split(",")[0].trim().replace(/^['"]|['"]$/g, "");
    if (fam && !out.includes(fam)) out.push(fam);
  };
  for (const w of widgetsOf(doc)) {
    if (!w.frame || w.frame.hidden || !(WORDS.has(w.type) || w.type === "monogram")) continue;
    name(w.style?.base?.fontFamily ?? "heading");
    if (w.type === "text-mark" && String(w.content.tagline ?? "")) name(w.options?.taglineFont ?? "body");
  }
  return out;
}

export interface BrandPatchProposal {
  colours: { key: "primary" | "secondary" | "accent"; label: string; now: string; next: string }[];
  fonts: { key: "heading" | "body"; label: string; now: string; next: string }[];
  /** Fonts the logo uses that the Brand kit cannot carry (kept out of the save, and said). */
  skipped: string[];
}

/**
 * What Save all to Brand kit would change (approved mockup: "changing brand
 * colors or fonts asks you first"): the logo's colors as the main, second and
 * accent colors, and its name and tagline fonts as the heading and body fonts,
 * only where they differ from the kit, and only fonts the kit carries.
 */
export function brandKitProposal(doc: DesignDoc, kit: BrandKit): BrandPatchProposal {
  const cols = logoColors(doc, kit).filter((c) => c !== "#ffffff" && c !== "#000000");
  const slots: { key: "primary" | "secondary" | "accent"; label: string }[] = [{ key: "primary", label: "Main color" }, { key: "secondary", label: "Second color" }, { key: "accent", label: "Accent color" }];
  const colours = slots.flatMap((s, i) => (cols[i] && cols[i] !== String(kit.colours[s.key] ?? "").toLowerCase() ? [{ ...s, now: kit.colours[s.key], next: cols[i] }] : []));
  const fonts: BrandPatchProposal["fonts"] = [];
  const skipped: string[] = [];
  const parts = logoParts(doc);
  const carry = (fam: string) => kit.fonts.catalog.some((f) => f.value === fam || f.label === fam);
  const famOf = (v: unknown, fallback: "heading" | "body") => { const s = String(v ?? fallback); return s === "heading" ? kit.fonts.heading : s === "body" ? kit.fonts.body : s.split(",")[0].trim().replace(/^['"]|['"]$/g, ""); };
  if (parts.name) {
    const head = famOf(parts.name.style?.base?.fontFamily, "heading");
    if (head !== kit.fonts.heading) { if (carry(head)) fonts.push({ key: "heading", label: "Heading font", now: kit.fonts.heading, next: head }); else skipped.push(head); }
    if (parts.name.type === "text-mark" && String(parts.name.content.tagline ?? "")) {
      const body = famOf(parts.name.options?.taglineFont, "body");
      if (body !== kit.fonts.body) { if (carry(body)) fonts.push({ key: "body", label: "Body font", now: kit.fonts.body, next: body }); else if (!skipped.includes(body)) skipped.push(body); }
    }
  }
  return { colours, fonts, skipped };
}

const escX = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/**
 * The one-page brand sheet in the versions zip: the logo, the icon, the
 * colors with their codes and the fonts with a sample. Letter size at 96 px
 * per inch, our own drawing.
 */
export function brandSheetSvg(o: { business: string; primarySvg: string; iconSvg: string | null; colors: string[]; fonts: string[] }): string {
  const W = 816, H = 1056;
  // A version's own SVG placed in a box: its opening tag loses its own size and place and gets the box's.
  const inner = (svg: string, x: number, y: number, w: number, h: number) => svg.replace(/^<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height|x|y)="[^"]*"/g, "").replace(/^<svg\b/, `<svg x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"`));
  const sw = o.colors.map((c, i) => `<rect x="${56 + i * 118}" y="640" width="100" height="100" rx="10" fill="${escX(c)}" stroke="#CBD5E1"/><text x="${56 + i * 118}" y="764" font-family="Arial, sans-serif" font-size="14" fill="#334155">${escX(c.toUpperCase())}</text>`).join("");
  const fonts = o.fonts.map((f, i) => `<text x="56" y="${864 + i * 64}" font-family="'${escX(f)}', Arial, sans-serif" font-size="34" fill="#0F172A">Aa</text><text x="120" y="${862 + i * 64}" font-family="Arial, sans-serif" font-size="18" fill="#334155">${escX(f)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${escX(o.business)} brand sheet</title><rect width="${W}" height="${H}" fill="#ffffff"/>`
    + `<text x="56" y="80" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#0F172A">${escX(o.business)}</text><text x="56" y="110" font-family="Arial, sans-serif" font-size="16" fill="#64748B">Brand sheet: the logo, its colors and its fonts</text>`
    + `<rect x="56" y="140" width="${o.iconSvg ? 460 : 704}" height="420" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>${inner(o.primarySvg, 76, 160, o.iconSvg ? 420 : 664, 380)}`
    + (o.iconSvg ? `<rect x="540" y="140" width="220" height="220" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>${inner(o.iconSvg, 560, 160, 180, 180)}<text x="540" y="390" font-family="Arial, sans-serif" font-size="14" fill="#64748B">The icon (app, browser tab, profile picture)</text>` : "")
    + `<text x="56" y="616" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#0F172A">Colors</text>${sw}`
    + `<text x="56" y="822" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#0F172A">Fonts</text>${fonts}</svg>`;
}

/** The small-size preview's sizes: a browser tab, an app icon, a profile picture. */
export const SMALL_SIZES = [16, 32, 64] as const;
