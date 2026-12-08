/**
 * design/compile.ts — THE compiler: our document → clean semantic HTML, one
 * small CSS file, near-zero JS.
 *
 *   · HTML: landmarks (header, main, footer, nav), one element per widget
 *     wherever the widget allows, no builder wrappers.
 *   · CSS: base + brand/theme variables + the CSS of the widget types THIS
 *     page uses + one rule per styled element. The part the first screen needs
 *     is inlined in <head>; the rest is one hashed file linked at the end of
 *     <body>, so it never blocks the first paint.
 *   · JS: only interactive widgets (menu, form, tabs) contribute, once each,
 *     as one hashed deferred file. A page without them ships none.
 *   · Deterministic: same input → same bytes. No clock, no random; asset
 *     names are content hashes.
 *
 * The builder preview runs this with `annotate: true`, which only adds
 * data-ds-id attributes so a click on the canvas can find the widget. Strip
 * them and the preview IS the published page (the determinism test checks).
 */
import { NEUTRAL_BRAND_KIT, type BrandKit } from "../lib/brandKit";
import { attrs, byteLength, esc, hash8, minCss, minJs } from "./html";
import { pictureHtml } from "./images";
import { MAX_BOX_DEPTH, type Column, type DesignDoc, type DesignSite, type Section, type StyleSet, type ThemeRef, type WidgetNode } from "./schema";
import { ambientCss, AMBIENT_KEYFRAMES, AURORA_HTML, SPIN_CLASS, type AmbientHost, animationCss, declarations, flexDeclarations, hideOnCss, hoverCss, KEYFRAMES, MQ_PHONE, MQ_TABLET, rulesFor, tokenCss, cssColor } from "./tokens";
import { WIDGETS } from "./widgets";
import { fillTocs } from "./widgets/ported";
import { webFontLink, webFontsUsed } from "./fonts";
import { settingsOf, siteBrandKit, siteRootCss, siteTailCss } from "./siteSettings";
import { siteIconFiles, siteIconHead, siteIconOf, siteIconPreviewHead, type SiteFile, type SiteIcon } from "./siteIcon";
import { fill } from "../builder/merge";
import type { HeaderFacts, RenderCtx } from "./widgets/types";
import { headerFactsOf } from "./widgets/site";
import { regionsFor, type PartSettings } from "./siteParts";
import { jsonLdScript, llmsTxt, mergeFaq, pageGraph, updatedLine } from "./searchData";

export interface CompileOptions {
  kit?: BrandKit;
  site?: DesignSite;
  /** Preview only: data-ds-id on every section, column and widget. */
  annotate?: boolean;
  /** This page's address on the site ("/", "/about/"). */
  pagePath?: string;
  formAction?: string;
  /** How many of the page's own sections count as the first screen (default 1). */
  foldSections?: number;
  /** Merge values ({{customer.name}} → "Hope Ministries"); filled into every content string. */
  data?: Record<string, unknown>;
  /** Handed to the mode's own widgets (see RenderCtx.extras). */
  extras?: Record<string, unknown>;
  /**
   * Website Studio on a page (6 Nov 2026): the page's header and footer are
   * drawn as published but cannot be picked (they are shared; Edit header
   * opens them), and greyed.
   */
  lockRegions?: boolean;
  /**
   * Website Studio on a header or footer: the rest of a page drawn around it,
   * greyed and not pickable (a header sits above `after`; a footer below `before`).
   */
  around?: { before?: Section[]; after?: Section[] };
  /**
   * The business's Brand kit icon (the "icon" version of its logo, drawn at the Site icon sizes):
   * a website's pages carry it when the site has no Site icon of its own (design/siteIcon.ts).
   */
  brandIcon?: SiteIcon | null;
  /** The day the dated line shows ("2026-11-16"; This page > Page > Show when this page was last updated). Default today (UTC). */
  today?: string;
}

export interface CompileNote {
  kind: string;
  detail: string;
}

export interface PageWeight {
  htmlBytes: number;
  criticalCssBytes: number;
  cssFileBytes: number;
  jsBytes: number;
  /** HTML + inline CSS + CSS file + JS. Pictures are counted separately. */
  totalBytes: number;
  /** Requests before pictures: the page, the CSS file, the JS file. */
  requests: number;
  images: number;
}

export interface CompiledPage {
  path: string;
  html: string;
  criticalCss: string;
  css: string;
  cssFile: string | null;
  js: string;
  jsFile: string | null;
  types: string[];
  unknown: string[];
  notes: CompileNote[];
  weight: PageWeight;
  /** The Site icon's <head> links, and the same with the pictures inline (previewHtml). Only when the page has an icon. */
  iconHead?: string;
  iconPreviewHead?: string;
}

/**
 * A printed document: the page size and margins for print, a sheet of paper
 * on screen, tighter section spacing, and page breaks where the author asked.
 */
export function documentCss(doc: DesignDoc): string {
  const size = doc.size ?? { width: 8.5, height: 11, unit: "in" as const, margin: 0.75 };
  const u = size.unit;
  const m = size.margin ?? (u === "in" ? 0.75 : u === "mm" ? 19 : 72);
  const toPx = (v: number) => (u === "in" ? v * 96 : u === "mm" ? (v * 96) / 25.4 : v);
  // Page furniture (parity spec item 18): the printed page's own margin boxes, so they repeat on every page.
  const cssStr = (s: string) => `"${s.replace(/[\\"]/g, "\\$&").replace(/[\r\n]+/g, " ").slice(0, 200)}"`;
  const pr = doc.print ?? {};
  const boxes = [
    pr.header ? `@top-center{content:${cssStr(pr.header)};font-size:9pt;color:#555}` : "",
    pr.footer ? `@bottom-left{content:${cssStr(pr.footer)};font-size:9pt;color:#555}` : "",
    pr.pageNumbers ? `@bottom-right{content:"Page " counter(page) " of " counter(pages);font-size:9pt;color:#555}` : "",
  ].join("");
  return minCss(`
@page{size:${size.width}${u} ${size.height}${u};margin:${m}${u}${boxes}}
body{font-size:13.5px}
.ds-s{padding:18px 0}
:where(header,footer,nav).ds-s{padding-top:1rem;padding-bottom:1rem}
main{max-width:${Math.round(toPx(size.width - 2 * m))}px;margin:0 auto}
.ds-in{max-width:none;gap:1.25rem}
.ds-pbb{break-before:page}
:where(main) .ds-h{color:var(--ds-action)}
.ds-eyebrow{grid-column:1/-1;margin:0;font-size:.72rem;letter-spacing:.12em;font-weight:700;text-transform:uppercase;color:var(--ds-action)}
.ds-internal{outline:2px dashed #f59e0b;outline-offset:-2px}
@media screen{html{background:#e5e7eb}body{max-width:${Math.round(toPx(size.width))}px;margin:24px auto;padding:${Math.round(toPx(m))}px;box-shadow:0 4px 24px rgba(0,0,0,.12)}}
@media print{body{margin:0;padding:0;box-shadow:none}.ds-skip{display:none}}
`);
}

