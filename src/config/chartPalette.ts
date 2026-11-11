// chartPalette.ts — the eight chart colors per platform, agreed 1 Nov 2026
// (knowledge-base/scopes-and-research/MOCKUP_PLATFORM_PALETTES_2026-11-01.html,
// built on IA Brand Standards v2.1).
//
// The rule, as agreed:
//   1     the platform's own color
//   2, 3  IA Core Blue at 80% (#3D6E80) and IA Action Orange (#EF6C33):
//         Action Orange first for the blue platform (ARION; STELLA was
//         blue until 10 Nov 2026, see below),
//         Core Blue first for the rest
//   4-8   lighter and darker versions of 1 to 3
// Another platform's color appears only when a series IS that platform's data.
// Surface tints and dark anchors are never chart colors. Up and down changes
// use the same two colors on every platform.
//
// The hexes are copied from the palette page's script data, not computed, so a
// chart and the page Brandon approved show the same color.
//
// STELLA (10 Nov 2026, Brandon LOCKED Raspberry on the IDA brand page): 1 Raspberry
// #C2367F, 2 Rose #E0457B (the brand page names Rose the second series), 3 Core Blue
// 80%, then darker Raspberry #882659, Core Blue Mid, lighter Rose #EFA2BD, Action
// Orange and its darker shade. STELLA is no longer a blue platform.
import { PRODUCT_COLORS, IA_ACCENT } from "./productTheme";
import { brandColor, WARNING_COLORS } from "./brand";

export type ChartProduct = "arion" | "spark" | "oliver" | "stella" | "forge" | "argus";

/** IA Core Blue #0C4A60 at 80%, as a solid chart color. */
export const IA_CORE_BLUE_80 = brandColor("#3D6E80");
/** IA Action Orange (never SPARK's color: SPARK is Coral Red #E64A28). */
export const IA_ACTION_ORANGE = brandColor(IA_ACCENT);

export const CHART_PALETTES: Readonly<Record<ChartProduct, readonly string[]>> = Object.freeze({
  arion: ["#2D9CDB", brandColor("#EF6C33"), brandColor("#3D6E80"), "#8CC9EB", "#F6AE8F", brandColor("#A8CDD8"), "#206D99", "#A74C24"],
  spark: ["#E64A28", brandColor("#3D6E80"), brandColor("#EF6C33"), "#F19B89", brandColor("#A8CDD8"), "#F6AE8F", "#A1341C", "#A74C24"],
  oliver: ["#FEC82C", brandColor("#3D6E80"), brandColor("#EF6C33"), "#FEE18B", brandColor("#A8CDD8"), "#F6AE8F", "#B28C1F", "#A74C24"],
  stella: ["#C2367F", "#E0457B", brandColor("#3D6E80"), "#882659", brandColor("#A8CDD8"), "#EFA2BD", brandColor("#EF6C33"), "#A74C24"],
  forge: ["#27AE7A", brandColor("#3D6E80"), brandColor("#EF6C33"), "#88D2B6", brandColor("#A8CDD8"), "#F6AE8F", "#1B7A55", "#A74C24"],
  argus: ["#97CC04", brandColor("#3D6E80"), brandColor("#EF6C33"), "#C6E375", brandColor("#A8CDD8"), "#F6AE8F", "#6A8F03", "#A74C24"],
});

/** The eight chart colors for a platform, in the agreed order. A key that is no platform gets the IA colors only. */
export function chartPalette(product: string | null | undefined): string[] {
  const k = String(product || "").toLowerCase() as ChartProduct;
  const set = CHART_PALETTES[k];
  if (set) return [...set];
  return [IA_ACTION_ORANGE, IA_CORE_BLUE_80, brandColor("#A8CDD8"), "#F6AE8F", "#A74C24", brandColor("#0C4A60"), "#D5E8F0", "#5A7A8A"];
}

/** The platform's own color (position 1), always equal to productTheme's primary. */
export function chartPrimary(product: string | null | undefined): string {
  return chartPalette(product)[0];
}

/** Up and down changes, every platform. */
export const DELTA_COLORS = Object.freeze({ up: "#1D9E75", down: "#D85A30" });

/**
 * Insight status colors (Insights BI v2, approved by Brandon 11 Nov 2026: "Doing well green, Focus
 * the amber warning family"). Doing well is the same green as an up change (DELTA_COLORS.up), its
 * words the darker green (5.2:1 on white). Focus and Major focus are warnings, so they take the
 * warning amber on both brands (Brandon, 10 Nov 2026, T4; brand.ts WARNING_COLORS), not IA's
 * orange: Focus words = the warning text amber (5.43:1 on white), its dot = the mark amber, its
 * badge = the fill amber, its notice = the tint; Major focus = the strong amber (7.84:1).
 */
export const INSIGHT_COLORS = Object.freeze({
  well: "#1D9E75",
  wellText: "#157A5A",
  wellTint: "#E8F6F0",
  focus: WARNING_COLORS.text,
  focusMark: WARNING_COLORS.mark,
  focusFill: WARNING_COLORS.fill,
  focusTint: WARNING_COLORS.tint,
  major: WARNING_COLORS.strong,
});

/**
 * Insights BI v2 data colors (approved by Brandon 11 Nov 2026): each product's own color family
 * for its data, gray for the comparison period. OLIVER's Signal Gold #FEC82C is too light to read
 * as a thin line or a bar on white, so its marks use the deeper golds. `line` draws a trend line,
 * `marks` the bars and slices in order, `soft` a bar's track or a selected row.
 */
export const BI_DATA_COLORS: Readonly<Record<"arion" | "spark" | "oliver", { line: string; marks: readonly string[]; soft: string }>> = Object.freeze({
  arion: Object.freeze({ line: "#2D9CDB", marks: Object.freeze(["#2D9CDB", "#14557F", "#6FB8E3"]), soft: "#E8F4FB" }),
  spark: Object.freeze({ line: "#E64A28", marks: Object.freeze(["#E64A28", "#A8321A", "#F29B85"]), soft: "#FDE8DC" }),
  oliver: Object.freeze({ line: "#A87B00", marks: Object.freeze(["#DDA800", "#6B4D00", "#A87B00"]), soft: "#FFF6D6" }),
});

/** The comparison period's gray (lines, the prior-period tick on a bar). */
export const BI_COMPARE_GRAY = "#B4BBC9";

/** Score-band dot colors (the bands of insightsParts.band: 80+, 65-79, 45-64, under 45). */
export const BAND_DOT_COLORS = Object.freeze({ green: "#16a34a", yellow: "#eab308", orange: "#f97316", red: "#dc2626", none: "#94a3b8" });

/** Each platform's own color is its productTheme primary (a check the tests run). */
export function paletteMatchesTheme(product: ChartProduct): boolean {
  return CHART_PALETTES[product][0].toLowerCase() === PRODUCT_COLORS[product].toLowerCase();
}
