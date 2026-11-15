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
import type { ColorValue, FlexSpec, Glow, Sides, StyleProps, StyleSet, ThemeRef } from "./schema";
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
  // Site settings > Colors (item 24): the website's own named colors; one removed falls back to the text color.
  "@g1": "var(--ds-g1,currentColor)", "@g2": "var(--ds-g2,currentColor)", "@g3": "var(--ds-g3,currentColor)", "@g4": "var(--ds-g4,currentColor)",
  "@g5": "var(--ds-g5,currentColor)", "@g6": "var(--ds-g6,currentColor)", "@g7": "var(--ds-g7,currentColor)", "@g8": "var(--ds-g8,currentColor)",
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
  const unit = s.unit && ["px", "%", "em", "rem", "vw"].includes(s.unit) ? s.unit : "px";
  for (const k of ["top", "right", "bottom", "left"] as const) {
    const v = s[k];
    if (typeof v === "number" && Number.isFinite(v)) out.push(`${prop}-${k}:${v}${unit}`);
    else if (v === "auto" && prop === "margin") out.push(`margin-${k}:auto`);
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
  // A max width set before 1 Nov 2026 centers the box (its bytes stay); one set with a unit or with Align self
  // does not, so a narrow box can sit left, center or right (parity spec item 5, C4). That one is written below.
  if (num(p.maxWidth) && !p.maxWidthUnit && !p.alignSelf && !p.widthMode) d.push(`max-width:${p.maxWidth}px`, "margin-left:auto", "margin-right:auto");
  if (num(p.minHeight)) d.push(`min-height:${p.minHeight}px`);
  if (num(p.gap)) d.push(`gap:${p.gap}px`);
  if (p.hidden) d.push("display:none");
  // Added 28 Oct 2026 (Style and Advanced tabs); appended so older designs keep their bytes.
  if (p.fontStyle === "italic" || p.fontStyle === "normal") d.push(`font-style:${p.fontStyle}`);
  if (p.textDecoration === "none" || p.textDecoration === "underline" || p.textDecoration === "line-through") d.push(`text-decoration:${p.textDecoration}`);
  if (num(p.width) && !p.widthMode) d.push(`width:${p.width}px`, "max-width:100%");
  if (p.position === "relative" || p.position === "absolute") {
    d.push(`position:${p.position}`);
    if (p.position === "absolute") d.push(...(["top", "right", "bottom", "left"] as const).filter((k) => num(p.offset?.[k])).map((k) => `${k}:${p.offset![k]}px`));
  }
  // Sticky (item 27, S7): stays at the top of the screen while the page scrolls, above what passes under it.
  if (p.position === "sticky") d.push("position:sticky", `top:${num(p.offset?.top) ? p.offset!.top : 0}px`);
  if (num(p.zIndex)) d.push(`z-index:${Math.round(p.zIndex)}`);
  else if (p.position === "sticky") d.push("z-index:50");
  d.push(...layoutDeclarations(p), ...lookDeclarations(p));
  return d;
}

const UNIT_OK = new Set(["px", "%", "vw", "em", "rem", "vh"]);
const unitOf = (u: string | undefined, fallback = "px") => (u && UNIT_OK.has(u) ? u : fallback);
const ALIGN_SELF: Record<string, string> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline" };

/** Advanced > Layout (1 Nov 2026, parity spec item 5): Width, Align self, Max width with a unit. */
export function layoutDeclarations(p: StyleProps): string[] {
  const d: string[] = [];
  if (p.widthMode === "full") d.push("width:100%", "max-width:100%");
  else if (p.widthMode === "inline") d.push("width:fit-content");
  else if (p.widthMode === "custom" && num(p.width)) d.push(`width:${p.width}${unitOf(p.widthUnit)}`, "max-width:100%");
  if (p.alignSelf && ALIGN_SELF[p.alignSelf]) {
    // align-self places the box across a column (stacked) or a Container; justify-self does the same in a grid.
    d.push(`align-self:${ALIGN_SELF[p.alignSelf]}`, `justify-self:${p.alignSelf === "start" ? "start" : p.alignSelf === "end" ? "end" : p.alignSelf === "center" ? "center" : "stretch"}`);
    if (p.alignSelf === "stretch" && !p.widthMode) d.push("width:auto");
  }
  if (num(p.maxWidth) && (p.maxWidthUnit || p.alignSelf || p.widthMode)) d.push(`max-width:${p.maxWidth}${unitOf(p.maxWidthUnit)}`);
  return d;
}

