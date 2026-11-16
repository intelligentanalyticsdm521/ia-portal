/**
 * design/siteSettings.ts — Site settings (parity spec item 24, E11, S2, S3):
 * one place for the website's global colors, fonts, button style, layout and
 * form fields. Every page follows; a widget's own Style tab still wins.
 *
 * The CSS comes in two pieces: the ROOT piece (variables and the body text)
 * goes right after the theme's variables; the TAIL piece (buttons, form
 * fields, the space between columns) goes after every widget type's CSS and
 * before each widget's own rule, so it beats the type CSS and loses to the
 * Style tab. Absent settings write nothing (older sites keep their bytes).
 */
import type { BrandKit } from "../lib/brandKit";
import type { DesignSite, ImageValue } from "./schema";
import { cssColor, cssFont, isLiteralColor } from "./tokens";
import { safeSrc } from "./html";
import { BUTTON_LOOK_CSS } from "./widgets/basic";
import type { SiteIcon } from "./siteIcon";

export interface GlobalColor {
  /** "@g1" .. "@g8": the token a style stores. */
  token: string;
  name: string;
  value: string;
}

/**
 * This website's own Brand kit (G2, getida.ai design call, 12 Nov 2026): a business with a second
 * brand (Intelligent Analytics' getida.ai is IDA's colors, not IA's) sets it once in Site settings,
 * and every brand color token (@primary, @secondary, @brand-accent, @brand-text), the theme's
 * "Buttons in my brand color", the brand fonts and the Site logo follow it on this site only. A
 * value left out is the business's Brand kit. Absent = the business's kit, byte for byte.
 */
export interface SiteBrand {
  primary?: string;
  secondary?: string;
  accent?: string;
  text?: string;
  background?: string;
  /** A font family (a Typography choice): the brand's heading and body fonts on this site. */
  heading?: string;
  body?: string;
  /**
   * The site's logo (the Site logo widget and the phone menu use it): a picture from the Media
   * Library (its asset id keeps the address fresh, editOps.refreshAssetUrls) or an address.
   */
  logo?: string | ImageValue;
}

export const SITE_BRAND_COLORS: readonly { key: "primary" | "secondary" | "accent" | "text" | "background"; label: string }[] = [
  { key: "primary", label: "Primary (buttons, links)" },
  { key: "secondary", label: "Secondary" },
  { key: "accent", label: "Accent" },
  { key: "text", label: "Text" },
  { key: "background", label: "Background" },
];

/**
 * The Brand kit a website's pages are drawn with: the business's kit with this site's own brand laid
 * over it. Only literal colors, safe font families and a safe picture address are taken. The same
 * kit object comes back when the site has no brand of its own.
 */
export function siteBrandKit(kit: BrandKit, site: { settings?: SiteSettings } | null | undefined): BrandKit {
  const b = site?.settings?.brand;
  if (!b || typeof b !== "object") return kit;
  const colours = { ...kit.colours };
  let changed = false;
  for (const { key } of SITE_BRAND_COLORS) {
    const v = b[key];
    if (typeof v === "string" && isLiteralColor(v)) { colours[key] = v.trim(); changed = true; }
  }
  const fonts = { ...kit.fonts };
  for (const k of ["heading", "body"] as const) {
    const v = b[k];
    if (typeof v === "string" && v.trim() && cssFont(v.trim()) === v.trim()) { fonts[k] = v.trim(); changed = true; }
  }
  const logoSrc = typeof b.logo === "string" ? b.logo : b.logo && typeof b.logo === "object" && typeof b.logo.src === "string" ? b.logo.src : "";
  const logo = logoSrc.trim() ? safeSrc(logoSrc.trim()) : "";
  if (logo) changed = true;
  if (!changed) return kit;
  return { ...kit, colours, fonts, ...(logo ? { logo_url: logo } : {}) };
}

/** One row of opening hours (B3): days of the week, opening and closing time (24 hour, "09:00"). */
export interface SiteSearchHours {
  days: string[];
  opens: string;
  closes: string;
}

