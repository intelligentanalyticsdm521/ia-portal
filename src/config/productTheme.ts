// Canonical per-product brand colors.
//
// These hexes already existed, copy-pasted across GlobalSearch.tsx,
// GetStartedCard.tsx, ConsultingProjectModal.tsx, MilestoneList.tsx and the
// SubNav tag definitions. This module is the single source; new code should
// import from here rather than adding another copy.
//
// 1 Nov 2026 (Brandon: "proper branded colors instead of just picking things you
// want"): the values are the IA Brand Standards v2.1 palette. Before this, ARION,
// SPARK, STELLA, FORGE and ARGUS carried colors that were not the brand's.

import { brandColor } from "./brand";

export type ProductThemeKey =
  | "arion" | "oliver" | "spark" | "stella" | "forge" | "argus" | "consulting";

/** IA Core Blue, its 80% tint (hover) and Core Blue Mid (light fills and borders). */
export const IA_CORE_BLUE = "#0C4A60";
export const IA_CORE_BLUE_80 = "#3D6E80";
export const IA_CORE_BLUE_MID = "#A8CDD8";
/** IA Action Orange: the hands-on action. */
export const IA_ACTION_ORANGE = "#EF6C33";

export const PRODUCT_COLORS: Record<ProductThemeKey, string> = {
  arion: "#2D9CDB",
  oliver: "#FEC82C",
  spark: "#E64A28",
  stella: "#C2367F",
  forge: "#27AE7A",
  argus: "#97CC04",
  consulting: IA_CORE_BLUE,
};

/**
 * STELLA's set (Brandon LOCKED 10 Nov 2026, IDA brand page): Raspberry #C2367F
 * above is its color (white text on it passes, 5.1 to 1); Rose is for fills only
 * (gradients, highlights, the second chart series), never text; Petal is its
 * light surface. The same on both addresses: product colors are brand-independent.
 * pages/stella/stellaTheme.ts carries the same values as a leaf module.
 */
export const STELLA_ROSE = "#E0457B";
export const STELLA_PETAL = "#FCE8F2";

/**
 * ARGUS green's light fill and its ink (the approved mockup's lime-soft and lime-ink, 9 Nov 2026):
 * the open chat's row in AI Projects and Chat and the "Started in Ask ARGUS" chip.
 */
export const ARGUS_SOFT = "#EEF7D6";
export const ARGUS_INK = "#3E5600";

/** IA orange, the fallback for anything not owned by a single product. */
export const IA_ACCENT = IA_ACTION_ORANGE;

/**
 * The same tokens as PLATFORM CHROME for the brand of this page's address
 * (brand by host, part 2, 10 Nov 2026; config/brand.ts brandColor): exactly
 * the IA values above on the IA address, IDA's Midnight / Ultraviolet family on
 * portal.getida.ai. Chrome (tours, buttons, charts' platform accents) reads
 * these; Intelligent Analytics the agency (consulting) keeps IA_CORE_BLUE.
 */
export const PLATFORM_BLUE = brandColor(IA_CORE_BLUE);
export const PLATFORM_BLUE_80 = brandColor(IA_CORE_BLUE_80);
export const PLATFORM_BLUE_MID = brandColor(IA_CORE_BLUE_MID);
export const PLATFORM_ACCENT = brandColor(IA_ACCENT);

/** Brand color for a product key, or the IA accent when unknown. */
export function productColor(key: string | undefined | null): string {
  const k = String(key || "").toLowerCase() as ProductThemeKey;
  return PRODUCT_COLORS[k] || IA_ACCENT;
}

/**
 * A left-rail group's color (Help's dropdown and How To list): the product's own,
 * and IA Core Blue for what no single product owns (Getting started, Consulting,
 * Settings).
 */
export function railGroupColor(key: string | undefined | null): string {
  const k = String(key || "").toLowerCase();
  if (k === "consulting") return IA_CORE_BLUE;
  return PRODUCT_COLORS[k as ProductThemeKey] || IA_CORE_BLUE;
}

/** How light a color is (WCAG relative luminance, 0 black to 1 white). */
function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/** Text on a fill of this color: IA Core Blue on a light one (OLIVER yellow, ARGUS green), white otherwise. */
export function textOnColor(hex: string): string {
  return luminance(hex) > 0.4 ? IA_CORE_BLUE : "white";
}

/** This color as text on white: itself when it reads, IA Core Blue when it is too light (yellow is never text). */
export function colorAsText(hex: string): string {
  return luminance(hex) > 0.4 ? IA_CORE_BLUE : hex;
}

/**
 * Product key implied by a service key ("spark_newsletter" -> "spark").
 * Service keys are consistently `<product>_<surface>`.
 */
export function productOfServiceKey(serviceKey: string | undefined | null): string {
  return String(serviceKey || "").split("_")[0].toLowerCase();
}

/**
 * Status tones as Tailwind classes. A screen composes these instead of naming
 * a palette color (emerald, amber, rose) itself, so "done", "look at this" and
 * "something went wrong" read the same on every flow screen.
 *   ok   = done, switched on, saved
 *   warn = paused, locked by the plan, a warning to look at
 *   bad  = failed, refused, delete
 *   info = a neutral notice, and the second branch line in the flow drawing
 */
export const TONE = {
  ok: {
    text: "text-emerald-800",
    box: "bg-emerald-50 text-emerald-800",
    ring: "ring-emerald-200",
    border: "border-emerald-200",
    pill: "bg-emerald-100 text-emerald-800",
    dot: "bg-emerald-500",
    line: "stroke-emerald-500",
    icon: "text-emerald-600",
  },
  warn: {
    text: "text-amber-700",
    strong: "text-amber-800",
    box: "bg-amber-50 text-amber-900",
    ring: "ring-amber-200",
    border: "border-amber-200",
    pill: "bg-amber-100 text-amber-800",
    dot: "bg-amber-500",
    focus: "ring-amber-400",
  },
  bad: {
    text: "text-rose-700",
    box: "bg-rose-50 text-rose-800",
    ring: "ring-rose-200",
    border: "border-rose-200",
    strongBorder: "border-rose-300",
    focusBorder: "border-rose-400",
    pill: "bg-rose-100 text-rose-800",
    dot: "bg-rose-500",
    focus: "ring-rose-400",
    hover: "hover:bg-rose-50",
    solid: "bg-rose-600 text-white hover:bg-rose-700",
  },
  info: {
    box: "bg-sky-50 text-sky-900",
    text: "text-sky-800",
    border: "border-sky-200",
    line: "stroke-sky-500",
  },
} as const;