/** Style additions (items 9, 11, 15): size unit, word spacing, text shadow, opacity, filters, gradient, custom shadow, transform. */
export function lookDeclarations(p: StyleProps): string[] {
  const d: string[] = [];
  if (num(p.fontSize) && p.fontSizeUnit && p.fontSizeUnit !== "px" && UNIT_OK.has(p.fontSizeUnit)) d.push(`font-size:${p.fontSize}${p.fontSizeUnit}`);
  if (num(p.wordSpacing)) d.push(`word-spacing:${p.wordSpacing}px`);
  if (p.textShadow && num(p.textShadow.blur)) d.push(`text-shadow:${p.textShadow.x || 0}px ${p.textShadow.y || 0}px ${p.textShadow.blur}px ${cssColor(p.textShadow.color) || "rgba(0,0,0,.3)"}`);
  if (num(p.opacity)) d.push(`opacity:${Math.max(0, Math.min(1, p.opacity))}`);
  const f = p.filter;
  if (f) {
    const parts: string[] = [];
    if (num(f.blur) && f.blur) parts.push(`blur(${f.blur}px)`);
    if (num(f.brightness) && f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
    if (num(f.contrast) && f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
    if (num(f.saturate) && f.saturate !== 100) parts.push(`saturate(${f.saturate}%)`);
    if (num(f.hue) && f.hue) parts.push(`hue-rotate(${f.hue}deg)`);
    if (num(f.grayscale) && f.grayscale) parts.push(`grayscale(${f.grayscale}%)`);
    if (parts.length) d.push(`filter:${parts.join(" ")}`);
  }
  // Glows over the gradient over the color, one background-image (G7); a gradient alone keeps its bytes.
  const layers = [...(Array.isArray(p.glows) ? p.glows.slice(0, 4).map(glowLayer) : []), gradientLayer(p.gradient)].filter(Boolean);
  if (layers.length) d.push(`background-image:${layers.join(",")}`);
  // Text gradient (11 Nov 2026 port): the words cut out of a gradient.
  if (p.textGradient) {
    const a = cssColor(p.textGradient.from), b = cssColor(p.textGradient.to);
    if (a && b) d.push(`background-image:${p.textGradient.kind === "radial" ? `radial-gradient(circle,${a},${b})` : `linear-gradient(${num(p.textGradient.angle) ? p.textGradient.angle : 180}deg,${a},${b})`}`, "-webkit-background-clip:text", "background-clip:text", "-webkit-text-fill-color:transparent");
  }
  if (p.boxShadow && num(p.boxShadow.blur)) {
    const s = p.boxShadow;
    d.push(`box-shadow:${s.inset ? "inset " : ""}${s.x || 0}px ${s.y || 0}px ${s.blur}px ${s.spread || 0}px ${cssColor(s.color) || "rgba(0,0,0,.2)"}`);
  }
  const t = p.transform;
  if (t) {
    const parts: string[] = [];
    if (num(t.x) || num(t.y)) parts.push(`translate(${t.x || 0}px,${t.y || 0}px)`);
    if (num(t.rotate) && t.rotate) parts.push(`rotate(${t.rotate}deg)`);
    if (num(t.scale) && t.scale !== 1) parts.push(`scale(${t.scale})`);
    if (parts.length) d.push(`transform:${parts.join(" ")}`);
  }
  if (num(p.height) && p.height > 0) d.push(`height:${p.height}px`);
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

/* ── Gradients and glows (G7, 12 Nov 2026) ─────────────────────────────── */

const pct = (v: unknown, fallback: number) => (num(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback);

/** A glow's color at its strength (100 = the color as it is). */
function glowColor(c: string, strength: number | undefined): string {
  return num(strength) && strength < 100 ? `color-mix(in srgb,${c} ${Math.max(0, Math.round(strength))}%,transparent)` : c;
}

/** One glow as a CSS layer, or "" when its color is not a token or a safe literal. */
export function glowLayer(g: Glow): string {
  const c = cssColor(g.color);
  if (!c) return "";
  const w = num(g.width) ? Math.max(20, Math.min(4000, Math.round(g.width))) : 600;
  const h = num(g.height) ? Math.max(20, Math.min(4000, Math.round(g.height))) : w;
  return `radial-gradient(${w}px ${h}px at ${pct(g.x, 50)}% ${pct(g.y, 50)}%,${glowColor(c, g.strength)},transparent ${pct(g.fade, 60)}%)`;
}

/** The gradient as a CSS layer, or "" (a linear one with two colors and no type is the bytes it always was). */
export function gradientLayer(g: StyleProps["gradient"]): string {
  if (!g) return "";
  const a = cssColor(g.from), b = cssColor(g.to);
  if (!a || !b) return "";
  const v = cssColor(g.via);
  const stops = v ? `${a},${v},${b}` : `${a},${b}`;
  if (g.type === "radial") return `radial-gradient(circle at ${pct(g.at?.x, 50)}% ${pct(g.at?.y, 50)}%,${stops})`;
  // The 11 Nov 2026 port's radial (kind only): from the middle, the bytes it always wrote.
  if (g.kind === "radial") return `radial-gradient(circle,${stops})`;
  return `linear-gradient(${num(g.angle) ? g.angle : 180}deg,${stops})`;
}

/* ── Hover (parity spec item 9) ──────────────────────────────────────────── */

const HOVER_MOVE: Record<string, string> = {
  grow: "transform:scale(1.08)", shrink: "transform:scale(.92)", push: "transform:scale(.95)", skew: "transform:skew(-8deg)",
  rotate: "transform:rotate(4deg)", float: "transform:translateY(-6px)",
};
const HOVER_KEYFRAMES: Record<string, string> = {
  pulse: "@keyframes ds-h-pulse{50%{transform:scale(1.06)}}",
  bob: "@keyframes ds-h-bob{50%{transform:translateY(-6px)}}",
  hang: "@keyframes ds-h-hang{50%{transform:translateY(6px)}}",
};

/**
 * The Hover tab as CSS: the hover look inside @media (hover:hover), so a
 * phone never keeps a stuck hover; the animation only without reduced
 * motion; the transition on the element itself. "" when nothing is set.
 */
export function hoverCss(selector: string, style: StyleSet | undefined): { base: string; raw: string; keyframe?: string } {
  if (!style) return { base: "", raw: "" };
  const spin = hoverSpinCss(selector, style);
  const look = declarations(style.hover);
  const anim = style.hoverAnimation;
  if (!look.length && !anim && !num(style.transition)) return spin ? { base: spin.base, raw: spin.raw, keyframe: "hv-spin" } : { base: "", raw: "" };
  const ms = num(style.transition) ? Math.max(0, Math.min(3000, Math.round(style.transition))) : 300;
  const base = `${selector}{transition:all ${ms}ms ease}`;
  let raw = look.length ? `@media (hover:hover){${selector}:hover{${look.join(";")}}}` : "";
  if (anim && HOVER_MOVE[anim]) raw += `@media (hover:hover) and (prefers-reduced-motion:no-preference){${selector}:hover{${HOVER_MOVE[anim]}}}`;
  else if (anim && HOVER_KEYFRAMES[anim]) raw += `@media (hover:hover) and (prefers-reduced-motion:no-preference){${HOVER_KEYFRAMES[anim]}${selector}:hover{animation:ds-h-${anim} 1s ease-in-out infinite}}`;
  return spin ? { base: base + spin.base, raw: raw + spin.raw, keyframe: "hv-spin" } : { base, raw };
}

/** The class an element with a Spinning gradient border carries (its shared look is AMBIENT_KEYFRAMES["hv-spin"]). */
export const SPIN_CLASS = "ds-spin";

/** Its own color, then the others (up to three; none: the Brand kit's primary and accent), as the conic gradient's stops. */
export function hoverSpinColors(style: StyleSet | undefined): { own: string; stops: string } | null {
  const hs = style?.hoverSpin;
  if (!hs) return null;
  const p = style?.base;
  const own = cssColor(hs.color) || cssColor(p?.boxShadow?.color) || (p?.border && num(p.border.width) && p.border.width > 0 ? cssColor(p.border.color) : "") || "var(--ds-action)";
  const more = (Array.isArray(hs.colors) ? hs.colors : []).map((c) => cssColor(c)).filter(Boolean).slice(0, 3);
  return { own, stops: [own, ...(more.length ? more : ["var(--ds-primary)", "var(--ds-accent)"]), own].join(",") };
}

/**
 * Style > Hover > Spinning gradient border (15 Nov 2026, getida.ai's product cards, the approved mockup's
 * .fx-spin): the element's colors on its own variable and its hover shadow, which keeps its own Box shadow (a
 * card's colored top line) under the glow. The border itself is the shared .ds-spin look. null when unset.
 */
function hoverSpinCss(selector: string, style: StyleSet): { base: string; raw: string } | null {
  const c = hoverSpinColors(style);
  if (!c) return null;
  const p = style.base;
  const ownShadow = declarations(p?.boxShadow ? { boxShadow: p.boxShadow } : undefined).map((d) => d.replace(/^box-shadow:/, ""))[0];
  const glow = `0 16px 40px color-mix(in srgb,${c.own} 35%,transparent)`;
  return {
    base: `${selector}{--ds-spin:${c.stops}${placed(p).length ? ";position:relative" : ""}}`,
    raw: `@media (hover:hover) and (pointer:fine){${selector}:hover{box-shadow:${ownShadow ? `${ownShadow},` : ""}${glow}}}`,
  };
}

/* ── Effects ─────────────────────────────────────────────────────────────── */

export const KEYFRAMES: Readonly<Record<string, string>> = {
  fade: "@keyframes ds-fade{from{opacity:0}to{opacity:1}}",
  rise: "@keyframes ds-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}",
  zoom: "@keyframes ds-zoom{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}",
  "slide-left": "@keyframes ds-slide-left{from{opacity:0;transform:translateX(32px)}to{opacity:1;transform:none}}",
  "slide-right": "@keyframes ds-slide-right{from{opacity:0;transform:translateX(-32px)}to{opacity:1;transform:none}}",
  // Added 1 Nov 2026 (parity spec item 27).
  fall: "@keyframes ds-fall{from{opacity:0;transform:translateY(-24px)}to{opacity:1;transform:none}}",
  "zoom-out": "@keyframes ds-zoom-out{from{opacity:0;transform:scale(1.08)}to{opacity:1;transform:none}}",
  bounce: "@keyframes ds-bounce{0%{opacity:0;transform:translateY(32px)}60%{opacity:1;transform:translateY(-8px)}80%{transform:translateY(3px)}to{opacity:1;transform:none}}",
  flip: "@keyframes ds-flip{from{opacity:0;transform:perspective(600px) rotateX(70deg)}to{opacity:1;transform:none}}",
  turn: "@keyframes ds-turn{from{opacity:0;transform:rotate(-8deg) scale(.96)}to{opacity:1;transform:none}}",
  // Word by word (15 Nov 2026, getida.ai's approved hero): each word rises out of a soft blur.
  words: "@keyframes ds-words{from{opacity:0;transform:translateY(.45em);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}",
};

/**
 * An entrance effect, CSS only. "scroll" uses a view timeline where the
 * browser has one and simply shows the element where it does not; reduced
 * motion always shows it at once.
 */
export function animationCss(selector: string, a: StyleSet["animation"]): string {
  if (!a || !KEYFRAMES[a.name]) return "";
  if (a.name === "words") return wordsCss(selector, a);
  const t = entranceTiming(a);
  if (a.trigger === "scroll") {
    return `@media (prefers-reduced-motion:no-preference){@supports (animation-timeline:view()){${selector}{animation:ds-${a.name} linear both;animation-timeline:view();animation-range:entry 0% cover ${t.range}%}}}`;
  }
  return `@media (prefers-reduced-motion:no-preference){${selector}{animation:ds-${a.name} ${t.dur}ms ease-out ${t.delay}ms both}}`;
}

/**
 * Word by word: how long each word takes and the step between words. Normal is the approved mockup's
 * 0.7 s a word, 110 ms apart; Fast and Slow keep the same proportions. Plays once, when the page opens.
 */
export function wordsTiming(a: NonNullable<StyleSet["animation"]>): { dur: number; step: number; delay: number } {
  const d = num(a.duration) ? Math.max(100, Math.min(3000, a.duration)) : 600;
  const dur = Math.round((d * 7) / 6);
  return { dur, step: Math.round((dur * 11) / 70), delay: num(a.delay) ? Math.max(0, Math.min(3000, a.delay)) : 0 };
}

/**
 * Word by word on a Heading: its words (each a .ds-w with its place in --i, design/widgets/basic.ts) rise into
 * place in turn; highlighted words that do not draw in (.ds-wh) come last, as one. Visitors who ask for less
 * motion read plain words.
 */
function wordsCss(selector: string, a: NonNullable<StyleSet["animation"]>): string {
  const t = wordsTiming(a);
  const play = `animation:ds-words ${t.dur}ms cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i) * ${t.step}ms${t.delay ? ` + ${t.delay}ms` : ""})`;
  return `@media (prefers-reduced-motion:no-preference){${selector} .ds-w{display:inline-block;${play}}${selector} .ds-wh{${play}}}`;
}

function entranceTiming(a: NonNullable<StyleSet["animation"]>): { dur: number; delay: number; range: number } {
  const dur = num(a.duration) ? Math.max(100, Math.min(3000, a.duration)) : 600;
  const delay = num(a.delay) ? Math.max(0, Math.min(3000, a.delay)) : 0;
  // Speed on scroll: how far into the screen it has fully arrived (Fast 15%, Normal 30%, Slow 50%).
  const range = num(a.duration) && a.duration >= 1000 ? 50 : num(a.duration) && a.duration <= 300 ? 15 : 30;
  return { dur, delay, range };
}

/* ── Ambient effects (15 Nov 2026) ───────────────────────────────────────── */

/**
 * The keyframes an ambient effect plays, written into the page only when one
 * uses it. Movement is `translate` (a transform: it never moves the layout,
 * and it adds to the element's own Transform and entrance effect instead of
 * replacing them); the rest repaint the background or the shadow only.
 */
export const AMBIENT_KEYFRAMES: Readonly<Record<string, string>> = {
  "am-sweep": "@keyframes ds-am-sweep{to{background-position:-200% 0}}",
  "am-glow-bold": "@keyframes ds-am-glow-bold{50%{box-shadow:0 0 34px 6px var(--ds-am-glow)}}",
  "am-glow-subtle": "@keyframes ds-am-glow-subtle{50%{box-shadow:0 0 18px 1px var(--ds-am-glow)}}",
  "am-float-bold": "@keyframes ds-am-float-bold{0%,100%{translate:0 0}50%{translate:0 -10px}}",
  "am-float-subtle": "@keyframes ds-am-float-subtle{0%,100%{translate:0 0}50%{translate:0 -4px}}",
  "am-drift": "@keyframes ds-am-drift{from{background-position:0% 50%}to{background-position:100% 50%}}",
  // Added 15 Nov 2026 (IA's approved quiet effects, MOCKUP_IA_SUBTLE_EFFECTS_2026-11-15 v4): each plays on a
  // layer of its own (::before or ::after), moved with transform and opacity only, so the element never repaints.
  "am-light": "@keyframes ds-am-light{0%{transform:translate(-12%,-6%) scale(1)}50%{transform:translate(8%,4%) scale(1.08)}100%{transform:translate(16%,-8%) scale(1)}}",
  "am-ring": "@keyframes ds-am-ring{0%{opacity:.9;transform:scale(.85)}35%{opacity:0;transform:scale(1.35)}100%{opacity:0}}",
  "am-sheen": "@keyframes ds-am-sheen{0%,70%{transform:translateX(-150%)}100%{transform:translateX(325%)}}",
  // Added 15 Nov 2026 (getida.ai's approved bold effects, MOCKUP_GETIDA_BOLD_EFFECTS_2026-11-15): the mockup's own keyframes.
  "am-glow-ring-bold": "@keyframes ds-am-glow-ring-bold{50%{box-shadow:0 0 34px 8px var(--ds-am-glow),0 0 0 5px var(--ds-am-ring)}}",
  "am-glow-ring-subtle": "@keyframes ds-am-glow-ring-subtle{50%{box-shadow:0 0 22px 3px var(--ds-am-glow),0 0 0 3px var(--ds-am-ring)}}",
  "am-aurora": "@keyframes ds-am-au1{0%{transform:translate(0,0) scale(1)}50%{transform:translate(-34%,22%) scale(1.15)}100%{transform:translate(-10%,40%) scale(.92)}}"
    + "@keyframes ds-am-au2{0%{transform:translate(0,0) scale(1)}50%{transform:translate(55%,-30%) scale(1.2)}100%{transform:translate(90%,-6%) scale(1)}}"
    + "@keyframes ds-am-au3{0%{transform:translate(0,0)}50%{transform:translate(-60%,-40%) scale(1.25)}100%{transform:translate(-20%,-70%)}}",
  // Spinning gradient border (Style > Hover): the shared look of every .ds-spin, written once a page. The border is a
  // conic gradient masked to a 2.5 px ring that turns (a registered angle); it shows while the pointer is over it.
  "hv-spin": '@property --ds-a{syntax:"<angle>";inherits:false;initial-value:0deg}'
    + '.ds-spin::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2.5px;background:conic-gradient(from var(--ds-a),var(--ds-spin));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:0;transition:opacity .3s;pointer-events:none}'
    + "@media (prefers-reduced-motion:no-preference){.ds-spin::after{animation:ds-hv-spin 2.6s linear infinite}@keyframes ds-hv-spin{to{--ds-a:360deg}}}"
    + "@media (hover:hover) and (pointer:fine){.ds-spin:hover::after{opacity:1}}",
};

/** The order the panel lists them (design/ambientEffects.ts AMBIENT_EFFECTS). */
export const AMBIENT_NAMES = ["shimmer", "sheen", "glow", "ring", "float", "drift", "light", "shine", "aurora"] as const;

/** The effects that play on a layer of their own (a pseudo-element), so the element's own animation stays the entrance effect's. */
export const AMBIENT_LAYERED: ReadonlySet<string> = new Set(["light", "ring", "sheen"]);

/** The background layers an element's own look paints (Glows over the gradient), as lookDeclarations writes them. */
function ownLayers(p: StyleProps | undefined): string[] {
  if (!p) return [];
  return [...(Array.isArray(p.glows) ? p.glows.slice(0, 4).map(glowLayer) : []), gradientLayer(p.gradient)].filter(Boolean);
}

const lighter = (c: string) => `color-mix(in srgb,${c} 40%,#fff)`;

/** A color without its own see-through part (rgba(139,61,255,.45) -> rgb(139,61,255); #RRGGBBAA -> #RRGGBB), so a strength can be set on it. */
export function solid(c: string): string {
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*[\d.]+%?\s*)?\)$/i.exec(c);
  if (m) return `rgb(${m[1]},${m[2]},${m[3]})`;
  if (/^#[0-9a-f]{8}$/i.test(c)) return c.slice(0, 7);
  if (/^#[0-9a-f]{4}$/i.test(c)) return c.slice(0, 4);
  return c;
}

/**
 * What one ambient effect adds: declarations (only while motion is allowed),
 * one entry for the animation list, and its keyframes' key. null when it is
 * not set, unknown, or has nothing to play on (Gradient drift with no
 * gradient, Border shine with no border or fill).
 */
export interface AmbientParts {
  decls: string[];
  anim: string;
  keyframe: string;
  /** A layered effect (Moving light, Ring, Sheen): the pseudo-element it plays on and that layer's own declarations; `anim` is the layer's. */
  layer?: { pseudo: "::before" | "::after"; decls: string[] };
}

/** Start after (s), 0-30, as an animation delay ("" when none: the bytes as before). */
function ambientDelay(v: unknown): string {
  if (!num(v) || v <= 0) return "";
  return ` ${Math.round(Math.min(30, v) * 100) / 100}s`;
}

/** A layered effect needs a box to place its layer in: the element's own position, else relative (which does not move it). */
const placed = (p: StyleProps | undefined) => (p?.position === "relative" || p?.position === "absolute" || p?.position === "sticky" ? [] : ["position:relative"]);

export function ambientParts(style: StyleSet | undefined): AmbientParts | null {
  const am = style?.ambient;
  if (!am || !(AMBIENT_NAMES as readonly string[]).includes(am.name)) return null;
  const r = ambientBase(style, am);
  if (!r) return null;
  const delay = ambientDelay(am.delay);
  if (!delay) return r;
  // "name 7s ease-in-out infinite" -> "name 7s ease-in-out 1.5s infinite": the delay is the second time in the list.
  return { ...r, anim: r.anim.replace(/^(\S+ \S+s \S+(?:\([^)]*\))?)/, `$1${delay}`) };
}

function ambientBase(style: StyleSet | undefined, am: NonNullable<StyleSet["ambient"]>): AmbientParts | null {
  const bold = am.strength === "bold";
  const p = style?.base;
  const layers = ownLayers(p);
  const tgA = cssColor(p?.textGradient?.from), tgB = cssColor(p?.textGradient?.to);
  const textGradient = !!(tgA && tgB);
  switch (am.name) {
    case "shimmer": {
      if (textGradient) {
        // The words: getida.ai's headline gradient sliding through (bold adds the lighter ends).
        const img = bold ? `linear-gradient(90deg,${lighter(tgA)},${tgA},${tgB},${lighter(tgB)},${lighter(tgA)})` : `linear-gradient(90deg,${tgA},${tgB},${tgA})`;
        return { decls: [`background-image:${img}`, "background-size:200% 100%"], anim: `ds-am-sweep ${bold ? 9 : 16}s linear infinite`, keyframe: "am-sweep" };
      }
      // The box: a band of light over its own background.
      const sweep = `linear-gradient(100deg,transparent 35%,rgba(255,255,255,${bold ? ".35" : ".14"}) 50%,transparent 65%)`;
      return {
        decls: [`background-image:${[sweep, ...layers].join(",")}`, `background-size:200% 100%${",100% 100%".repeat(layers.length)}`],
        anim: `ds-am-sweep ${bold ? 6 : 11}s linear infinite`, keyframe: "am-sweep",
      };
    }
    case "glow": {
      const c = cssColor(p?.boxShadow?.color) || (Array.isArray(p?.glows) ? cssColor(p!.glows[0]?.color) : "") || "var(--ds-primary)";
      const ring = cssColor(am.color);
      if (ring) {
        // Glow pulse with a ring (getida.ai's Start free, the approved mockup's glowp): the glow in its color at full
        // strength (75%, its own see-through part set aside) and a ring of the ring color, every 2.6 s (Subtle: softer, 4.2 s).
        const k = `am-glow-ring-${bold ? "bold" : "subtle"}`;
        return {
          decls: [`--ds-am-glow:color-mix(in srgb,${solid(c)} ${bold ? 75 : 50}%,transparent)`, `--ds-am-ring:color-mix(in srgb,${solid(ring)} ${bold ? 35 : 22}%,transparent)`],
          anim: `ds-${k} ${bold ? "2.6" : "4.2"}s ease-in-out infinite`, keyframe: k,
        };
      }
      return { decls: [`--ds-am-glow:color-mix(in srgb,${c} ${bold ? 60 : 35}%,transparent)`], anim: `ds-am-glow-${bold ? "bold" : "subtle"} ${bold ? "5.5" : 8}s ease-in-out infinite`, keyframe: `am-glow-${bold ? "bold" : "subtle"}` };
    }
    case "float":
      return { decls: [], anim: `ds-am-float-${bold ? "bold" : "subtle"} ${bold ? 7 : 10}s ease-in-out infinite`, keyframe: `am-float-${bold ? "bold" : "subtle"}` };
    case "drift":
      if (!layers.length && !textGradient) return null;
      return { decls: [`background-size:${bold ? "200% 200%" : "140% 140%"}`], anim: `ds-am-drift ${bold ? 18 : 32}s ease-in-out infinite alternate`, keyframe: "am-drift" };
    case "shine": {
      const b = p?.border;
      const bg = cssColor(p?.background);
      if (!b || !num(b.width) || b.width <= 0 || (b.style && b.style !== "solid") || textGradient || (!bg && !layers.length)) return null;
      // The fill is painted inside the border, the border's color under a moving light in the border itself.
      const bc = cssColor(b.color) || "currentColor";
      const fills = [...layers, ...(bg ? [`linear-gradient(${bg},${bg})`] : [])];
      const light = `linear-gradient(100deg,transparent 40%,rgba(255,255,255,${bold ? ".9" : ".45"}) 50%,transparent 60%)`;
      const list = (inner: string, outer: string[]) => [...fills.map(() => inner), ...outer].join(",");
      return {
        decls: [
          "border-color:transparent",
          `background-image:${[...fills, light, `linear-gradient(${bc},${bc})`].join(",")}`,
          `background-origin:${list("padding-box", ["border-box", "border-box"])}`,
          `background-clip:${list("padding-box", ["border-box", "border-box"])}`,
          `background-size:${list("100% 100%", ["200% 100%", "100% 100%"])}`,
        ],
        anim: `ds-am-sweep ${bold ? 4 : 8}s linear infinite`, keyframe: "am-sweep",
      };
    }
    case "light": {
      // Moving light (IA's approved hero, 15 Nov 2026): the Glows leave the element's own background and are drawn,
      // softened (blur 8px), on a layer behind what it holds, larger than the box (inset -15%), moved with transform.
      const glows = Array.isArray(p?.glows) ? p!.glows.slice(0, 4).map(glowLayer).filter(Boolean) : [];
      if (!glows.length) return null;
      const g = gradientLayer(p?.gradient);
      return {
        decls: [...placed(p), "isolation:isolate", "overflow:hidden", "overflow:clip", `background-image:${g || "none"}`],
        anim: `ds-am-light ${bold ? 6 : 10}s ease-in-out infinite alternate`, keyframe: "am-light",
        layer: { pseudo: "::before", decls: ['content:""', "position:absolute", "inset:-15%", "z-index:-1", "pointer-events:none", "filter:blur(8px)", `background:${glows.join(",")}`] },
      };
    }
    case "ring": {
      // Steps glow in turn (IA's first-call card): a ring 4px outside it, in its shape, spreads out and fades.
      const c = cssColor(am.color) || (p?.border && num(p.border.width) && p.border.width > 0 ? cssColor(p.border.color) : "") || "var(--ds-action)";
      return {
        decls: placed(p),
        anim: `ds-am-ring 6s ease-out infinite`, keyframe: "am-ring",
        layer: { pseudo: "::after", decls: ['content:""', "position:absolute", "inset:-4px", "border-radius:inherit", `border:${bold ? 3 : 2}px solid color-mix(in srgb,${c} ${bold ? 70 : 45}%,transparent)`, "opacity:0", "pointer-events:none"] },
      };
    }
    case "sheen": {
      // Button sheen (IA's Book a call): it holds for 70% of the time, then a light sweeps across, over the words.
      return {
        decls: [...placed(p), "overflow:hidden"],
        anim: `ds-am-sheen ${bold ? 5 : 7}s ease-in-out infinite`, keyframe: "am-sheen",
        layer: { pseudo: "::after", decls: ['content:""', "position:absolute", "top:0", "bottom:0", "left:0", "width:40%", `background:linear-gradient(100deg,transparent,rgba(255,255,255,${bold ? ".65" : ".45"}),transparent)`, "transform:translateX(-150%)", "pointer-events:none"] },
      };
    }
  }
  return null;
}

/**
 * The Motion effects as CSS when an ambient effect is set: everything inside
 * prefers-reduced-motion:no-preference, so reduced motion shows the element
 * still, as designed. An entrance effect on the same element plays first in
 * the same animation list (one `animation` declaration, so neither cancels
 * the other). null when there is no ambient effect to play: the caller then
 * writes the entrance effect alone, the bytes it always wrote.
 */
export function ambientCss(selector: string, style: StyleSet | undefined, host: AmbientHost = "widget"): { css: string; keyframe: string } | null {
  if (style?.ambient?.name === "aurora") return host === "widget" ? null : auroraCss(selector, style, host);
  const am = ambientParts(style);
  if (!am) return null;
  const words = style?.animation?.name === "words" ? style.animation : undefined;
  const a = style?.animation && KEYFRAMES[style.animation.name] && !words ? style.animation : undefined;
  // Word by word plays on the heading's words, never on the element itself: written on its own after the ambient effect.
  const tail = words ? animationCss(selector, words) : "";
  if (am.layer) {
    // A layered effect plays on its own layer: the element keeps its own animation for the entrance effect, written as always.
    const own = am.decls.length ? `${selector}{${am.decls.join(";")}}` : "";
    const layer = `${selector}${am.layer.pseudo}{${am.layer.decls.join(";")};animation:${am.anim}}`;
    return { css: `@media (prefers-reduced-motion:no-preference){${own}${layer}}${a ? animationCss(selector, a) : ""}${tail}`, keyframe: am.keyframe };
  }
  const decls = am.decls.length ? `${am.decls.join(";")};` : "";
  // Shimmer on a heading's gradient Highlight (getida.ai's "AI on every one", 15 Nov 2026): a glint of light
  // sweeps through the highlighted words; the box band plays only where there is no highlight.
  const p = style?.base;
  const hlShimmer = style?.ambient?.name === "shimmer" && !(cssColor(p?.textGradient?.from) && cssColor(p?.textGradient?.to));
  let hl = "";
  if (hlShimmer) {
    const bold = style?.ambient?.strength === "bold";
    hl = `${selector} .ds-hl-g{background-image:linear-gradient(100deg,transparent 40%,rgba(255,255,255,${bold ? ".6" : ".3"}) 50%,transparent 60%),var(--ds-hl);background-size:200% 100%,100% 100%;animation:ds-am-sweep ${bold ? 9 : 16}s linear infinite}`;
    selector = `${selector}:not(:has(.ds-hl-g))`;
  }
  let inner = "";
  if (!a) inner = `${selector}{${decls}animation:${am.anim}}`;
  else {
    const t = entranceTiming(a);
    inner = a.trigger === "scroll"
      ? `${selector}{${decls}animation:${am.anim}}@supports (animation-timeline:view()){${selector}{animation:ds-${a.name} linear both,${am.anim};animation-timeline:view(),auto;animation-range:entry 0% cover ${t.range}%,normal}}`
      : `${selector}{${decls}animation:ds-${a.name} ${t.dur}ms ease-out ${t.delay}ms both,${am.anim}}`;
  }
  return { css: `@media (prefers-reduced-motion:no-preference){${hl}${inner}}${tail}`, keyframe: am.keyframe };
}

/** What an ambient effect sits on: Aurora needs a section or a column (the compiler draws its layer of light in them). */
export type AmbientHost = "section" | "column" | "widget";

/** The class of Aurora's layer of light (three soft shapes), drawn first inside the section or column (design/compile.ts). */
export const AURORA_CLASS = "ds-au";
export const AURORA_HTML = '<div class="ds-au" aria-hidden="true"><i></i><i></i><i></i></div>';

/** The approved mockup's three shapes (.aurora .a1-.a3): where each sits, its strength (Bold, Subtle) and its time (s). */
const AURORA_SHAPES = [
  { box: "width:62%;height:70%;left:32%;top:4%", strength: [62, 40], time: [9, 14] },
  { box: "width:52%;height:58%;left:4%;top:42%", strength: [34, 22], time: [11, 17] },
  { box: "width:46%;height:52%;left:50%;top:44%", strength: [30, 20], time: [8, 12] },
];

/** Aurora's three colors: the ones set (two or three), else the Brand kit's primary, accent and action. Two colors: the third shape takes the first. */
export function auroraColors(am: StyleSet["ambient"] | undefined): [string, string, string] {
  const set = (Array.isArray(am?.colors) ? am!.colors : []).map((c) => cssColor(c)).filter(Boolean).slice(0, 3);
  const c = set.length ? set : ["var(--ds-primary)", "var(--ds-accent)", "var(--ds-action)"];
  return [c[0], c[1] ?? c[0], c[2] ?? c[0]];
}

/**
 * Aurora (15 Nov 2026, getida.ai's approved hero, the mockup's .aurora): a big, slow field of two or three colors
 * flows behind what it holds. Three blurred shapes on a layer larger than the box (inset -30% -20%), behind the
 * words; the layer is kept dim on the words' side (Dim behind the words: left, right or evenly) so they stay easy to
 * read. Still for visitors who ask for less motion (the light shows, it does not move). Bold is the mockup; Subtle
 * is dimmer and slower.
 */
function auroraCss(selector: string, style: StyleSet, host: "section" | "column"): { css: string; keyframe: string } {
  const am = style.ambient!;
  const i = am.strength === "bold" ? 0 : 1;
  const colors = auroraColors(am);
  const dim = am.dim === "right" || am.dim === "even" ? am.dim : "left";
  const fade = (deg: number) => { const g = `linear-gradient(${deg}deg,rgba(0,0,0,.3) 0,rgba(0,0,0,.3) 52%,#000 68%)`; return `-webkit-mask-image:${g};mask-image:${g}`; };
  const look = dim === "even" ? "opacity:.45" : fade(dim === "right" ? 270 : 90);
  const layer = `${selector}>.${AURORA_CLASS}`;
  const still = `${selector}{${placed(style.base).length ? "position:relative;" : ""}isolation:isolate;overflow:hidden;overflow:clip}`
    + `${layer}{position:absolute;inset:-30% -20%;z-index:${host === "section" ? 0 : -1};pointer-events:none;${look}}`
    + `${layer} i{position:absolute;border-radius:50%;filter:blur(46px)}`
    + AURORA_SHAPES.map((sh, n) => `${layer} i:nth-child(${n + 1}){${sh.box};background:radial-gradient(closest-side,color-mix(in srgb,${colors[n]} ${sh.strength[i]}%,transparent),transparent)}`).join("");
  const moving = AURORA_SHAPES.map((sh, n) => `${layer} i:nth-child(${n + 1}){animation:ds-am-au${n + 1} ${sh.time[i]}s ease-in-out infinite alternate}`).join("");
  const a = style.animation && KEYFRAMES[style.animation.name] ? style.animation : undefined;
  return { css: `${still}@media (prefers-reduced-motion:no-preference){${moving}}${a ? animationCss(selector, a) : ""}`, keyframe: "am-aurora" };
}
