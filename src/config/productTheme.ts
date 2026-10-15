// Canonical per-product brand colors.
//
// These hexes already existed, copy-pasted across GlobalSearch.tsx,
// GetStartedCard.tsx, ConsultingProjectModal.tsx, MilestoneList.tsx and the
// SubNav tag definitions — which is how ARION ended up as #38BDF8 in some
// places and #1A7DB5 in others. This module is the single source; new code
// should import from here rather than adding a fourth copy.
//
// ARION resolves to #38BDF8 because that is what the SubNav tags and
// GlobalSearch both use, so it is what customers see most often.

export type ProductThemeKey =
  | "arion" | "oliver" | "spark" | "stella" | "forge" | "argus" | "consulting";

export const PRODUCT_COLORS: Record<ProductThemeKey, string> = {
  arion: "#38BDF8",
  oliver: "#FEC82C",
  spark: "#EF6C33",
  stella: "#7C3AED",
  forge: "#0F766E",
  argus: "#84CC16",
  consulting: "#0C4A60",
};

/** IA orange — the fallback for anything not owned by a single product. */
export const IA_ACCENT = "#EF6C33";

/** Brand color for a product key, or the IA accent when unknown. */
export function productColor(key: string | undefined | null): string {
  const k = String(key || "").toLowerCase() as ProductThemeKey;
  return PRODUCT_COLORS[k] || IA_ACCENT;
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

/** A switch that is on (the rule runs) and off. */
export const SWITCH_TONE = { on: "bg-emerald-500", off: "bg-slate-300" } as const;

/** The tab pills on an OLIVER page: the selected one in OLIVER's deep teal. */
export const OLIVER_TAB = {
  on: "border-oliver-teal bg-oliver-teal text-white",
  off: "border-slate-300 bg-white text-slate-700",
} as const;