// The header/footer/nav band rule is :where()-wrapped (specificity 0,1,0, the
// same as a section's own .d-<id> rule, which comes later): typed as
// header.ds-s it out-ranked every header and footer section's own padding on
// every published site (DEFECT 11 Nov 2026, getida.ai's footer: 88 px set,
// 16 px published). documentCss repeats it after its .ds-s rule so printed
// documents keep the same bands.
export const BASE_CSS = minCss(`
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;font-family:var(--ds-font-body);color:var(--ds-text);background:var(--ds-bg);line-height:1.55;-webkit-font-smoothing:antialiased}
img,svg,video,iframe{max-width:100%}
a{color:var(--ds-action)}
p{margin:0 0 1em}
.ds-skip{position:absolute;left:-9999px;top:0}
.ds-skip:focus{left:1rem;top:1rem;z-index:99;background:var(--ds-bg);color:var(--ds-text);padding:.5rem 1rem}
.ds-s{position:relative;padding:clamp(2.5rem,6vw,5rem) 1.25rem}
:where(header,footer,nav).ds-s{padding-top:1rem;padding-bottom:1rem}
header.ds-s{z-index:20}
.ds-in{position:relative;z-index:1;display:grid;gap:2rem;max-width:var(--ds-content,1200px);margin:0 auto;align-items:start}
.ds-full>.ds-in{max-width:none}
.ds-narrow>.ds-in{max-width:760px}
.ds-col{display:flex;flex-direction:column;gap:1rem;min-width:0}
.ds-col.ds-row{flex-direction:row;flex-wrap:wrap;align-items:center}
.ds-bg{position:absolute;inset:0;z-index:0;overflow:hidden}
.ds-bg img{width:100%;height:100%;object-fit:cover;border-radius:0}
.ds-ov{position:absolute;inset:0}
.ds-ic{flex:none;vertical-align:middle}
`);

const JUSTIFY: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
const ALIGN_X: Record<string, string> = { left: "flex-start", center: "center", right: "flex-end" };

interface Collected {
  fold: boolean;
  base: string;
  tablet: string;
  phone: string;
  anim: string;
  keyframe: string;
  /** The ambient effect's keyframes (tokens.ts AMBIENT_KEYFRAMES), or "". */
  ambientKeyframe?: string;
  /** A hover look's shared CSS (tokens.ts AMBIENT_KEYFRAMES "hv-spin": the Spinning gradient border), or "". */
  hoverKeyframe?: string;
  /** Hide on desktop / tablet / phone bands (their own media queries). */
  raw: string;
}

/** The preview's annotation; Structure's eye adds data-ds-hidden (the editor hides it; the page never has it). */
function annotateAttr(on: boolean | undefined, id: string, hidden?: boolean): string {
  return on ? ` data-ds-id="${esc(id)}"${hidden ? " data-ds-hidden" : ""}` : "";
}

function hasLook(s: StyleSet | undefined): boolean {
  if (!s) return false;
  return !!(s.base && Object.keys(s.base).length) || !!(s.tablet && Object.keys(s.tablet).length)
    || !!(s.phone && Object.keys(s.phone).length) || !!s.animation || !!s.ambient
    || !!(s.hover && Object.keys(s.hover).length) || !!s.hoverAnimation || !!s.hoverSpin
    || !!(s.hideOn && (s.hideOn.desktop || s.hideOn.tablet || s.hideOn.phone))
    || !!(s.parts && Object.values(s.parts).some((p) => p && Object.keys(p).length));
}

/** An author's CSS id: letters, digits, dashes and underscores, starting with a letter. */
export function cleanCssId(v: string | undefined): string {
  const s = String(v ?? "").trim();
  return /^[A-Za-z][\w-]{0,63}$/.test(s) ? s : "";
}

function cleanClasses(c: string | undefined): string {
  return String(c ?? "").split(/\s+/).filter((x) => /^[A-Za-z_][\w-]{0,40}$/.test(x)).join(" ");
}

/**
 * Section > Layout > On a phone > "Keep them in one row" (G15, 12 Nov 2026): the first and last
 * columns as wide as what they hold, the ones between share the rest (a header's logo, menu, button).
 */
function phoneFit(n: number): string {
  return n === 2 ? "minmax(0,1fr) auto" : `auto${" minmax(0,1fr)".repeat(n - 2)} auto`;
}

/** Column templates for a section's grid, or "" for the one-column default. */
function gridTemplate(s: Section): { desk: string; tablet: string; phone: string } {
  const n = s.columns.length;
  if (s.perRow && s.perRow > 0) {
    const per = Math.min(12, Math.round(s.perRow));
    const tab = Math.min(per, 2);
    const ph = Math.max(1, Math.min(4, Math.round(s.perRowPhone ?? 1)));
    return {
      desk: per > 1 ? `repeat(${per},minmax(0,1fr))` : "",
      tablet: per > 2 ? `repeat(${tab},minmax(0,1fr))` : "",
      phone: s.phoneLayout === "fit" && n > 1 ? phoneFit(n) : per > 1 ? (ph > 1 ? `repeat(${ph},minmax(0,1fr))` : "1fr") : "",
    };
  }
  if (n <= 1) return { desk: "", tablet: "", phone: "" };
  if (s.phoneLayout === "fit") return { ...gridTemplate({ ...s, phoneLayout: undefined }), phone: phoneFit(n) };
  const spans = s.columns.map((c) => (typeof c.span === "number" && c.span > 0 ? Math.min(12, c.span) : 1));
  const allSame = spans.every((x) => x === spans[0]);
  const desk = allSame ? `repeat(${n},minmax(0,1fr))` : spans.map((x) => `minmax(0,${x}fr)`).join(" ");
  const ph = Math.max(1, Math.min(4, Math.round(s.perRowPhone ?? 1)));
  return { desk, tablet: "", phone: ph > 1 ? `repeat(${ph},minmax(0,1fr))` : "1fr" };
}

