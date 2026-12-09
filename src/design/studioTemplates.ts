/**
 * design/studioTemplates.ts — THE studio template picker's list: what it
 * offers, under which chips, and the picture on each card (approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 3, with Brandon's two
 * changes, 2 Nov 2026: "we don't want the colors we should show the actual
 * template preview in the background" and "the pop up for the create a
 * proposal that's the design we want for the Start from a Template").
 *
 * One list for Canvas Studio, Media Studio and Website Studio's page
 * templates; the look and the behavior are builder/TemplateLibrary.tsx
 * (search, chips, a REAL render of each template in a scaled sandboxed
 * iframe, the use case and Best for on hover, click selects, the footer
 * loads by name, the blank card first). The pictures here are drawn by the
 * design engine (compileCanvas for a canvas, compilePage for a page), in the
 * business's own Brand kit.
 *
 * "Use this template" opens a NEW design from it (newFromTemplate): the template
 * itself never changes.
 *
 * Pure: no DOM.
 */
import type { BrandKit } from "../lib/brandKit";
import {
  ANY_BUSINESS, BLANK_TEMPLATE_ID, blankEntry, type TemplateEntry, type TemplatePreview,
} from "../builder/templateLibraryModel";
import { compileCanvas } from "./canvas";
import { compilePage, previewHtml } from "./compile";
import { fromTemplate, matchSize, sizeText } from "./canvasSizes";
import type { DesignSite, ModeId, Section, WidgetNode } from "./schema";
import { isDesignBuilderRow, siteOfRow } from "./accountStore";
import { sceneToSite } from "./fromScene";
import { IA_CANVAS_TEMPLATES, iaMediaTemplates, type IaTemplate } from "./samples/canvasTemplates";
import type { CanvasDoc } from "../builder/adapters/mybrand/scene";
import { chipsFor, startSite, startsFor, type StartContext } from "./samples/siteStarts";
import { compileEmail } from "./email/compileEmail";
import { STUDIOS, type StudioId } from "./studios";
import { BRAND } from "../config/brand";

/**
 * Which studio's start screen this is. Every studio opens on the same picker
 * (one Creative Studio, Brandon 11 Nov 2026): Canvas, Media, Website's page,
 * post, header and footer, and Document, Email, Newsletter and Landing page.
 */
export type StudioKind = "canvas" | "media" | "page" | "post" | "header" | "footer" | "document" | "email" | "newsletter" | "landing";

/** The chips, exactly as approved (screen 3). */
export const CANVAS_CATEGORIES = ["Posts", "Stories", "Flyers", "Holidays", "Promotions", "Print", "Infographics", "TLDR"];
export const MEDIA_CATEGORIES = ["Logos", "Icons", "Banners"];
export const PAGE_CATEGORIES: string[] = [];

/** The two tabs: ours (the same for every business) and the business's own (Save as template). */
export const TEMPLATE_SOURCES = [
  { id: "ia", label: `${BRAND.platformShortName} templates` },
  { id: "yours", label: "Your templates" },
];

export function categoriesFor(kind: StudioKind): string[] {
  if (isWebKind(kind)) return chipsFor(kind as "page" | "post" | "header" | "footer");
  return kind === "canvas" ? CANVAS_CATEGORIES : kind === "media" ? MEDIA_CATEGORIES : PAGE_CATEGORIES;
}

/** The studios whose start screen is one of the one-Creative-Studio studios (design/studios.ts). */
export function studioOfKind(k: StudioKind): StudioId | null {
  return k === "document" || k === "email" || k === "newsletter" || k === "landing" ? k : null;
}

/** The engine mode a kind's templates are drawn in. */
export function modeOfKind(k: StudioKind): ModeId {
  if (k === "media") return "logo";
  if (k === "canvas") return "designhub";
  if (k === "document") return "document";
  if (k === "email" || k === "newsletter") return "email";
  return "website";
}

/** The website kinds (Website Studio's own starts): drawn as a page, never as a canvas. */
export function isWebKind(k: StudioKind): boolean {
  return k === "page" || k === "post" || k === "header" || k === "footer";
}

