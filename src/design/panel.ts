/**
 * design/panel.ts — THE left panel of every builder mode: widgets only,
 * searchable, grouped in one order, with plan locks (parity spec item 2,
 * 1 Nov 2026; Brandon: "The left side should just be the list of available
 * widgets locked down by tier for the specific builder").
 *
 * Nothing else goes on the left: no Add section (sections are added on the
 * page), no templates, no help paragraph.
 *
 * ONE config map for the plan split (DESIGN_WIDGET_TIERS below). The gate
 * words and the three states are builder/tier.ts's (gateOf, defLock); the
 * answer "does this business pass" is the SERVER's, through the feature
 * catalog key of each builder (BUILDER_FEATURE). Silence is never a refusal:
 * until that key exists and says allowed:false, every widget a mode offers
 * today stays offered, so nothing a paying client has is locked.
 *
 * Pure: no React, so the tests read the same tables the panel draws.
 */
import { defLock, type WidgetLock, type WidgetTier } from "../builder/tier";
import { WIDGETS_BY_KIND } from "../builder/registry";
import type { ModeId } from "./schema";
import type { WidgetDef } from "./widgets/types";

/** The groups, in the order the panel shows them. */
export const PANEL_GROUP_ORDER = ["Sections", "Basic", "General", "Site", "Shop", "Document", "Design", "Logo"] as const;
export type PanelGroup = (typeof PANEL_GROUP_ORDER)[number];

/**
 * The order inside each group. "Container" is first in Basic (it is the box
 * that holds other widgets); a widget not listed sorts after these, in the
 * mode's own order.
 */
const ORDER: Record<string, string[]> = {
  Basic: ["group", "heading", "image", "text", "button", "buttons", "book-now", "divider", "spacer", "icon", "text-path", "anchor", "html", "code", "video", "audio", "map", "hotspot"],
  General: ["icon-box", "image-box", "icon-list", "review-card", "product-card", "testimonial", "counter", "rating", "progress-bar", "alert", "tabs", "accordion", "toggle", "social-icons", "gallery", "carousel", "price-table", "plan-calculator", "ask-example", "flip-box", "cta", "countdown", "off-canvas", "product-cards", "product-line-items", "custom-field", "price-list", "table-of-contents", "facebook-page", "facebook-embed", "email-posts"],
  Site: ["site-logo", "site-title", "nav-menu", "phone-hours", "site-search", "breadcrumbs", "form", "login", "oliver-invoice", "posts", "posts-carousel", "author-box", "post-navigation", "sitemap"],
  Shop: ["shop-grid", "shop-product", "shop-cart", "pay-button", "donate"],
  // The approved Canvas mockup's Design group, in its order (Canvas parity 16 Nov 2026).
  Design: ["template", "text-combo", "shape", "line", "graphic", "frame", "photo-grid", "chart", "table", "qr-code", "drawing", "mockup", "property-map", "your-designs"],
};

/** The panel group a widget shows under (the definition's own group, folded into the panel's few). */
export function panelGroupOf(def: Pick<WidgetDef, "type" | "group">): PanelGroup {
  for (const [g, list] of Object.entries(ORDER)) if (list.includes(def.type)) return g as PanelGroup;
  switch (def.group) {
    case "Layout": case "Basic": return "Basic";
    case "Media": return "Basic";
    case "Forms": case "Posts": case "Site": return "Site";
    case "General": case "Social": return "General";
    case "Shop": return "Shop";
    case "Document": return "Document";
    case "Logo": return "Logo";
    // Website Studio on a WordPress page: the sections arion-api builds (design/wordpress/widgets.ts).
    case "Sections": return "Sections";
    default: return "Design";
  }
}

/**
 * THE PLAN SPLIT — proposal, Brandon decides (spec 1.3). It mirrors the
 * line between the free and paid sets of the page builder the live sites
 * came from: these widgets would need the higher plan of each builder. It
 * locks nothing by itself: a lock shows only when the builder's feature key
 * (BUILDER_FEATURE) answers allowed:false for this business.
 */
