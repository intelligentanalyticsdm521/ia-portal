/**
 * design/tokens.ts — brand kit + theme → CSS variables, and a style set →
 * CSS rules. The only place colors, fonts and breakpoints become CSS.
 *
 * Breakpoints are Elementor's (tablet ≤ 1024 px, phone ≤ 767 px), so the
 * responsive values on the live sites keep applying where they were set
 * (decision 7 of the 9 Oct scope). They are real MEDIA queries: the builder
 * preview is an iframe as wide as the device, so the canvas and the published
 * page read the same rules.
 */
import { fontStack, type BrandKit } from "../lib/brandKit";
import type { ColorValue, FlexSpec, Sides, StyleProps, StyleSet, ThemeRef } from "./schema";
import { otherScheme, paletteFor, PRESET_SHAPE, type Palette } from "./themes";

export const BP_TABLET = 1024;
export const BP_PHONE = 767;
export const MQ_TABLET = `@media (max-width:${BP_TABLET}px)`;
export const MQ_PHONE = `@media (max-width:${BP_PHONE}px)`;

/** Token name → CSS variable. "@primary" in a style means var(--ds-primary). */
export const COLOR_TOKENS: Readonly<Record<string, string>> = {
  "@primary": "var(--ds-primary)",
  "@secondary": "var(--ds-secondary)",
  "@brand-accent": "var(--ds-brand-accent)",
  "@brand-text": "var(--ds-brand-text)",
  "@action": "var(--ds-action)",
  "@on-action": "var(--ds-on-action)",
  "@accent": "var(--ds-accent)",
  "@accent-2": "var(--ds-accent-2)",
  "@text": "var(--ds-text)",
  "@muted": "var(--ds-muted)",
  "@bg": "var(--ds-bg)",
  "@surface": "var(--ds-surface)",
  "@border": "var(--ds-border)",
  "@cat-1": "var(--ds-cat-1)", "@cat-2": "var(--ds-cat-2)", "@cat-3": "var(--ds-cat-3)",
  "@cat-4": "var(--ds-cat-4)", "@cat-5": "var(--ds-cat-5)", "@cat-6": "var(--ds-cat-6)",
  "@white": "#fff",
  "@transparent": "transparent",
};

const LITERAL_COLOR = /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|transparent|currentColor|white|black)$/;

/** A color value as CSS, or "" when it is neither a token nor a safe literal. */
export function cssColor(v: ColorValue | undefined): string {
  if (!v) return "";
  const s = String(v).trim();
  if (s.startsWith("@")) return COLOR_TOKENS[s] ?? "";
  return LITERAL_COLOR.test(s) ? s : "";
}

export function isLiteralColor(v: unknown): boolean {
  return typeof v === "string" && !v.startsWith("@") && LITERAL_COLOR.test(v.trim()) && !/^(transparent|currentColor)$/i.test(v.trim());
}