/**
 * Site settings > Business details for search (studio build B3, approved 15 Nov 2026): what the home page tells
 * search engines about the business, beyond its name and logo (arion-api lib/sitePublish/structuredData.js). Never a
 * street address. The email goes only with showEmail on AND a page of the website showing it; the phone only when
 * a page shows it.
 */
export interface SiteSearchBusiness {
  phone?: string;
  hours?: SiteSearchHours[];
  areaServed?: string;
  city?: string;
  state?: string;
  /** Social profiles (sameAs): https links the business gives, first filled from the website's Social icons. */
  sameAs?: string[];
  showEmail?: boolean;
}

export interface SiteSearch {
  /** About this business, for AI tools (B1): two to four sentences at the top of llms.txt. */
  about?: string;
  business?: SiteSearchBusiness;
}

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** The day choices for a row of opening hours. */
export const DAY_CHOICES: readonly { label: string; days: readonly string[] }[] = [
  { label: "Monday to Friday", days: DAY_NAMES.slice(0, 5) },
  { label: "Monday to Saturday", days: DAY_NAMES.slice(0, 6) },
  { label: "Every day", days: DAY_NAMES },
  { label: "Saturday and Sunday", days: DAY_NAMES.slice(5) },
  ...DAY_NAMES.map((d) => ({ label: d, days: [d] })),
];

/** The website's Social icons links (https only, in page order): what Social profiles starts from. */
export function socialLinksOf(site: Pick<DesignSite, "header" | "footer" | "pages"> & { parts?: { sections?: unknown }[] }): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (!v || typeof v !== "object") return;
    const w = v as { type?: unknown; content?: { links?: unknown }; children?: unknown; sections?: unknown; columns?: unknown; widgets?: unknown };
    if (w.type === "social-icons" && Array.isArray(w.content?.links)) {
      for (const l of w.content!.links as { link?: { href?: unknown } }[]) {
        const h = typeof l?.link?.href === "string" ? l.link.href.trim() : "";
        if (/^https:\/\/[^\s"<>]+$/i.test(h) && !out.includes(h)) out.push(h);
      }
    }
    for (const k of ["children", "sections", "columns", "widgets"] as const) if (w[k]) walk(w[k]);
  };
  walk(site.footer); walk(site.header); walk(site.parts ?? []); walk(site.pages);
  return out;
}

export interface SiteSettings {
  /** This website's own Brand kit (G2). Absent = the business's. */
  brand?: SiteBrand;
  /** Search engines and AI tools (studio builds B1 and B3). Absent = nothing extra. */
  search?: SiteSearch;
  /**
   * Site icon (the browser tab's icon, the phone's home-screen icon; design/siteIcon.ts). Absent = the
   * business's Brand kit icon when there is one, else none.
   */
  icon?: SiteIcon;
  /** Global colors: named, picked from every color box; change one and every use follows. */
  colors?: GlobalColor[];
  typography?: { heading?: string; body?: string; baseSize?: number; headingWeight?: number };
  buttons?: { radius?: number; padY?: number; padX?: number; weight?: number; caps?: boolean; background?: string; color?: string; hoverBackground?: string };
  layout?: { contentWidth?: number; columnGap?: number };
  forms?: { radius?: number; border?: string; background?: string };
}