export class PageCompiler {
  private kit: BrandKit;
  private notes: CompileNote[] = [];
  private collected: Collected[] = [];
  private typesUsed = new Set<string>();
  private foldTypes = new Set<string>();
  /** "type:key" of each option CSS/script a widget asked for, above the fold and below it (item 20). */
  private extraFold = new Set<string>();
  private extraRest = new Set<string>();
  private unknown = new Set<string>();
  private lcpTaken = false;
  /** Section id → "01": numbered sections the customer sees, in order. */
  private numbers: Record<string, string> = {};
  private images = 0;
  /** What the header says (phone, hours, button, logo), handed to widgets only while the header is drawn. */
  private headerFacts: HeaderFacts | undefined;
  private inHeader = false;

  constructor(private doc: DesignDoc, private o: CompileOptions) {
    // Our own copy: the header and footer are drawn with annotations off in the Studio (lockRegions).
    this.o = { ...o };
    // A website with its own Brand kit (Site settings > Brand kit for this site, G2) is drawn with it.
    this.kit = siteBrandKit(o.kit ?? NEUTRAL_BRAND_KIT, o.site);
    let n = 0;
    for (const s of doc.sections) if (s.numbered && s.audience !== "internal") this.numbers[s.id] = String(++n).padStart(2, "0");
  }

  private note = (kind: string, detail: string) => {
    this.notes.push({ kind, detail });
  };

  private collect(selector: string, style: StyleSet | undefined, fold: boolean, extra?: Partial<Collected>, host: AmbientHost = "widget") {
    const r = rulesFor(selector, style);
    const anim = style?.animation;
    const amb = ambientCss(selector, style, host);
    const hov = hoverCss(selector, style);
    const c: Collected = {
      fold,
      base: r.base + (extra?.base ?? "") + hov.base,
      tablet: r.tablet + (extra?.tablet ?? ""),
      phone: r.phone + (extra?.phone ?? ""),
      // An ambient effect writes the Motion effects in one rule (the entrance effect first); none: the entrance alone, as always.
      anim: amb ? amb.css : anim ? animationCss(selector, anim) : "",
      keyframe: anim && KEYFRAMES[anim.name] ? anim.name : "",
      ambientKeyframe: amb?.keyframe ?? "",
      ...(hov.keyframe ? { hoverKeyframe: hov.keyframe } : {}),
      raw: hideOnCss(selector, style?.hideOn) + hov.raw,
    };
    if (c.base || c.tablet || c.phone || c.anim || c.raw) this.collected.push(c);
  }

  private widget(w: WidgetNode, fold: boolean, colShare: number, depth = 0): string {
    const def = WIDGETS[w.type];
    if (!def) {
      this.unknown.add(w.type);
      this.note("unknown-widget", `${w.id}: "${w.type}" is not a widget this builder knows`);
      return this.o.annotate ? `<div class="ds-unknown"${annotateAttr(true, w.id)}>${esc(w.type)}</div>` : "";
    }
    this.typesUsed.add(def.type);
    if (fold) this.foldTypes.add(def.type);
    let ownRule = "";
    const ownAt = { tablet: "", phone: "" };
    let rootCalled = false;
    const sel = `.d-${w.id}`;
    const ctx: RenderCtx = {
      doc: this.doc,
      site: this.o.site,
      kit: this.kit,
      mode: this.doc.mode,
      aboveFold: fold,
      claimLcp: () => {
        if (this.lcpTaken) return false;
        this.lcpTaken = true;
        return true;
      },
      colShare,
      contentWidth: this.doc.contentWidth ?? 1200,
      formAction: this.o.formAction ?? this.o.site?.formAction ?? "/__forms",
      pagePath: this.o.pagePath ?? "/",
      data: this.o.data,
      extras: this.o.extras,
      note: this.note,
      use: (key) => { if (def.extraCss?.[key] || def.extraJs?.[key]) (fold ? this.extraFold : this.extraRest).add(`${def.type}:${key}`); },
      ...(this.inHeader && this.headerFacts ? { header: this.headerFacts } : {}),
      ...(this.o.annotate ? { preview: true } : {}),
      renderChildren: (children, share = 1) => (depth >= MAX_BOX_DEPTH ? "" : (children ?? []).map((c) => this.widget(c, fold, colShare * share, depth + 1)).join("")),
      rule: (d: string) => {
        if (rootCalled) throw new Error(`widget ${w.type} set a rule after its root`);
        ownRule += (ownRule ? ";" : "") + d;
      },
      ruleAt: (device, d) => {
        if (rootCalled) throw new Error(`widget ${w.type} set a rule after its root`);
        ownAt[device] += (ownAt[device] ? ";" : "") + d;
      },
      root: (base: string, extra?: string) => {
        rootCalled = true;
        const needId = hasLook(w.style) || !!ownRule || !!ownAt.tablet || !!ownAt.phone;
        const cls = [base, needId ? `d-${w.id}` : "", w.style?.hoverSpin ? SPIN_CLASS : "", cleanClasses(w.style?.className)].filter(Boolean).join(" ");
        return `${attrs([["class", cls], ["id", cleanCssId(w.style?.cssId)]])}${extra ?? ""}${annotateAttr(this.o.annotate, w.id, w.editorHidden)}`;
      },
    };
    const html = def.render(w, ctx);
    if (!rootCalled && this.o.annotate) {
      // A widget whose markup has no root of ours (Menu anchor): still selectable.
      return `<span${annotateAttr(true, w.id, w.editorHidden)} data-ds-rootless></span>${html}`;
    }
    // Style per part (Image box: picture, title, text, link), each its own rule under the widget.
    let partRules = "";
    for (const [key, props] of Object.entries(w.style?.parts ?? {})) {
      const part = def.parts?.[key];
      const d = part ? declarations(props) : [];
      // "&" joins the widget's own selector ("&:hover>.ds-ic": the icon while the pointer is over the box).
      if (part && d.length) partRules += part.selector.split(",").map((x) => { const t = x.trim(); return t.startsWith("&") ? `${sel}${t.slice(1)}` : t.startsWith(">") ? `${sel}${t}` : `${sel} ${t}`; }).join(",") + `{${d.join(";")}}`;
    }
    // Style > Decoration set on the widget or on a part of it reaches the links inside it (a link draws
    // its own underline otherwise): "None" on a breadcrumb line or a card's words takes the underline off
    // its links (IA site 14 Nov 2026, S6). Not set: no rule, so a design keeps its bytes.
    if (w.style?.base?.textDecoration) partRules += `${sel} a{text-decoration:inherit}`;
    for (const [key, props] of Object.entries(w.style?.parts ?? {})) {
      const part = def.parts?.[key];
      if (part && (part.kind === "text" || part.kind === "box") && props?.textDecoration && !part.selector.includes(":")) partRules += part.selector.split(",").map((x) => { const t = x.trim(); return `${t.startsWith(">") ? `${sel}${t}` : `${sel} ${t}`} a`; }).join(",") + "{text-decoration:inherit}";
    }
    // Advanced > Width: Inline or Custom keeps that width in a side-by-side Container, which otherwise
    // shares the row equally (IA site 14 Nov 2026: a 32 px number dot and a 110 px label were stretched).
    // Not set: no rule, so a design keeps its bytes.
    const wm = w.style?.base?.widthMode;
    if (wm === "inline" || wm === "custom") partRules += `.ds-box.ds-row>${sel}{flex:0 0 auto;min-width:0}`;
    const baseExtra = (ownRule ? `${sel}{${ownRule}}` : "") + partRules;
    const extra: Partial<Collected> = {};
    if (baseExtra) extra.base = baseExtra;
    if (ownAt.tablet) extra.tablet = `${sel}{${ownAt.tablet}}`;
    if (ownAt.phone) extra.phone = `${sel}{${ownAt.phone}}`;
    this.collect(sel, w.style, fold, Object.keys(extra).length ? extra : undefined);
    return html;
  }