export const DESIGN_WIDGET_TIERS: Readonly<Record<string, WidgetTier>> = {
  form: "pro", posts: "pro", "nav-menu": "pro", "price-table": "pro", "plan-calculator": "pro", "flip-box": "pro", cta: "pro", countdown: "pro", carousel: "pro", code: "pro",
  "shop-grid": "pro", "shop-product": "pro", "shop-cart": "pro", donate: "pro",
  // The offer file's `elementor_pro` list (26 Nov 2026). Product cards, Product line items and Custom field are IA's own: every plan.
  "off-canvas": "pro", "posts-carousel": "pro", login: "pro",
  // The 26 Nov 2026 port, by the same list: Book now, OLIVER invoice and Posts in an email are IA's own, and Text path is in
  // the offer's free list: every plan. The rest are in its `elementor_pro` list.
  "pay-button": "pro", "table-of-contents": "pro", "facebook-embed": "pro", "facebook-page": "pro", hotspot: "pro", sitemap: "pro", "author-box": "pro", "post-navigation": "pro", "price-list": "pro",
};

/**
 * Each builder's catalog key for its higher-plan widgets — proposal, Brandon
 * decides (the seed row and its migration go to platform-api before any code
 * reads a refusal). `plan` is what the card says when the server sends no
 * `needs` of its own.
 */
export const BUILDER_FEATURE: Readonly<Record<ModeId, { key: string; plan: string }>> = {
  website: { key: "arion_design_widgets_pro", plan: "ARION Standard" },
  email: { key: "spark_design_widgets_pro", plan: "SPARK Business" },
  designhub: { key: "my_brand_design_widgets_pro", plan: "My Brand Pro" },
  social: { key: "my_brand_design_widgets_pro", plan: "My Brand Pro" },
  logo: { key: "my_brand_design_widgets_pro", plan: "My Brand Pro" },
  document: { key: "oliver_design_widgets_pro", plan: "OLIVER Pro" },
};

export function tierOf(type: string): WidgetTier {
  // Document Studio's proposal parts keep the proposal widget's own tier (a Price Table is Pro wherever it lands).
  if (type.startsWith("proposal:")) return WIDGETS_BY_KIND[type.slice(9)]?.tier === "pro" ? "pro" : "free";
  return DESIGN_WIDGET_TIERS[type] ?? "free";
}

/** What the server said about a builder's higher-plan widgets. Absent = silence = offered. */
export interface BuilderAnswer {
  allowed?: boolean | null;
  needs?: string | null;
}

/**
 * The lock on one tile, or null when it is offered. Reuses builder/tier.ts's
 * one door (defLock): a free widget is never locked; a higher-plan widget is
 * locked only by a decided refusal.
 */
export function panelLock(def: Pick<WidgetDef, "type">, mode: ModeId, answer: BuilderAnswer | null | undefined): WidgetLock | null {
  const tier = tierOf(def.type);
  if (tier === "free") return null;
  if (!answer || answer.allowed !== false) return null;
  const plan = String(answer.needs ?? "").trim() || BUILDER_FEATURE[mode].plan;
  return defLock({ tier }, `Not on your plan. It comes with ${plan} and above.`);
}

/** The plan name a locked tile shows as its badge. */
export function lockPlan(mode: ModeId, answer: BuilderAnswer | null | undefined): string {
  return String(answer?.needs ?? "").trim() || BUILDER_FEATURE[mode].plan;
}

/** Search: label and hint, any order of words, case and accents ignored. */
export function matchesSearch(def: Pick<WidgetDef, "label" | "hint" | "type">, q: string): boolean {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm(`${def.label} ${def.hint ?? ""} ${def.type.replace(/-/g, " ")}`);
  return words.every((w) => hay.includes(w));
}

/** The panel: groups in order, tiles in order, filtered by the search. */
export function panelGroups<T extends Pick<WidgetDef, "type" | "group" | "label" | "hint">>(defs: T[], q = ""): { group: PanelGroup; tiles: T[] }[] {
  const shown = defs.filter((d) => matchesSearch(d, q));
  const pos = (d: T) => { const list = ORDER[panelGroupOf(d)] ?? []; const i = list.indexOf(d.type); return i < 0 ? 1000 + defs.indexOf(d) : i; };
  return PANEL_GROUP_ORDER
    .map((group) => ({ group, tiles: shown.filter((d) => panelGroupOf(d) === group).sort((a, b) => pos(a) - pos(b)) }))
    .filter((g) => g.tiles.length);
}