const FONT_OK = /^[A-Za-z0-9 ,'"-]{1,120}$/;

export function cssFont(v: string | undefined): string {
  if (!v) return "";
  if (v === "heading") return "var(--ds-font-heading)";
  if (v === "body") return "var(--ds-font-body)";
  return FONT_OK.test(v) ? v : "";
}

/* ── Readable ink on a fill ──────────────────────────────────────────────── */

function luminance(hex: string): number | null {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const ch = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** White or near-black, whichever reads better on the fill. */
export function inkOn(fill: string): string {
  const l = luminance(fill);
  if (l === null) return "#fff";
  return l > 0.45 ? "#111" : "#fff";
}

/* ── The variable block ──────────────────────────────────────────────────── */

function roleVars(p: Palette): [string, string][] {
  return [
    ["bg", p.bg], ["surface", p.card], ["text", p["text-primary"]], ["muted", p["text-secondary"]],
    ["border", p.border], ["accent", p.accent], ["accent-2", p["filter-active"]],
    ["cat-1", p["cat-1"]], ["cat-2", p["cat-2"]], ["cat-3", p["cat-3"]],
    ["cat-4", p["cat-4"]], ["cat-5", p["cat-5"]], ["cat-6", p["cat-6"]],
  ];
}

/**
 * The action color (buttons, links, icons): the brand's primary when the
 * theme follows the brand AND it reads on this scheme's background (4.5:1, the
 * WCAG ratio for text: outline and text-only buttons are text); the theme's accent otherwise. So a
 * dark band never gets a dark-teal button it cannot show.
 */
function actionVars(theme: ThemeRef, kit: BrandKit, p: Palette): [string, string][] {
  const ratio = contrastRatio(kit.colours.primary, p.bg);
  const brand = theme.useBrandColors !== false && (ratio === null || ratio >= 4.5);
  const fill = brand ? kit.colours.primary : p.accent;
  return [
    ["action", brand ? "var(--ds-primary)" : "var(--ds-accent)"],
    ["on-action", inkOn(fill)],
  ];
}

/**
 * `:root` carries the brand and the theme; `.ds-invert` carries the other
 * scheme for a band the author flipped. Deterministic: fixed order.
 */
export function tokenCss(theme: ThemeRef, kit: BrandKit): string {
  const p = paletteFor(theme);
  const shape = PRESET_SHAPE[theme.preset];
  const brand: [string, string][] = [
    ["primary", kit.colours.primary], ["secondary", kit.colours.secondary],
    ["brand-accent", kit.colours.accent], ["brand-text", kit.colours.text],
    ["font-heading", fontStack(kit, "heading")], ["font-body", fontStack(kit, "body")],
  ];
  const all = [...brand, ...roleVars(p), ...actionVars(theme, kit, p), ...Object.entries(shape)];
  const root = `:root{${all.map(([k, v]) => `--ds-${k}:${v}`).join(";")}}`;
  const inv = otherScheme(theme);
  const ip = paletteFor(inv);
  const invert = `.ds-invert{${[...roleVars(ip), ...actionVars(inv, kit, ip)].map(([k, v]) => `--ds-${k}:${v}`).join(";")};background:var(--ds-bg);color:var(--ds-text)}`;
  return root + invert;
}

/* ── Style set → rules ───────────────────────────────────────────────────── */

function sides(prop: string, s: Sides | undefined): string[] {
  if (!s) return [];
  const out: string[] = [];
  for (const k of ["top", "right", "bottom", "left"] as const) {
    const v = s[k];
    if (typeof v === "number" && Number.isFinite(v)) out.push(`${prop}-${k}:${v}px`);
  }
  return out;
}

const SHADOW: Record<string, string> = {
  none: "none", sm: "0 1px 3px rgba(0,0,0,.12)", md: "0 6px 20px rgba(0,0,0,.12)", lg: "0 16px 40px rgba(0,0,0,.18)",
};

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** One device's props as declarations, in a fixed order. */
export function declarations(p: StyleProps | undefined): string[] {
  if (!p) return [];
  const d: string[] = [];
  const color = cssColor(p.color);
  if (color) d.push(`color:${color}`);
  const bg = cssColor(p.background);
  if (bg) d.push(`background-color:${bg}`);
  const ff = cssFont(p.fontFamily);
  if (ff) d.push(`font-family:${ff}`);
  if (num(p.fontSize)) d.push(`font-size:${p.fontSize}px`);
  if (num(p.fontWeight)) d.push(`font-weight:${p.fontWeight}`);
  if (num(p.lineHeight)) d.push(`line-height:${p.lineHeight}`);
  if (num(p.letterSpacing)) d.push(`letter-spacing:${p.letterSpacing}px`);
  if (p.textTransform) d.push(`text-transform:${p.textTransform}`);
  if (p.align) d.push(`text-align:${p.align}`);
  d.push(...sides("padding", p.padding), ...sides("margin", p.margin));
  if (num(p.radius)) d.push(`border-radius:${p.radius}px`);
  if (p.border && num(p.border.width)) {
    const bc = cssColor(p.border.color) || "currentColor";
    d.push(`border:${p.border.width}px ${p.border.style ?? "solid"} ${bc}`);
  }
  if (p.shadow && SHADOW[p.shadow]) d.push(`box-shadow:${SHADOW[p.shadow]}`);
  if (num(p.maxWidth)) d.push(`max-width:${p.maxWidth}px`, "margin-left:auto", "margin-right:auto");
  if (num(p.minHeight)) d.push(`min-height:${p.minHeight}px`);
  if (num(p.gap)) d.push(`gap:${p.gap}px`);
  if (p.hidden) d.push("display:none");
  // Added 28 Oct 2026 (Style and Advanced tabs); appended so older designs keep their bytes.
  if (p.fontStyle === "italic" || p.fontStyle === "normal") d.push(`font-style:${p.fontStyle}`);
  if (p.textDecoration === "none" || p.textDecoration === "underline" || p.textDecoration === "line-through") d.push(`text-decoration:${p.textDecoration}`);
  if (num(p.width)) d.push(`width:${p.width}px`, "max-width:100%");
  if (p.position === "relative" || p.position === "absolute") {
    d.push(`position:${p.position}`);
    if (p.position === "absolute") d.push(...(["top", "right", "bottom", "left"] as const).filter((k) => num(p.offset?.[k])).map((k) => `${k}:${p.offset![k]}px`));
  }
  if (num(p.zIndex)) d.push(`z-index:${Math.round(p.zIndex)}`);
  return d;
}

/** Flex container settings as declarations (sections, columns, Boxes). Absent props add nothing. */
export function flexDeclarations(f: FlexSpec | undefined, fallback: "row" | "column" = "column"): string[] {
  if (!f) return [];
  const J: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", between: "space-between", around: "space-around", evenly: "space-evenly" };
  const A: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
  const d: string[] = ["display:flex"];
  const dir = f.direction ?? fallback;
  d.push(`flex-direction:${dir}${f.reverse ? "-reverse" : ""}`);
  if (f.wrap !== undefined) d.push(`flex-wrap:${f.wrap ? "wrap" : "nowrap"}`);
  if (f.justify && J[f.justify]) d.push(`justify-content:${J[f.justify]}`);
  if (f.align && A[f.align]) d.push(`align-items:${A[f.align]}`);
  if (num(f.gap)) d.push(`gap:${Math.max(0, Math.min(200, f.gap))}px`);
  return d;
}

/**
 * Elementor's Hide on Desktop / Tablet / Mobile: each its own band, so hiding
 * on a tablet leaves the phone alone. "" when none is set.
 */
export function hideOnCss(selector: string, h: StyleSet["hideOn"]): string {
  if (!h) return "";
  let out = "";
  if (h.desktop) out += `@media (min-width:${BP_TABLET + 1}px){${selector}{display:none!important}}`;
  if (h.tablet) out += `@media (min-width:${BP_PHONE + 1}px) and (max-width:${BP_TABLET}px){${selector}{display:none!important}}`;
  if (h.phone) out += `${MQ_PHONE}{${selector}{display:none!important}}`;
  return out;
}

export interface RuleSet {
  base: string;
  tablet: string;
  phone: string;
}

/** The rules for one element, split by device so the compiler can group media queries. */
export function rulesFor(selector: string, style: StyleSet | undefined): RuleSet {
  const out: RuleSet = { base: "", tablet: "", phone: "" };
  if (!style) return out;
  // A background picture is drawn by the compiler as a sized, lazy <img>,
  // never as a CSS url(), so it gets srcset and does not block the paint.
  const b = declarations(style.base);
  if (b.length) out.base = `${selector}{${b.join(";")}}`;
  const t = declarations(style.tablet);
  if (t.length) out.tablet = `${selector}{${t.join(";")}}`;
  const ph = declarations(style.phone);
  if (ph.length) out.phone = `${selector}{${ph.join(";")}}`;
  return out;
}

/* ── Effects ─────────────────────────────────────────────────────────────── */

export const KEYFRAMES: Readonly<Record<string, string>> = {
  fade: "@keyframes ds-fade{from{opacity:0}to{opacity:1}}",
  rise: "@keyframes ds-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}",
  zoom: "@keyframes ds-zoom{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}",
  "slide-left": "@keyframes ds-slide-left{from{opacity:0;transform:translateX(32px)}to{opacity:1;transform:none}}",
  "slide-right": "@keyframes ds-slide-right{from{opacity:0;transform:translateX(-32px)}to{opacity:1;transform:none}}",
};

/**
 * An entrance effect, CSS only. "scroll" uses a view timeline where the
 * browser has one and simply shows the element where it does not; reduced
 * motion always shows it at once.
 */
export function animationCss(selector: string, a: StyleSet["animation"]): string {
  if (!a || !KEYFRAMES[a.name]) return "";
  const dur = num(a.duration) ? Math.max(100, Math.min(3000, a.duration)) : 600;
  const delay = num(a.delay) ? Math.max(0, Math.min(3000, a.delay)) : 0;
  if (a.trigger === "scroll") {
    return `@media (prefers-reduced-motion:no-preference){@supports (animation-timeline:view()){${selector}{animation:ds-${a.name} linear both;animation-timeline:view();animation-range:entry 0% cover 30%}}}`;
  }
  return `@media (prefers-reduced-motion:no-preference){${selector}{animation:ds-${a.name} ${dur}ms ease-out ${delay}ms both}}`;
}