  private column(c: Column, s: Section, fold: boolean, share: number): string {
    const base = c.style?.base;
    const extra: Partial<Collected> = {};
    const own: string[] = [];
    if (base?.alignItems) own.push(`justify-content:${JUSTIFY[base.alignItems] ?? "flex-start"}`);
    if (base?.align && c.layout !== "row") own.push(`align-items:${ALIGN_X[base.align]}`);
    if (base?.align && c.layout === "row") own.push(`justify-content:${ALIGN_X[base.align]}`);
    // The column as a flex container (Elementor's Container): its settings win (it is display:flex already).
    const flexOwn = c.flex ? flexDeclarations(c.flex, c.layout === "row" ? "row" : "column").filter((x) => x !== "display:flex") : [];
    const sel = `.d-${c.id}`;
    // The column's Container settings weigh two classes (.ds-col.d-ID), so a side-by-side column's
    // "Wrap: off" and "Line up" beat the base .ds-col.ds-row rule (G15, 12 Nov 2026: getida.ai's
    // phone header wrapped the mark above "IDA AI" though wrapping was off).
    if (own.length || flexOwn.length) extra.base = (own.length ? `${sel}{${own.join(";")}}` : "") + (flexOwn.length ? `.ds-col${sel}{${flexOwn.join(";")}}` : "");
    const phoneAlign = c.style?.phone?.align;
    if (phoneAlign) extra.phone = `${sel}{${c.layout === "row" ? "justify-content" : "align-items"}:${ALIGN_X[phoneAlign]}}`;
    const needId = hasLook(c.style) || own.length > 0 || flexOwn.length > 0 || !!phoneAlign;
    if (needId) this.collect(sel, c.style, fold, extra, "column");
    const rowish = c.flex ? (c.flex.direction ?? (c.layout === "row" ? "row" : "column")) === "row" : c.layout === "row";
    const cls = ["ds-col", rowish ? "ds-row" : "", needId ? `d-${c.id}` : "", c.style?.hoverSpin ? SPIN_CLASS : "", cleanClasses(c.style?.className)].filter(Boolean).join(" ");
    // Aurora (Ambient effect, 15 Nov 2026): its layer of light first, behind what the column holds.
    const inner = (c.style?.ambient?.name === "aurora" && this.doc.mode !== "email" ? AURORA_HTML : "") + c.widgets.map((w) => this.widget(w, fold, share)).join("");
    void s;
    return `<div${attrs([["class", cls], ["id", cleanCssId(c.style?.cssId)]])}${annotateAttr(this.o.annotate, c.id, c.editorHidden)}>${inner}</div>`;
  }

  private bandCss = "";
  private stuckJs = false;

  /**
   * A header's or footer's settings (Website Studio, header settings): stick
   * to the top, its background once stuck, hide on phones or desktops. No
   * settings: the sections as they always were, byte for byte.
   */
  private band(html: string, st: PartSettings | undefined): string {
    if (!html || !st || !(st.sticky || st.hideOnPhone || st.hideOnDesktop)) return html;
    const cls = ["ds-band"];
    let css = "";
    let attr = "";
    if (st.sticky) {
      cls.push("ds-stick");
      // The page's background under a stuck header: without it the page showed through the header (IA Game Lab, 8 Dec 2026).
      css += ".ds-stick{position:sticky;top:0;z-index:40;background:var(--ds-bg)}";
      const bg = cssColor(st.stuckBackground);
      if (bg) { css += `.ds-stick.ds-stuck{background:${bg};box-shadow:0 2px 10px rgba(0,0,0,.08)}`; attr = " data-ds-stuck"; this.stuckJs = true; }
    }
    if (st.hideOnPhone) { cls.push("ds-hide-p"); css += `${MQ_PHONE}{.ds-hide-p{display:none!important}}`; }
    if (st.hideOnDesktop) { cls.push("ds-hide-d"); css += `@media (min-width:1025px){.ds-hide-d{display:none!important}}`; }
    this.bandCss += css;
    return `<div class="${cls.join(" ")}"${attr}>${html}</div>`;
  }

