/**
 * design/icons.ts — a small inline SVG icon set (no icon font, no request).
 *
 * Elementor pages store Font Awesome names ("fas fa-check"); FA_MAP turns the
 * ones the old builder offered (builder/widgets/glyph.ts ICON_CHOICES) into
 * these, so a migrated page keeps its marks.
 */
import { esc } from "./html";
import type { IconValue } from "./schema";

/** 24×24, stroke-drawn, currentColor. */
const PATHS: Readonly<Record<string, string>> = {
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  dot: '<circle cx="12" cy="12" r="4"/>',
  "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  warning: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
  truck: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  snowflake: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/>',
  leaf: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6 6 0 0 1 3.5 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  quote: '<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  "x-social": '<path d="M4 4l16 16M20 4L4 20"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9l5 3-5 3z"/>',
  tiktok: '<path d="M14 3v11a4 4 0 1 1-4-4M14 3c.5 3 2.5 4.5 5 4.6"/>',
  google: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 12h-8"/>',
  website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18"/>',
};

export const ICON_NAMES: readonly string[] = Object.keys(PATHS);

/** Font Awesome names the old builder and the live sites store → ours. */
export const FA_MAP: Readonly<Record<string, string>> = {
  "fas fa-check": "check", "fas fa-times": "x", "fas fa-star": "star", "fas fa-heart": "heart",
  "fas fa-circle": "dot", "fas fa-arrow-right": "arrow-right", "fas fa-phone": "phone",
  "fas fa-envelope": "mail", "fas fa-map-marker-alt": "pin", "fas fa-clock": "clock",
  "fas fa-info-circle": "info", "fas fa-exclamation-triangle": "warning", "fas fa-shield-alt": "shield",
  "fas fa-truck": "truck", "fas fa-snowflake": "snowflake", "fas fa-leaf": "leaf",
  "fab fa-facebook-f": "facebook", "fab fa-facebook": "facebook", "fab fa-instagram": "instagram",
  "fab fa-linkedin": "linkedin", "fab fa-linkedin-in": "linkedin", "fab fa-x-twitter": "x-social",
  "fab fa-twitter": "x-social", "fab fa-youtube": "youtube", "fab fa-tiktok": "tiktok", "fab fa-google": "google",
};

export function iconName(raw: unknown): string {
  if (isIconValue(raw)) return raw.name;
  const s = typeof raw === "string" ? raw : String((raw as { value?: string } | null)?.value ?? "");
  if (PATHS[s]) return s;
  return FA_MAP[s] ?? "dot";
}

/** A library or uploaded icon (it carries its own drawing). */
export function isIconValue(v: unknown): v is IconValue {
  return !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as IconValue).svg === "string" && !!(v as IconValue).svg && typeof (v as IconValue).name === "string";
}

/** Is an icon chosen at all (a name or a drawing)? */
export function hasIcon(v: unknown): boolean {
  return isIconValue(v) || (typeof v === "string" && v.trim() !== "");
}

const VIEWBOX_OK = /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/;

/**
 * Clean an SVG for the page (an upload, or a library drawing): only drawing
 * elements and their geometry and paint attributes; no script, no event
 * handlers, no style, no outside link (href only to "#..."), no foreignObject.
 * Colors become currentColor so the Style tab's color paints it. Answers the
 * INNER markup and the viewBox.
 */
export function sanitizeSvg(raw: string): { svg: string; viewBox: string } {
  const src = String(raw || "").slice(0, 200_000);
  const vb = /<svg\b[^>]*\bviewBox="([^"]+)"/i.exec(src)?.[1]?.trim() ?? "";
  const w = Number(/<svg\b[^>]*\bwidth="([\d.]+)/i.exec(src)?.[1]);
  const h = Number(/<svg\b[^>]*\bheight="([\d.]+)/i.exec(src)?.[1]);
  const viewBox = VIEWBOX_OK.test(vb) ? vb : w > 0 && h > 0 ? `0 0 ${w} ${h}` : "0 0 24 24";
  const inner = (/<svg\b[^>]*>([\s\S]*)<\/svg>/i.exec(src)?.[1] ?? src)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|foreignObject|iframe|image|use|a)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|foreignObject|iframe|image|use|a)\b[^>]*\/?>/gi, "");
  const TAGS = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "g"]);
  const ATTRS = new Set(["d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "points", "transform", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule", "opacity", "fill-opacity", "stroke-opacity"]);
  const out = inner.replace(/<\/?([a-zA-Z][\w:-]*)([^>]*)>/g, (m, tag: string, rest: string) => {
    const t = tag.toLowerCase();
    if (!TAGS.has(t)) return "";
    if (m.startsWith("</")) return `</${t}>`;
    const attrs: string[] = [];
    rest.replace(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g, (_a: string, k: string, _q: string, v1?: string, v2?: string) => {
      const key = k.toLowerCase();
      let val = (v1 ?? v2 ?? "").trim();
      if (!ATTRS.has(key) || /javascript:|url\(|expression|[<>]/i.test(val)) return "";
      if ((key === "fill" || key === "stroke") && val !== "none") val = "currentColor";
      attrs.push(`${key}="${val.replace(/"/g, "")}"`);
      return "";
    });
    const self = /\/\s*$/.test(rest);
    return `<${t}${attrs.length ? " " + attrs.join(" ") : ""}${self ? "/" : ""}>`;
  });
  return { svg: out.replace(/\s+/g, " ").trim(), viewBox };
}

/** An inline icon. Decorative unless a label is given. A library or uploaded icon draws its own markup. */
export function svgIcon(raw: unknown, size = 24, label = ""): string {
  const a11y = label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"';
  if (isIconValue(raw)) {
    const clean = sanitizeSvg(`<svg viewBox="${raw.viewBox ?? "0 0 24 24"}">${raw.svg}</svg>`);
    const paint = raw.paint === "fill" ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    return `<svg class="ds-ic" width="${size}" height="${size}" viewBox="${clean.viewBox}" ${paint}${a11y}>${clean.svg}</svg>`;
  }
  const name = iconName(raw);
  return `<svg class="ds-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${a11y}>${PATHS[name]}</svg>`;
}

/** The built-in set's drawing for a name (the picker shows them as the Basic category). */
export function builtInPath(name: string): string {
  return PATHS[name] ?? "";
}