/** One template in the picker. */
export interface StudioTemplate {
  id: string;
  name: string;
  source: "ia" | "yours";
  categories: string[];
  useCase: string;
  bestFor: string;
  /** The design it opens from (built when it is drawn or used). */
  site: () => DesignSite;
  /** Your templates: the account row, and where it lives ("design": /api/v1/design-templates; "studio": an old editor template). */
  rowId?: string;
  store?: "design" | "studio";
  /** Your templates: the card's second line ("Edited Dec 3 · earlier wording kept, see versions"). */
  note?: string;
}

/** The chips a canvas size answers: social sizes are Posts (a story is Stories), print sizes Print (a flyer is also Flyers). */
export function categoriesOfSite(site: DesignSite, kind: StudioKind): string[] {
  const doc = site.pages[0];
  if (kind === "media") {
    const m = matchSize("logo", doc?.size);
    return [m?.id === "icon" ? "Icons" : m?.id === "banner" ? "Banners" : "Logos"];
  }
  if (isWebKind(kind) || studioOfKind(kind)) return [];
  const m = matchSize("designhub", doc?.size);
  const id = m?.id ?? "";
  if (id === "story") return ["Stories"];
  if (id === "flyer-letter") return ["Flyers", "Print"];
  if (["postcard", "business-card", "poster"].includes(id)) return ["Print"];
  if (doc?.size?.unit === "in" || doc?.size?.unit === "mm") return ["Print"];
  // An old editor flyer is US letter at 96 pixels an inch.
  const w = doc?.size?.width, h = doc?.size?.height;
  if ((w === 816 && h === 1056) || (w === 1056 && h === 816)) return ["Flyers", "Print"];
  if (id === "presentation") return [];
  return ["Posts"];
}