  section(s: Section, fold: boolean, region: "header" | "main" | "footer"): string {
    // A note for the team is drawn for the author and never published or printed.
    if (s.audience === "internal" && !this.o.annotate) return "";
    const tag = region === "header" ? "header" : region === "footer" ? "footer" : (s.tag && s.tag !== "header" && s.tag !== "footer" ? s.tag : "section");
    const sel = `.d-${s.id}`;
    // A section with flex settings lays its columns out as a flex row or column (Elementor's Container); otherwise the grid.
    const g = s.flex ? { desk: "", tablet: "", phone: "" } : gridTemplate(s);
    const extra: Partial<Collected> = {};
    const base: string[] = [];
    if (g.desk) base.push(`${sel}>.ds-in{grid-template-columns:${g.desk}}`);
    if (s.style?.base?.alignItems) base.push(`${sel}>.ds-in{align-items:${s.style.base.alignItems}}`);
    if (typeof s.style?.base?.gap === "number") base.push(`${sel}>.ds-in{gap:${s.style.base.gap}px}`);
    const ov = s.style?.base?.overlay;
    const ovColor = ov ? cssColor(ov.color) : "";
    if (ov && ovColor) base.push(`${sel} .ds-ov{background:${ovColor};opacity:${Math.max(0, Math.min(1, Number(ov.opacity) || 0))}}`);
    // A band with its own text colour (white words on a coloured band): its outline and text-only buttons take that
    // colour, not the brand's (a green outline on a green-to-brown band could not be read: IA Game Lab, 8 Dec 2026).
    if (cssColor(s.style?.base?.color)) base.push(`${sel} .ds-btn:where(.ds-outline,.ds-ghost){color:inherit;border-color:currentColor}`);
    let flexPhone = "";
    if (s.flex) {
      const row = (s.flex.direction ?? "row") === "row";
      base.push(`${sel}>.ds-in{${flexDeclarations(s.flex, "row").join(";")}}`);
      if (row) {
        base.push(`${sel}>.ds-in>.ds-col{flex:1 1 0}`);
        s.columns.forEach((c, i) => { if (typeof c.span === "number" && c.span > 1) base.push(`${sel}>.ds-in>div:nth-of-type(${i + 1}){flex-grow:${Math.min(12, c.span)}}`); });
        // A phone stacks side-by-side columns, as Elementor's columns do.
        if (s.columns.length > 1 && s.phoneLayout !== "fit") flexPhone = `${sel}>.ds-in{flex-direction:column${s.flex.reverse ? "-reverse" : ""}}${sel}>.ds-in>.ds-col{flex:none}`;
      }
    }
    if (base.length) extra.base = base.join("");
    if (g.tablet) extra.tablet = `${sel}>.ds-in{grid-template-columns:${g.tablet}}`;
    if (g.phone) extra.phone = `${sel}>.ds-in{grid-template-columns:${g.phone}}`;
    if (flexPhone) extra.phone = flexPhone;
    const styleNoGap: StyleSet | undefined = s.style ? { ...s.style, base: s.style.base ? { ...s.style.base, gap: undefined, alignItems: undefined } : undefined } : undefined;
    const needId = hasLook(s.style) || !!(extra.base || extra.tablet || extra.phone);
    if (needId) this.collect(sel, styleNoGap, fold, extra, "section");
    const width = s.width === "full" ? "ds-full" : s.width === "narrow" ? "ds-narrow" : "";
    const cls = ["ds-s", width, s.invert ? "ds-invert" : "", s.audience === "internal" ? "ds-internal" : "", s.pageBreakBefore ? "ds-pbb" : "", needId ? `d-${s.id}` : "", s.style?.hoverSpin ? SPIN_CLASS : "", cleanClasses(s.style?.className)].filter(Boolean).join(" ");
    // Background picture: an <img>, so it is sized, lazy below the fold and has srcset.
    let bg = "";
    const bgImg = s.style?.base?.backgroundImage;
    if (bgImg?.src) {
      const ctxLike = this.pictureCtx(fold);
      bg = `<div class="ds-bg" aria-hidden="true">${pictureHtml({ ...bgImg, alt: "" }, ctxLike)}${this.overlay(s)}</div>`;
    } else if (s.style?.base?.overlay) {
      bg = `<div class="ds-bg" aria-hidden="true">${this.overlay(s)}</div>`;
    }
    const number = this.numbers[s.id];
    const eyebrow = s.numbered && (number || s.label) ? `<p class="ds-eyebrow">${esc([number, s.label].filter(Boolean).join(" · "))}</p>` : "";
    const share = s.perRow ? 1 / s.perRow : 1 / Math.max(1, s.columns.length);
    const totalSpan = s.columns.reduce((a, c) => a + (typeof c.span === "number" && c.span > 0 ? c.span : 1), 0);
    const stacked = !!s.flex && s.flex.direction === "column";
    const cols = s.columns.map((c) => this.column(c, s, fold, stacked ? 1 : s.perRow ? share : ((typeof c.span === "number" && c.span > 0 ? c.span : 1) / totalSpan))).join("");
    // Aurora (Ambient effect, 15 Nov 2026): its layer of light over the background, under what the section holds.
    const aurora = s.style?.ambient?.name === "aurora" && this.doc.mode !== "email" ? AURORA_HTML : "";
    return `<${tag}${attrs([["class", cls], ["id", s.anchor ? s.anchor.toLowerCase().replace(/[^a-z0-9-]+/g, "-") : cleanCssId(s.style?.cssId) || undefined]])}${annotateAttr(this.o.annotate, s.id, s.editorHidden)}>${bg}${aurora}<div class="ds-in">${eyebrow}${cols}</div></${tag}>`;
  }