export const GLOBAL_COLOR_TOKENS = ["@g1", "@g2", "@g3", "@g4", "@g5", "@g6", "@g7", "@g8"];

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Variables and body text, right after the theme's variables. "" when nothing is set. */
export function siteRootCss(s: SiteSettings | undefined): string {
  if (!s) return "";
  const vars: string[] = [];
  for (const c of s.colors ?? []) {
    const v = cssColor(c.value);
    if (GLOBAL_COLOR_TOKENS.includes(c.token) && v && !v.startsWith("var(")) vars.push(`--ds-${c.token.slice(1)}:${v}`);
  }
  const t = s.typography ?? {};
  const h = cssFont(t.heading);
  const b = cssFont(t.body);
  // "As the brand" is the variable itself: only a named font family is written.
  if (h && !h.startsWith("var(")) vars.push(`--ds-font-heading:${h}`);
  if (b && !b.startsWith("var(")) vars.push(`--ds-font-body:${b}`);
  if (num(t.headingWeight)) vars.push(`--ds-heading-weight:${Math.max(100, Math.min(900, Math.round(t.headingWeight / 100) * 100))}`);
  if (num(s.layout?.contentWidth)) vars.push(`--ds-content:${Math.max(600, Math.min(2400, s.layout!.contentWidth!))}px`);
  let out = vars.length ? `:root{${vars.join(";")}}` : "";
  if (num(t.baseSize)) out += `body{font-size:${Math.max(12, Math.min(24, t.baseSize))}px}`;
  return out;
}

/** The types whose markup carries a button (`.ds-btn`). */
const BUTTON_TYPES = new Set(["button", "buttons", "price-table", "cta", "flip-box", "form", "shop-grid", "shop-cart", "donate"]);

/** Buttons, form fields and the space between columns, after the type CSS of `types`. "" when nothing applies. */
export function siteTailCss(s: SiteSettings | undefined, types: Set<string>, withLayout: boolean): string {
  if (!s) return "";
  let out = "";
  const bt = s.buttons;
  if (bt && [...types].some((t) => BUTTON_TYPES.has(t))) {
    const d: string[] = [];
    if (num(bt.radius)) d.push(`border-radius:${Math.max(0, Math.min(200, bt.radius))}px`);
    if (num(bt.padY) || num(bt.padX)) d.push(`padding:${num(bt.padY) ? bt.padY : 12.8}px ${num(bt.padX) ? bt.padX : 22.4}px`);
    if (num(bt.weight)) d.push(`font-weight:${bt.weight}`);
    if (bt.caps === true) d.push("text-transform:uppercase");
    if (bt.caps === false) d.push("text-transform:none");
    const bg = cssColor(bt.background);
    if (bg) d.push(`background:${bg}`, `border-color:${bg}`);
    const fg = cssColor(bt.color);
    if (fg) d.push(`color:${fg}`);
    if (d.length) out += `.ds-btn{${d.join(";")}}`;
    const hv = cssColor(bt.hoverBackground);
    // The hover fill is a Filled button's only: an Outline or Text-only button keeps its clear background
    // under the pointer (DEFECT 13 Nov 2026, the IA site: "See what we do" filled orange on hover).
    if (hv) out += `@media (hover:hover){.ds-btn:not(.ds-outline,.ds-ghost):hover{background:${hv};border-color:${hv};filter:none}}`;
    // The Look and Size classes come again after, so an outline, small or large button keeps its own.
    if (d.length || hv) out += BUTTON_LOOK_CSS;
    // An Outline button's line is its words' color (the theme's action color), not the Filled color set
    // here (DEFECT 13 Nov 2026: Site settings > Buttons > Color drew every Outline button's border orange).
    if (bg) out += ".ds-btn:where(.ds-outline){border-color:var(--ds-action)}";
  }
  const f = s.forms;
  if (f && types.has("form")) {
    const d: string[] = [];
    if (num(f.radius)) d.push(`border-radius:${Math.max(0, Math.min(40, f.radius))}px`);
    const bc = cssColor(f.border);
    if (bc) d.push(`border-color:${bc}`);
    const bg = cssColor(f.background);
    if (bg) d.push(`background:${bg}`);
    if (d.length) out += `.ds-form input,.ds-form textarea,.ds-form select{${d.join(";")}}`;
  }
  if (withLayout && num(s.layout?.columnGap)) out += `.ds-in{gap:${Math.max(0, Math.min(200, s.layout!.columnGap!))}px}`;
  return out;
}

/** The site's settings, or undefined. */
export function settingsOf(site: DesignSite | undefined): SiteSettings | undefined {
  const s = (site as { settings?: SiteSettings } | undefined)?.settings;
  return s && typeof s === "object" ? s : undefined;
}
