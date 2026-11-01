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
import type { DesignSite } from "./schema";
import { cssColor, cssFont } from "./tokens";
import { BUTTON_LOOK_CSS } from "./widgets/basic";

export interface GlobalColor {
  /** "@g1" .. "@g8": the token a style stores. */
  token: string;
  name: string;
  value: string;
}

export interface SiteSettings {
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
    if (hv) out += `@media (hover:hover){.ds-btn:hover{background:${hv};border-color:${hv};filter:none}}`;
    // The Look and Size classes come again after, so an outline, small or large button keeps its own.
    if (d.length || hv) out += BUTTON_LOOK_CSS;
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