  private overlay(s: Section): string {
    const ov = s.style?.base?.overlay;
    return ov && cssColor(ov.color) ? `<div class="ds-ov"></div>` : "";
  }

  private pictureCtx(fold: boolean): RenderCtx {
    return {
      doc: this.doc, site: this.o.site, kit: this.kit, mode: this.doc.mode, aboveFold: fold,
      claimLcp: () => { if (this.lcpTaken) return false; this.lcpTaken = true; return true; },
      colShare: 1, contentWidth: 1920, formAction: "", pagePath: this.o.pagePath ?? "/", note: this.note,
      rule: () => {}, root: () => "", renderChildren: () => "", use: () => {},
    };
  }

  compile(): CompiledPage {
    const site = this.o.site;
    const fold = Math.max(0, this.o.foldSections ?? 1);
    // The header and footer THIS page gets (design/siteParts.ts: its own choice, else the more specific rule wins).
    // A site from before the headers-and-footers list reads as its one header and footer, byte for byte.
    const regions = site ? regionsFor(site, this.doc) : { header: null, footer: null };
    const headerSecs = regions.header?.sections ?? [];
    const footerSecs = regions.footer?.sections ?? [];
    const ann = this.o.annotate;
    const locked = (fn: () => string, on: boolean) => { if (!on) return fn(); this.o.annotate = false; try { return fn(); } finally { this.o.annotate = ann; } };
    const greyed = (html: string, on: boolean, what: string) => (on && html ? `<div class="ds-locked" data-ds-locked="${what}">${html}</div>` : html);
    const lock = !!this.o.lockRegions;
    const before = this.o.around?.before?.length ? greyed(locked(() => this.o.around!.before!.map((s) => this.section(s, true, "main")).join(""), true), true, "page") : "";
    // Widgets in the header learn what it says (the phone menu); so do they in Website Studio on a header (its working copy's one page).
    const headerDoc = (this.doc.ext as { part?: { kind?: string } } | undefined)?.part?.kind === "header";
    const inHeader = (on: boolean, fn: () => string) => { this.inHeader = on; try { return fn(); } finally { this.inHeader = false; } };
    this.headerFacts = headerDoc ? headerFactsOf(this.doc.sections) : headerSecs.length ? headerFactsOf(headerSecs) : undefined;
    const header = greyed(this.band(locked(() => inHeader(true, () => headerSecs.map((s) => this.section(s, true, "header")).join("")), lock), regions.header?.settings), lock, "header");
    // Every FAQ Accordion on the page becomes one FAQPage block in the head (studio build B2, design/searchData.ts).
    const faq = mergeFaq(inHeader(headerDoc, () => this.doc.sections.map((s, i) => this.section(s, i < fold, "main")).join("")));
    const main = faq.html;
    // This page > Page > Show when this page was last updated (B4): arion-api writes the real date at publish.
    const updated = this.doc.mode === "website" && this.doc.meta?.showUpdated ? updatedLine(this.o.today ?? new Date().toISOString()) : "";
    const after = this.o.around?.after?.length ? greyed(locked(() => this.o.around!.after!.map((s) => this.section(s, false, "main")).join(""), true), true, "page") : "";
    const footer = greyed(this.band(locked(() => footerSecs.map((s) => this.section(s, false, "footer")).join(""), lock), regions.footer?.settings), lock, "footer");
    const bandCss = this.bandCss + (lock || this.o.around ? ".ds-locked{opacity:.55;filter:grayscale(.6);pointer-events:none;user-select:none}" : "");

    // ── CSS ──────────────────────────────────────────────────────────────
    const theme: ThemeRef = this.doc.theme ?? site?.theme;
    // Site settings (item 24) follow the theme's variables; the page's own content width below still wins.
    const tokens = tokenCss(theme, this.kit) + bandCss + siteRootCss(settingsOf(site)) + (this.doc.mode === "document" ? documentCss(this.doc) : "") + (this.doc.contentWidth && this.doc.contentWidth !== 1200 ? `:root{--ds-content:${this.doc.contentWidth}px}` : "")
      // Page settings > Style > Page background (absent: the theme's, and the bytes are as before).
      + (cssColor(this.doc.background) ? `body{background:${cssColor(this.doc.background)}}` : "");
    const order = Object.keys(WIDGETS);
    const typeCss = (set: Set<string>) => order.filter((t) => set.has(t)).map((t) => WIDGETS[t].css).filter(Boolean).join("");
    const restTypes = new Set([...this.typesUsed].filter((t) => !this.foldTypes.has(t)));
    // Type CSS also carries what each used type's markup relies on (WidgetDef.cssNeeds: a Button group's
    // buttons are the Button's .ds-btn), once: a type written above the fold is not written again below it.
    const withNeeds = (set: Set<string>) => { const out = new Set(set); for (const t of set) for (const n of WIDGETS[t]?.cssNeeds ?? []) if (WIDGETS[n]) out.add(n); return out; };
    const foldCssTypes = withNeeds(this.foldTypes);
    const restCssTypes = new Set([...withNeeds(restTypes)].filter((t) => !foldCssTypes.has(t)));
    const part = (fold: boolean) => {
      const items = this.collected.filter((c) => c.fold === fold);
      const kf = [...new Set(items.map((c) => c.keyframe).filter(Boolean))].sort().map((k) => KEYFRAMES[k]).join("")
        // Ambient effects' keyframes, only those used (none: "", the bytes as before).
        + [...new Set(items.flatMap((c) => [c.ambientKeyframe ?? "", c.hoverKeyframe ?? ""]).filter(Boolean))].sort().map((k) => AMBIENT_KEYFRAMES[k]).join("");
      const base = items.map((c) => c.base).join("");
      const tab = items.map((c) => c.tablet).join("");
      const ph = items.map((c) => c.phone).join("");
      const anim = items.map((c) => c.anim).join("");
      const raw = items.map((c) => c.raw).join("");
      return kf + base + (tab ? `${MQ_TABLET}{${tab}}` : "") + (ph ? `${MQ_PHONE}{${ph}}` : "") + anim + raw;
    };
    // Option CSS (item 20) follows every type's CSS, in type then key order; one used above the fold is not repeated below it.
    const extraCss = (set: Set<string>, skip?: Set<string>) => [...set].filter((k) => !skip?.has(k)).sort((a, b) => {
      const [ta, ka] = a.split(":"), [tb, kb] = b.split(":");
      return order.indexOf(ta) - order.indexOf(tb) || (ka < kb ? -1 : ka > kb ? 1 : 0);
    }).map((k) => { const [t, key] = k.split(":"); return WIDGETS[t].extraCss?.[key] ?? ""; }).join("");
    // Site settings' buttons, form fields and column gap: after the type CSS they restyle, before each widget's own rule.
    const settings = settingsOf(site);
    const criticalCss = minCss(BASE_CSS + tokens + typeCss(foldCssTypes) + extraCss(this.extraFold) + siteTailCss(settings, this.foldTypes, true) + part(true));
    const restCss = minCss(typeCss(restCssTypes) + extraCss(this.extraRest, this.extraFold) + siteTailCss(settings, restTypes, false) + part(false));
    const cssFile = restCss ? `assets/p-${hash8(restCss)}.css` : null;

    // ── JS ───────────────────────────────────────────────────────────────
    const scripts = new Map<string, string>();
    for (const t of order) if (this.typesUsed.has(t) && WIDGETS[t].js) scripts.set(WIDGETS[t].js!.id, WIDGETS[t].js!.code);
    for (const k of [...this.extraFold, ...this.extraRest]) { const [t, key] = k.split(":"); const sp = WIDGETS[t].extraJs?.[key]; if (sp) scripts.set(sp.id, sp.code); }
    // A sticky header with a background of its own once the page scrolls under it.
    if (this.stuckJs) scripts.set("stuck", 'var st=document.querySelector(".ds-stick[data-ds-stuck]");if(st){var sf=function(){st.classList.toggle("ds-stuck",window.scrollY>4)};window.addEventListener("scroll",sf,{passive:true});sf();}');
    const js = scripts.size ? minJs(`(function(){${[...scripts.keys()].sort().map((k) => scripts.get(k)).join("\n")}})();`) : "";
    const jsFile = js ? `assets/p-${hash8(js)}.js` : null;

    // ── HTML ─────────────────────────────────────────────────────────────
    const path = this.o.pagePath ?? "/";
    const depth = path.split("/").filter(Boolean).length;
    const up = depth ? "../".repeat(depth) : "";
    const meta = this.doc.meta ?? {};
    const lang = meta.lang ?? site?.lang ?? "en";
    // The page's own search title (New page, This page > Page) when it has one.
    const title = meta.title?.trim() || (site && this.doc.title !== site.name ? `${this.doc.title} | ${site.name}` : this.doc.title);
    const origin = site?.origin?.replace(/\/+$/, "");
    const canonical = meta.canonical ?? (origin ? origin + path : "");
    const icon = site ? siteIconOf(site, this.o.brandIcon) : null;
    const iconHead = siteIconHead(icon, up);
    // This page > Page > Structured data (B2): what the page is and its breadcrumbs, for search engines.
    const at = site ? site.pages.findIndex((p) => p.id === this.doc.id) : -1;
    const graph = site && at >= 0 ? pageGraph(site, this.doc, at, path, site.pages.map((d, i) => pagePathOf(d, i))) : null;
    const head = [
      `<meta charset="utf-8">`,
      `<meta name="viewport" content="width=device-width,initial-scale=1">`,
      `<title>${esc(title)}</title>`,
      meta.description ? `<meta name="description" content="${esc(meta.description)}">` : "",
      canonical ? `<link rel="canonical" href="${esc(canonical)}">` : "",
      meta.noindex ? `<meta name="robots" content="noindex">` : "",
      graph ? jsonLdScript(graph) : "",
      faq.faq ? jsonLdScript(faq.faq) : "",
      `<meta property="og:title" content="${esc(meta.title?.trim() || this.doc.title)}">`,
      meta.description ? `<meta property="og:description" content="${esc(meta.description)}">` : "",
      meta.image ? `<meta property="og:image" content="${esc(meta.image)}">` : "",
      `<meta name="theme-color" content="${esc(this.kit.colours.primary)}">`,
      // Site settings > Site icon (or the Brand kit icon): none, nothing added.
      iconHead,
      // Only the web fonts this page's Typography chose (parity spec item 11); none chosen, nothing added.
      webFontLink(webFontsUsed([...familiesOf([...headerSecs, ...this.doc.sections, ...footerSecs]), ...[settingsOf(site)?.typography?.heading, settingsOf(site)?.typography?.body, settingsOf(site)?.brand?.heading, settingsOf(site)?.brand?.body, ...(this.o.kit ? [this.kit.fonts?.heading, this.kit.fonts?.body] : [])].filter((f): f is string => !!f)])),
      `<style>${criticalCss}</style>`,
    ].filter(Boolean).join("");
    const tail = (cssFile ? `<link rel="stylesheet" href="${up}${cssFile}">` : "") + (jsFile ? `<script src="${up}${jsFile}" defer></script>` : "");
    const html = `<!doctype html><html lang="${esc(lang)}"><head>${head}</head><body><a class="ds-skip" href="#main">Skip to content</a>${header}<main id="main">${fillTocs(`${before}${main}${updated}${after}`)}</main>${footer}${tail}</body></html>`;

    this.images = (html.match(/<img\b/g) || []).length;
    const weight: PageWeight = {
      htmlBytes: byteLength(html),
      criticalCssBytes: byteLength(criticalCss),
      cssFileBytes: byteLength(restCss),
      jsBytes: byteLength(js),
      totalBytes: byteLength(html) + byteLength(restCss) + byteLength(js),
      requests: 1 + (cssFile ? 1 : 0) + (jsFile ? 1 : 0),
      images: this.images,
    };
    return {
      path, html, criticalCss, css: restCss, cssFile, js, jsFile,
      types: order.filter((t) => this.typesUsed.has(t)),
      unknown: [...this.unknown].sort(),
      notes: this.notes,
      weight,
      ...(iconHead ? { iconHead, iconPreviewHead: siteIconPreviewHead(icon) } : {}),
    };
  }
}

