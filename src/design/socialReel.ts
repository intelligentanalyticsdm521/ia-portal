/**
 * design/socialReel.ts — a social draft's reel or post picture, made from OUR reel templates
 * (design/samples/reelTemplates.ts) by code (IDA runs your social media, approved by Brandon 16 Nov 2026,
 * questions 5 and 6: "Make reels and post pictures from the business's Canvas Studio templates and brand
 * kit by code"; since 20 Nov 2026 the render counts as part of the same IDA job, Brandon's decision 1; memory feedback_ai_writes_content_code_converts).
 *
 * IDA (the model) writes only the WORDS of each screen. This file picks the nearest of the six reel
 * templates, puts the words into the template's own widgets (its layout, its moves, its page moves, its
 * brand tokens), and closes on the template's own last page with the business's web address and call to
 * action from its plan (no call to action is made up: without one the button is left off). The pages are
 * then drawn and encoded by Canvas Studio's own code (design/ui/videoExport.ts makeVideo for the MP4,
 * design/ui/exporters.ts rasterize for a post's PNG), in the editor or in the server's headless page
 * (src/render/socialRender.ts).
 *
 * Pure: no DOM, no random ids, no model.
 */
import type { DesignDoc, DesignSite, WidgetNode } from "./schema";
import { REEL_TEMPLATES } from "./samples/reelTemplates";

export type ReelTemplateId = "ia-reel-big-number" | "ia-reel-before-after" | "ia-reel-three-steps" | "ia-reel-checklist" | "ia-reel-quote" | "ia-reel-chart";

/** The template names a plan may use (its Reels section), to our ids. */
const NAMED: ReadonlyArray<[RegExp, ReelTemplateId]> = [
  [/big number|number|count/i, "ia-reel-big-number"],
  [/3 steps|three steps|steps|arrow/i, "ia-reel-three-steps"],
  [/checklist|ticks|check/i, "ia-reel-checklist"],
  [/quote|statement|big statement/i, "ia-reel-quote"],
];

export interface ReelEnd { cta?: string | null; site?: string | null; line?: string | null }
export interface SocialReelJob { screens: string[]; end?: ReelEnd; business?: string; template?: string | null; seconds?: number; portrait?: boolean }

/** A screen's parts when it is a short list ("Capture > Follow up > Track", "Fast pages. Clear words. A button."). PURE. */
export function partsOf(screen: string): { parts: string[]; arrows: boolean } {
  const s = String(screen || "").trim();
  if (/\s>\s|→/.test(s)) return { parts: s.split(/\s*(?:>|→)\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 4), arrows: true };
  const sentences = s.split(/(?<=\.)\s+/).map((x) => x.replace(/\.$/, "").trim()).filter(Boolean);
  if (sentences.length >= 3 && sentences.every((x) => x.split(/\s+/).length <= 6)) return { parts: sentences.slice(0, 4), arrows: false };
  return { parts: [], arrows: false };
}

/**
 * Which template the words fit (code, never a model): the plan's own name first, else a list with arrows ->
 * 3 steps, a list of short sentences -> checklist, a screen that leads with a number -> one big number,
 * anything else -> the statement (quote card) layout. PURE.
 */
export function pickReelTemplate(screens: readonly string[], named?: string | null): ReelTemplateId {
  if (named) for (const [re, id] of NAMED) if (re.test(named)) return id;
  if (screens.some((s) => partsOf(s).arrows)) return "ia-reel-three-steps";
  if (screens.some((s) => partsOf(s).parts.length >= 3)) return "ia-reel-checklist";
  if (screens.some((s) => /^\s*[$]?\d[\d,.%]*\b/.test(s))) return "ia-reel-big-number";
  return "ia-reel-quote";
}