/** Words in a template's name or tags that put it under Holidays or Promotions too. */
export function categoriesOfWords(text: string): string[] {
  const t = text.toLowerCase();
  const out: string[] = [];
  if (/holiday|christmas|thanksgiving|halloween|easter|new year|valentine|hanukkah|july 4|independence|memorial|labor day|season'?s greetings/.test(t)) out.push("Holidays");
  if (/promo|sale|offer|discount|deal|coupon|% off|special|booking|free /.test(t)) out.push("Promotions");
  if (/flyer/.test(t)) out.push("Flyers");
  if (/story/.test(t)) out.push("Stories");
  return out;
}

const unique = (xs: string[]) => [...new Set(xs)];

/** The size a template is, in words ("Square post, 1080 x 1080"). */
export function sizeLabel(site: DesignSite, mode: ModeId): string {
  const s = site.pages[0]?.size;
  if (!s) return "";
  const m = matchSize(mode, s);
  return m ? `${m.label}, ${sizeText(s)}` : `Custom, ${sizeText(s)}`;
}

/** The card's picture box (TemplateLibrary's 4 : 3), in the iframe's own pixels. */
const BOX_W = 640;
const BOX_H = 480;

/**
 * A canvas template's picture: the design itself, drawn by the design engine
 * in the business's Brand kit (no bleed), fitted whole into the card and
 * centered. Never a color swatch (Brandon, 2 Nov 2026).
 */
export function canvasPreview(site: DesignSite, kit?: BrandKit): TemplatePreview {
  const doc = site.pages[0];
  if (!doc) return { width: BOX_W, html: "", css: "" };
  const c = compileCanvas({ ...doc, theme: site.theme ?? doc.theme }, { kit, withBleed: false });
  const pad = 20;
  const k = Math.min((BOX_W - pad * 2) / Math.max(1, c.width), (BOX_H - pad * 2) / Math.max(1, c.height));
  const w = Math.max(1, Math.round(c.width * k));
  const h = Math.max(1, Math.round(c.height * k));
  const svg = c.svg.replace(/^<svg /, `<svg style="width:${w}px;height:${h}px;display:block;box-shadow:0 2px 10px rgba(11,28,36,.18)" `);
  return {
    width: BOX_W,
    css: `body{background:#F2F6F9}.b{width:${BOX_W}px;height:${BOX_H}px;display:flex;align-items:center;justify-content:center}`,
    html: `<div class="b">${svg}</div>`,
  };
}

/** The greyed page a header or footer template is drawn on, so its picture reads as the top (or bottom) of a page. */
function stubPage(kind: "header" | "footer"): Section[] {
  const w = (id: string, type: string, content: Record<string, unknown>, options?: Record<string, string | number | boolean>) => ({ id: `pv-${kind}-${id}`, type, content: content as WidgetNode["content"], ...(options ? { options } : {}) });
  const sec = (id: string, widgets: WidgetNode[]): Section => ({ id: `pv-${kind}-${id}`, columns: [{ id: `pv-${kind}-${id}-c1`, widgets }] });
  return [
    sec("s1", [w("h", "heading", { text: "Your page" }, { level: "h1" }), w("t", "text", { body: "<p>What your page says goes here, under your header and above your footer.</p>" }), w("b", "button", { label: "A button", link: { href: "#" } })]),
    sec("s2", [w("t2", "text", { body: "<p>More of your page.</p>" })]),
  ];
}

/**
 * A page template's picture: the page as Website Studio publishes it, in the
 * business's Brand kit, with the business's name (its Site logo and title).
 * A header or footer is drawn on a greyed page, the band above (or below) it
 * (6 Nov 2026, found clicking: a header alone was a thin band at the top of a
 * white 1280 x 960 picture, so the card looked blank, and its logo read the
 * template's name).
 */
export function pagePreview(site: DesignSite, kit?: BrandKit, kind: StudioKind = "page"): TemplatePreview {
  const doc = site.pages[0];
  if (!doc) return { width: 1280, html: "" };
  const around = kind === "header" ? { after: stubPage("header") } : kind === "footer" ? { before: stubPage("footer") } : undefined;
  return { width: 1280, html: previewHtml(compilePage({ ...doc, theme: site.theme ?? doc.theme }, { kit, site: { ...site, header: [], footer: [], parts: [] }, ...(around ? { around } : {}) })) };
}

/**
 * An email or newsletter template's picture: the email exactly as inboxes get
 * it (design/email/compileEmail.ts), in the business's Brand kit.
 */
export function emailPreview(site: DesignSite, kit?: BrandKit): TemplatePreview {
  const doc = site.pages[0];
  if (!doc) return { width: 680, html: "" };
  const c = compileEmail({ ...doc, theme: site.theme ?? doc.theme }, { kit, businessName: site.name });
  // The card shows the email as it is designed: an inbox's dark mode never repaints a template's picture.
  return { width: 680, html: c.html.replace(/@media\s*\(prefers-color-scheme:\s*dark\)/gi, "@media not all") };
}

/** A document template's picture: the printed page (Documents mode), merge fields blank. */
export function documentPreview(site: DesignSite, kit?: BrandKit): TemplatePreview {
  const doc = site.pages[0];
  if (!doc) return { width: 900, html: "" };
  return { width: 900, html: previewHtml(compilePage({ ...doc, theme: site.theme ?? doc.theme }, { kit })) };
}

/** A template's picture, whichever studio it belongs to. */
export function templatePreview(site: DesignSite, kind: StudioKind, kit?: BrandKit): TemplatePreview {
  if (kind === "email" || kind === "newsletter") return emailPreview(site, kit);
  if (kind === "document") return documentPreview(site, kit);
  if (kind === "landing") return pagePreview(site, kit, "page");
  if (isWebKind(kind)) return pagePreview(site, kit, kind);
  return canvasPreview(site, kit);
}

/** The empty card, first and top left (D-153), in the studio's words. */
export function studioBlankEntry(kind: StudioKind): TemplateEntry {
  const what = kind === "canvas" ? "canvas" : kind === "media" ? "media" : kind;
  const web: Partial<Record<StudioKind, [string, string]>> = {
    page: ["Start from an empty page", "An empty page with your header and footer. You add every section yourself."],
    post: ["Start from an empty post", "Your post's title, date and picture, and nothing under them yet. You add every section yourself."],
    header: ["Start from an empty header", "An empty header band. You add your logo, menu and buttons yourself."],
    footer: ["Start from an empty footer", "An empty footer band. You add your details and links yourself."],
  };
  const studio = studioOfKind(kind);
  const own = web[kind] ?? (studio ? [STUDIOS[studio].start.blankTitle, STUDIOS[studio].start.blankUse] as [string, string] : undefined);
  return blankEntry({
    title: own ? own[0] : kind === "canvas" ? "Blank canvas" : "Blank media",
    purpose: own ? "Empty" : "Blank",
    useCase: own
      ? own[1]
      : `An empty ${what} in your brand. You pick the size next, and add everything yourself.`,
    bestFor: "Anyone who already knows what they want to make.",
  });
}

/** The picker's cards: the blank card, then every template with its real picture. */
export function studioEntries(list: StudioTemplate[], kind: StudioKind, kit?: BrandKit, o: { blank?: boolean } = {}): TemplateEntry[] {
  const mode: ModeId = modeOfKind(kind);
  const sized = mode === "designhub" || mode === "logo";
  const out: TemplateEntry[] = o.blank === false ? [] : [studioBlankEntry(kind)];
  for (const t of list) {
    const cats = unique(t.categories);
    let size = "";
    try { size = sized ? sizeLabel(t.site(), mode) : ""; } catch { size = ""; }
    out.push({
      id: t.id,
      title: t.name,
      purpose: t.source === "yours" ? "Your template" : (cats[0] ?? (sized ? "Template" : kind[0].toUpperCase() + kind.slice(1))),
      categories: cats,
      source: t.source,
      businessTypes: [ANY_BUSINESS],
      tags: [t.name, ...cats, size],
      useCase: size ? `${t.useCase} ${size}.` : t.useCase,
      bestFor: t.bestFor,
      note: t.note,
      preview: () => templatePreview(t.site(), kind, kit),
    });
  }
  return out;
}

/**
 * What the studio itself says while its start window is open. The window is its own dialog on top, so the studio's
 * dialog (Back and the title) held nothing a reader of that dialog could see (Codex nov r2: "only its title and Back").
 * It now carries the way in: how many of IA's templates and of your own, and where earlier wording is kept.
 */
export function startPanelWords(list: Pick<StudioTemplate, "source">[]): { heading: string; lines: string[] } {
  const mine = list.filter((t) => t.source === "yours").length;
  const ours = list.length - mine;
  return {
    heading: "Start your document",
    lines: [
      `${ours} ready-made ${ours === 1 ? "template" : "templates"} and ${mine} of your own, in the window on top. Your templates is the second tab.`,
      "Each of your own keeps its earlier wording: pick it, then press Versions to see or put back an earlier one.",
    ],
  };
}

/** Is this the blank card's id? */
export const isBlankPick = (id: string) => id === BLANK_TEMPLATE_ID;

/**
 * "Use this template": a NEW design from it, under the template's name. The
 * template is copied, never opened in place, so it never changes.
 */
export function newFromTemplate(t: StudioTemplate, name?: string): DesignSite {
  return fromTemplate(t.site(), (name ?? t.name).trim() || t.name);
}

/* ── where the templates come from ─────────────────────────────────────── */

/** A template row as LUMEN lists it (/api/v1/my-brand/templates or /api/v1/design-templates). */
export interface TemplateRowLike {
  template_id: string;
  name: string;
  kind: string;
  canvas: unknown;
  tags?: string[] | null;
  is_system?: boolean;
  format?: string;
}

const fromIa = (t: IaTemplate, business: string): StudioTemplate => ({
  id: t.id, name: t.name, source: "ia", categories: t.categories, useCase: t.useCase, bestFor: t.bestFor, site: () => t.site(business),
});

/** Kinds that are not Canvas Studio's (Media Studio's logos, Website and Documents section templates). */
const NOT_CANVAS = new Set(["design-logo", "design-website", "design-document"]);

/** One account row as a template, or null when it holds no drawing this studio can open. */
function fromRow(r: TemplateRowLike, kind: StudioKind, business: string): StudioTemplate | null {
  let site: DesignSite | null = null;
  if (isDesignBuilderRow(r)) site = siteOfRow(r);
  else if (r.canvas && typeof r.canvas === "object") {
    try { site = sceneToSite(r.canvas as CanvasDoc, { id: `tpl-${r.template_id}`, title: r.name, business }).site; } catch { site = null; }
  }
  if (!site) return null;
  const s = site;
  const cats = unique([...categoriesOfSite(s, kind), ...(kind === "canvas" ? categoriesOfWords(`${r.name} ${(r.tags ?? []).join(" ")} ${r.kind}`) : [])])
    .filter((c) => categoriesFor(kind).includes(c));
  const yours = !r.is_system;
  return {
    id: `row-${r.template_id}`,
    name: r.name || "Template",
    source: yours ? "yours" : "ia",
    categories: cats,
    useCase: yours ? "A template saved by your business with Save as template." : "One of our starter templates, already in your brand.",
    bestFor: yours ? "Anything your business makes again and again." : "A quick start in your colors, fonts and logo.",
    site: () => s,
    rowId: r.template_id,
    store: isDesignBuilderRow(r) ? "design" : "studio",
  };
}

/** Canvas Studio: our templates, the starter rows on the account, and the business's own (not logos). */
export function canvasStudioTemplates(rows: TemplateRowLike[], business: string): StudioTemplate[] {
  const out = IA_CANVAS_TEMPLATES.map((t) => fromIa(t, business));
  for (const r of rows) {
    if (NOT_CANVAS.has(r.kind)) continue;
    const t = fromRow(r, "canvas", business);
    if (t) out.push(t);
  }
  return out;
}

/** Media Studio: logo starters made from the business name, an icon, a banner, and the business's own logo templates. */
export function mediaStudioTemplates(rows: TemplateRowLike[], business: string): StudioTemplate[] {
  const out = iaMediaTemplates().map((t) => fromIa(t, business));
  for (const r of rows) {
    if (r.kind !== "design-logo") continue;
    const t = fromRow(r, "media", business);
    if (t) out.push(t);
  }
  return out;
}

/** Website Studio's page templates: given as sites (our sample page, the page's templates, the account's section templates). */
export function pageStudioTemplates(list: { id: string; name: string; site: DesignSite; yours?: boolean; rowId?: string }[]): StudioTemplate[] {
  return list.map((t) => ({
    id: t.id, name: t.name, source: t.yours ? "yours" : "ia", categories: [],
    useCase: t.yours ? "A template saved by your business with Save as template." : "A page laid out in your brand: change the words and pictures.",
    bestFor: t.yours ? "Pages your website has more than one of." : "A page you want started for you.",
    site: () => t.site, rowId: t.rowId, store: t.rowId ? "design" : undefined,
  }));
}

/* ── Website Studio's starts: pages, posts, headers, footers (6 Nov 2026) ── */

/** What a business template was kept for (its page's ext.templateFor); an older one is a page template. */
export function templateForOf(site: DesignSite): "page" | "post" | "header" | "footer" {
  const v = (site.pages[0]?.ext as { templateFor?: string } | undefined)?.templateFor;
  return v === "post" || v === "header" || v === "footer" ? v : "page";
}

/**
 * The picker's list for a website kind: ours (design/samples/siteStarts.ts,
 * built from the business's details) and the business's own templates kept
 * on the account (LUMEN /api/v1/design-templates, kind design-website), each
 * only under the kind it was kept for: a header template never shows among
 * page templates (mockup screens 3 and 8).
 */
export function webStudioTemplates(kind: "page" | "post" | "header" | "footer", ctx: StartContext, base: Pick<DesignSite, "theme" | "name"> | null, rows: { id: string; name: string; site: DesignSite }[] = []): StudioTemplate[] {
  const out: StudioTemplate[] = startsFor(kind).map((st) => ({
    id: st.id, name: st.name, source: "ia", categories: st.categories, useCase: st.useCase, bestFor: st.bestFor,
    site: () => startSite(base, st, ctx),
  }));
  for (const r of rows) {
    if (templateForOf(r.site) !== kind) continue;
    out.push({
      id: `acct-${r.id}`, name: r.name || "Template", source: "yours", categories: [],
      useCase: "A template saved by your business with Save as template.",
      bestFor: kind === "page" ? "Pages your website has more than one of." : "Anything your business makes again and again.",
      site: () => r.site, rowId: r.id, store: "design",
    });
  }
  return out;
}