/** Every font family a style in these sections names (all devices, hover and parts). */
export function familiesOf(sections: Section[]): string[] {
  const out: string[] = [];
  const add = (s: StyleSet | undefined) => {
    if (!s) return;
    for (const p of [s.base, s.tablet, s.phone, s.hover, ...Object.values(s.parts ?? {})]) if (p?.fontFamily) out.push(p.fontFamily);
  };
  // A widget's own font settings (the Posts widget's Typography: title, excerpt and meta families) load too.
  const own = (w: WidgetNode) => { for (const [k, v] of Object.entries(w.options ?? {})) if (k.endsWith("_font_family") && typeof v === "string" && v) out.push(v); };
  const walk = (list: WidgetNode[]) => list.forEach((w) => { add(w.style); own(w); if (w.children) walk(w.children); });
  for (const s of sections) { add(s.style); for (const c of s.columns) { add(c.style); walk(c.widgets); } }
  return out;
}

export function compilePage(doc: DesignDoc, o: CompileOptions = {}): CompiledPage {
  // A document never shows a raw {{token}}: with no value it prints a blank line.
  const filled = o.data || doc.mode === "document" ? mergeDoc(doc, o.data ?? {}) : doc;
  return new PageCompiler(filled, o).compile();
}

/**
 * Merge fields: every {{token}} in a content string becomes its value. An
 * unfilled token prints as a blank line, never as a token (builder/merge.ts's
 * rule, which this calls). Look and structure are not touched.
 */