const textOf = (w: WidgetNode) => w.type === "heading" ? "heading" : w.type === "text" ? "text" : w.type === "button" ? "button" : null;
function withWords(w: WidgetNode, words: string): WidgetNode {
  if (w.type === "heading") return { ...w, content: { ...(w.content || {}), text: words } };
  if (w.type === "text") return { ...w, content: { ...(w.content || {}), body: `<p>${escapeHtml(words)}</p>` } };
  if (w.type === "button") return { ...w, content: { ...(w.content || {}), label: words } };
  return w;
}
function escapeHtml(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
const widgetsOf = (d: DesignDoc) => d.sections[0]?.columns[0]?.widgets || [];
function withWidgets(d: DesignDoc, widgets: WidgetNode[], idSuffix: string, seconds: number, move?: string): DesignDoc {
  const s0 = d.sections[0];
  const motion = { ...((d.ext as { motion?: Record<string, unknown> } | undefined)?.motion || {}), seconds, ...(move ? { move } : {}) };
  return {
    ...d, id: `${d.id}${idSuffix}`, ext: { ...(d.ext || {}), motion },
    sections: [{ ...s0, id: `${s0.id}${idSuffix}`, columns: [{ ...s0.columns[0], id: `${s0.columns[0].id}${idSuffix}`, widgets: widgets.map((w) => ({ ...w, id: `${w.id}${idSuffix}` })) }] }],
  };
}

/** A statement page: the page's first heading takes the words, the rest of its words are left off. */
function statementPage(page: DesignDoc, words: string, i: number, seconds: number, move?: string): DesignDoc {
  let used = false;
  const ws = widgetsOf(page).flatMap((w) => {
    const k = textOf(w);
    if (k === "heading" && !used) { used = true; return [withWords(w, words)]; }
    if (k) return [];
    return [w];
  });
  return withWidgets(page, ws, `-s${i}`, seconds, move);
}

/** A list page (3 steps or checklist): the template's own rows take the parts; rows past the parts are left off. */
function listPage(page: DesignDoc, title: string | null, parts: string[], i: number, seconds: number, move?: string): DesignDoc {
  // The row a widget belongs to, from its id (rts-c1, rts-n1, rts-s1, rck-i1, rck-w1); a title (rck-t2) has none.
  const rowOf = (w: WidgetNode) => { const m = /-(?:s|w|c|n|i)(\d)$/.exec(w.id); return m ? Number(m[1]) : null; };
  const ws = widgetsOf(page).flatMap((w) => {
    const n = rowOf(w);
    if (textOf(w) === "heading" && !/-n\d$|^rts-n/.test(w.id) && n == null) return title ? [withWords(w, title)] : [];
    if (n == null) return [w];
    if (n > parts.length) return [];
    if (textOf(w) === "text") return [withWords(w, parts[n - 1])];
    return [w];
  });
  return withWidgets(page, ws, `-s${i}`, seconds, move);
}

/** The template's own last page: the web address as its line, the plan's call to action (or none), the logo. */
function closingPage(page: DesignDoc, end: ReelEnd, business: string, seconds: number): DesignDoc {
  const line = (end.line || end.site || business || "").trim();
  const ws = widgetsOf(page).flatMap((w) => {
    if (w.type === "heading") return line ? [fitLine(withWords(w, line), line)] : [];
    if (w.type === "button") return end.cta ? [withWords(w, end.cta)] : [];
    return [w];
  });
  return withWidgets(page, ws, "-end", seconds);
}

/**
 * A one-line heading (a web address does not wrap) sized to fit its box: about 0.56 em a letter, never larger
 * than the template's own size (16 Nov 2026 render check: "intelligentanalyticsdm.com" at 92 ran off the reel). PURE.
 */
export function fitLine(w: WidgetNode, line: string): WidgetNode {
  const base = (w.style?.base || {}) as Record<string, unknown>;
  const size = Number(base.fontSize) || 92;
  const width = w.frame?.w || 900;
  const fits = Math.floor(width / (Math.max(1, line.length) * 0.56));
  if (/\s/.test(line) || fits >= size) return w;
  return { ...w, style: { ...(w.style || {}), base: { ...base, fontSize: Math.max(40, fits) } } };
}

/** How long each screen shows: a list page (its rows arrive one by one) twice a statement's. PURE. */
export function screenSeconds(kinds: ReadonlyArray<"list" | "statement">, total: number, endSeconds: number): number[] {
  const w = kinds.map((k) => (k === "list" ? 2 : 1));
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const out = w.map((x) => Math.max(1.5, Math.round(((total - endSeconds) * x / sum) * 10) / 10));
  // The last screen takes the rounding, so the reel is exactly `total` long (question 6: 10 seconds).
  if (out.length) out[out.length - 1] = Math.max(1.5, Math.round((total - endSeconds - out.slice(0, -1).reduce((a, b) => a + b, 0)) * 10) / 10);
  return out;
}

/**
 * The reel's pages: one per screen of words in the chosen template's own layout, then its closing page.
 * The whole reel is `seconds` long (question 6: 10): the closing page 2.5 s, the rest shared. PURE.
 */
export function socialReelPages(job: SocialReelJob): { pages: DesignDoc[]; template: ReelTemplateId; site: DesignSite } {
  const screens = (job.screens || []).map((s) => String(s || "").trim()).filter(Boolean).slice(0, 5);
  const template = pickReelTemplate(screens, job.template);
  const tpl = REEL_TEMPLATES.find((t) => t.id === template)!;
  const site = tpl.site(job.business || "") as DesignSite;
  const [intro, middle] = site.pages;
  const last = site.pages[site.pages.length - 1];
  const total = Math.max(5, Math.min(60, Number(job.seconds) || 10));
  const endSeconds = 2.5;
  const listy = template === "ia-reel-three-steps" || template === "ia-reel-checklist";
  const kinds = screens.map((s) => (listy && partsOf(s).parts.length >= 3 ? "list" as const : "statement" as const));
  const secs = screenSeconds(kinds, total, endSeconds);
  const moves = ["slide", "dissolve", "slide", "dissolve", "slide"];
  // The hook is on the brand color (the template's own first page); the points after it on the template's
  // words page (the quote card's), so the screens alternate as the six reels do.
  const hookPage = template === "ia-reel-quote" ? REEL_TEMPLATES.find((t) => t.id === "ia-reel-big-number")!.site(job.business || "").pages[0] as DesignDoc : intro;
  const pages: DesignDoc[] = screens.map((s, i) => {
    const { parts } = partsOf(s);
    const move = i === 0 ? undefined : moves[i];
    const each = secs[i];
    if (kinds[i] === "list") return listPage(middle, null, parts, i, each, move);
    if (template === "ia-reel-big-number") {
      const m = /^\s*([$]?\d[\d,.%]*)\s*(.*)$/.exec(s);
      if (m) {
        const ws = widgetsOf(middle).map((w) => (w.type === "heading" ? withWords(w, m[1]) : w.type === "text" ? withWords(w, m[2] || "") : w));
        return withWidgets(middle, ws, `-s${i}`, each, move);
      }
    }
    // The statement: the hook on the brand color; the points on the quote card's words page (or the intro).
    return statementPage(i === 0 ? hookPage : template === "ia-reel-quote" ? middle : intro, s, i, each, move);
  });
  return { pages: [...pages, closingPage(last, job.end || {}, job.business || "", endSeconds)], template, site };
}

/**
 * A still post (1080 x 1080, or 1080 x 1350 portrait): the statement page with the words, one page.
 * Drawn by the canvas compiler and rasterized like the PNG download. PURE.
 */
export function socialPostPage(job: SocialReelJob): { page: DesignDoc; template: ReelTemplateId } {
  const words = (job.screens || []).map((s) => String(s || "").trim()).filter(Boolean)[0] || job.end?.line || job.business || "";
  // The big number reel's first page: the words on the brand color, and under them the line the plan gives
  // (the series and the business, e.g. "SEO series 1 of 4 · Intelligent Analytics"), else the web address.
  const tpl = REEL_TEMPLATES.find((t) => t.id === "ia-reel-big-number")!;
  const site = tpl.site(job.business || "") as DesignSite;
  const first = site.pages[0];
  const label = (job.end?.line || [job.business, job.end?.site].filter(Boolean).join(" · ")).trim();
  // Laid out at the post's own size (square, or portrait 1080 x 1350), not a story page shrunk into it.
  const height = job.portrait ? 1350 : 1080;
  const size = Math.max(56, Math.min(92, Math.round(1500 / Math.sqrt(Math.max(20, words.length)))));
  let headed = false;
  const ws = widgetsOf(first).flatMap((w) => {
    if (w.type === "heading" && !headed) {
      headed = true;
      const h = withWords(w, words);
      return [{ ...h, style: { ...(h.style || {}), base: { ...((h.style?.base || {}) as Record<string, unknown>), fontSize: size } }, frame: { ...h.frame!, x: 90, y: Math.round(height * 0.24), w: 900, h: Math.round(height * 0.46) } }];
    }
    if (w.type === "text") {
      if (!label) return [];
      const t = withWords(w, label);
      return [{ ...t, style: { ...(t.style || {}), base: { ...((t.style?.base || {}) as Record<string, unknown>), fontSize: 36 } }, frame: { ...t.frame!, x: 90, y: Math.round(height * 0.76), w: 900, h: 70 } }];
    }
    return [w];
  });
  const page = withWidgets(first, ws, "-post", 3);
  return { page: { ...page, size: { name: job.portrait ? "portrait" : "square", width: 1080, height, unit: "px" } }, template: "ia-reel-big-number" };
}