export function mergeDoc(doc: DesignDoc, data: Record<string, unknown>): DesignDoc {
  const ctx: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) if (v !== null && v !== undefined && typeof v !== "object") ctx[k] = String(v);
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return v.includes("{{") ? fill(v, ctx, "view") : v;
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, k === "link" || k === "image" ? x : walk(x)]));
    return v;
  };
  const mergeW = (w: WidgetNode): WidgetNode => ({ ...w, content: walk(w.content) as WidgetNode["content"], ...(w.children ? { children: w.children.map(mergeW) } : {}) });
  return { ...doc, ...(doc.print ? { print: walk(doc.print) as DesignDoc["print"] } : {}), sections: doc.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(mergeW) })) })) };
}

/**
 * The preview the canvas shows: the published page with its CSS file and its
 * script inlined (an iframe srcdoc has no server). Same bytes otherwise.
 * Scripts stay out of the canvas; the iframe is sandboxed without them.
 */
export function previewHtml(p: CompiledPage): string {
  let html = p.html;
  // The Site icon's files are not next to a preview: its pictures go inline instead.
  if (p.iconHead && p.iconPreviewHead) html = html.replace(p.iconHead, () => p.iconPreviewHead!);
  // Swap THIS page's own CSS file link (at the end of the body) for its CSS, in the same place. Matching
  // the first stylesheet link instead caught a page's Google Fonts link in the head (IA site, 15 Nov 2026):
  // the page's own widget rules then came before the base CSS, which won, so the canvas drew the call
  // block's orange button Core Blue, and the fonts never loaded in the canvas.
  const reEsc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (p.cssFile) html = html.replace(new RegExp(`<link rel="stylesheet" href="[^"]*${reEsc(p.cssFile)}">`), () => `<style data-ds-file>${p.css}</style>`);
  if (p.jsFile) html = html.replace(new RegExp(`<script src="[^"]*${reEsc(p.jsFile)}" defer></script>`), "");
  return html;
}

/** What the published page is, with the preview's annotations taken out. */
export function stripAnnotations(html: string): string {
  return html.replace(/<span data-ds-id="[^"]*"( data-ds-hidden)? data-ds-rootless><\/span>/g, "").replace(/ data-ds-id="[^"]*"( data-ds-hidden)?/g, "");
}

/* ── A whole site ────────────────────────────────────────────────────────── */

export interface CompiledSite {
  /** Relative path → file contents (text, or a picture's bytes as base64: the Site icon's). */
  files: Record<string, SiteFile>;
  pages: CompiledPage[];
}

export function pagePathOf(doc: DesignDoc, index: number): string {
  const slug = String(doc.meta?.slug ?? (index === 0 ? "" : doc.id)).toLowerCase().replace(/[^a-z0-9-/]+/g, "-").replace(/^\/+|\/+$/g, "");
  return slug ? `/${slug}/` : "/";
}

export function compileSite(site: DesignSite, o: Omit<CompileOptions, "site" | "pagePath"> = {}): CompiledSite {
  const files: Record<string, SiteFile> = {};
  const pages: CompiledPage[] = [];
  site.pages.forEach((doc, i) => {
    const path = pagePathOf(doc, i);
    const page = compilePage({ ...doc, theme: doc.theme ?? site.theme }, { ...o, site, pagePath: path });
    pages.push(page);
    files[path === "/" ? "index.html" : `${path.slice(1)}index.html`] = page.html;
    if (page.cssFile) files[page.cssFile] = page.css;
    if (page.jsFile) files[page.jsFile] = page.js;
  });
  const origin = site.origin?.replace(/\/+$/, "");
  if (origin) {
    const urls = pages.filter((p, i) => !site.pages[i].meta?.noindex).map((p) => `<url><loc>${esc(origin + p.path)}</loc></url>`).join("");
    files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
    files["robots.txt"] = `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
    // A plain summary of the website for AI tools (studio build B1, llmstxt.org).
    files["llms.txt"] = llmsTxt(site, site.pages.map((doc, i) => ({ path: pagePathOf(doc, i), doc })), settingsOf(site)?.search?.about ?? "");
  } else {
    files["robots.txt"] = "User-agent: *\nAllow: /\n";
  }
  // The Site icon's files (favicon.ico, the PNG sizes, the manifest): none, nothing added.
  const icon = siteIconOf(site, o.brandIcon);
  if (icon) Object.assign(files, siteIconFiles(icon, site.name, siteBrandKit(o.kit ?? NEUTRAL_BRAND_KIT, site).colours.primary));
  // Sorted keys: the file list is part of the deterministic output.
  const sorted: Record<string, SiteFile> = {};
  for (const k of Object.keys(files).sort()) sorted[k] = files[k];
  return { files: sorted, pages };
}
