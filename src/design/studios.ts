/**
 * design/studios.ts — every studio is ONE Design Studio with a config.
 *
 * Brandon, 11 Nov 2026: "it's supposed to be one literal Design Studio and the
 * bits and pieces are shared. Design Studio is the home for all the widgets,
 * they have the same interactions all in one space. Website studio is just
 * design studio but only for the widgets that work with website, then it just
 * gets the top banner ARION colors. ... Click a studio it opens to those
 * templates or a start blank, then it loads the Design Studio and dynamically
 * pulls in the widgets for that specific Studio's subset."
 *
 * So a studio is configuration, never UI code:
 *   · the engine mode it runs in (what a page is: web, print, email, canvas);
 *   · its widget subset (from the ONE registry, design/widgets: every widget
 *     is defined once and tagged with the modes it works in);
 *   · its templates (the shared start screen: "Pick a template" or "Start
 *     blank", design/ui/StudioTemplatePicker);
 *   · its final action's words (Publish, Send to customer, Save issue, Use
 *     this email);
 *   · its product color on the top banner (ARION blue, OLIVER yellow, SPARK
 *     coral; Canvas and Media wear the product they were opened from).
 *
 * Pure: no React.
 */
import type { BuilderProduct } from "../lib/builderProduct";
import { MODES } from "./modes";
import type { ModeId } from "./schema";
import { WIDGETS } from "./widgets";
import type { WidgetDef } from "./widgets/types";
import { WORDPRESS_SUBSET } from "./wordpress/widgets";
import { toolOn } from "./tools";
import { STUDIO_OFFERED_WIDGETS, tileHeld } from "./offeredSwitch";

export type StudioId = "website" | "wordpress" | "document" | "email" | "newsletter" | "landing" | "canvas" | "media";

export interface StudioConfig {
  id: StudioId;
  /** On screen, top left of the bar. */
  name: string;
  /** The engine mode (design/modes.ts). */
  mode: ModeId;
  /** The product whose color the banner and the final action wear; null = the page it was opened from. */
  product: BuilderProduct | null;
  /** The final action's words when the screen that opened it does not say. */
  finalAction: string;
  /**
   * The widget subset, from the one registry, in panel order. Absent = the
   * mode's own list (design/modes.ts). Only types the registry tags with this
   * studio's mode are ever offered.
   */
  widgets?: string[];
  /** One page that stands on its own (a landing page): no page list, no site settings. */
  onePage?: boolean;
  /**
   * The page's own settings are the host's (a WordPress page: its address,
   * search words and layout live on the website, in Page settings), so the
   * engine's Page | Style | Advanced fields for the page are not drawn.
   */
  hostPage?: boolean;
  /** The start screen's words. */
  start: { title: string; subtitle: string; eyebrow: string; search: string; empty: string; blankTitle: string; blankUse: string };
}

/**
 * Landing pages (SPARK): Website Studio's widgets for ONE page that stands on
 * its own. No site menu, breadcrumbs, post lists or shop (those need a
 * website); a form is the point of most landing pages.
 */
/**
 * Document Studio: the engine's own widgets a proposal stores and prints
 * faithfully, then every proposal part (Products & services, priced lines,
 * Totals, Signature, Property Maps, Custom field and the rest, drawn by the
 * proposal renderer), then Terms from the clause library.
 */
const DOCUMENT_WIDGETS_SUBSET = [
  "group", "heading", "text", "image", "button", "divider", "spacer", "icon-list", "page-break",
  // Shapes and charts (11 Nov 2026 port from the older Creative Studio): a proposal prints them as drawn.
  "shape", "chart",
  ...Object.keys(WIDGETS).filter((t) => t.startsWith("proposal:")),
  "proposal-terms",
];

// Posts is on a landing page since the 26 Nov 2026 port (Gate D: the older landing builder offered posts, portfolio,
// loop-grid, taxonomy-filter and ia_posts): the cards are the ones its author adds, behind the offered-widgets switch.
// OLIVER invoice, Sitemap, Author box and Post navigation need a website (the older builder offered them there only).
const LANDING_WIDGETS = MODES.website.widgets.filter((t) => !["nav-menu", "breadcrumbs", "shop-grid", "shop-product", "shop-cart", "site-title", "oliver-invoice", "sitemap", "author-box", "post-navigation"].includes(t));

export const STUDIOS: Record<StudioId, StudioConfig> = {
  website: {
    id: "website", name: "Website Studio", mode: "website", product: "arion", finalAction: "Publish",
    start: {
      title: "Start your page", subtitle: "Every one of these opens in your colors and fonts with your details already on it. Pick the one closest to what you need, change anything.",
      eyebrow: "WEBSITE STUDIO", search: "Search: try “services”, “about” or “offer”", empty: "No page templates of your own yet. In Website Studio, Save as template keeps one here.",
      blankTitle: "Start from an empty page", blankUse: "An empty page with your header and footer. You add every section yourself.",
    },
  },
  /*
   * Website Studio on a page of a WordPress website not built in Website
   * Studio yet (ARION > Website > Pages, a row's Edit; 11 Nov 2026 loose end
   * 1: "the last old shell"). The same studio, ARION blue, Publish; its
   * widgets are the ones arion-api publishes to WordPress: the engine's own
   * the bridge carries, the sections arion-api builds, and the website blocks
   * (design/wordpress). One page, no site settings: WordPress draws the
   * header and footer. It always opens on the page (never the start screen).
   */
  wordpress: {
    id: "wordpress", name: "Website Studio", mode: "website", product: "arion", finalAction: "Publish", widgets: WORDPRESS_SUBSET, onePage: true, hostPage: true,
    start: {
      title: "Start your page", subtitle: "Pick a section to add, or build it from the widgets.",
      eyebrow: "WEBSITE STUDIO", search: "Search: try “hero”, “services” or “contact”", empty: "",
      blankTitle: "Start from an empty page", blankUse: "An empty page. You add every section yourself.",
    },
  },
  document: {
    id: "document", name: "Document Studio", mode: "document", product: null, finalAction: "Send to customer", widgets: DOCUMENT_WIDGETS_SUBSET,
    start: {
      title: "Start your document", subtitle: "Proposals, quotes and agreements, already in your colors, fonts and logo. Pick the one closest to what you need, change anything.",
      eyebrow: "DOCUMENT STUDIO", search: "Search: try “seasonal”, “quote” or “agreement”", empty: "No document templates of your own yet. In Document Studio, Save as template keeps one here.",
      blankTitle: "Start from an empty page", blankUse: "An empty page in your brand. You add every section yourself.",
    },
  },
  email: {
    id: "email", name: "Email Studio", mode: "email", product: "spark", finalAction: "Use this email",
    start: {
      title: "Start your email", subtitle: "Every one of these opens in your colors and fonts with your logo and footer already on it. Pick one, change anything.",
      eyebrow: "EMAIL STUDIO", search: "Search: try “offer”, “welcome” or “reminder”", empty: "No email templates of your own yet. In Email Studio, Save as template keeps one here.",
      blankTitle: "Start from an empty email", blankUse: "A heading, a line and your footer. You add everything else yourself.",
    },
  },
  newsletter: {
    id: "newsletter", name: "Newsletter Studio", mode: "email", product: "spark", finalAction: "Save issue",
    start: {
      title: "Start your issue", subtitle: "Every one of these opens as your next issue, in your colors and fonts, with your name and footer already on it. Your past issues open as a copy.",
      eyebrow: "NEWSLETTER STUDIO", search: "Search: try “monthly”, “issue” or “season”", empty: "No newsletter templates of your own yet. In Newsletter Studio, Save as template keeps one here.",
      blankTitle: "Start from an empty issue", blankUse: "A heading, a line and your footer. You add every story yourself.",
    },
  },
  landing: {
    id: "landing", name: "Landing Page Studio", mode: "website", product: "spark", finalAction: "Publish", widgets: LANDING_WIDGETS, onePage: true,
    start: {
      title: "Start your landing page", subtitle: "One page with one job: get the visitor to ask, book or buy. Each opens in your colors and fonts. Pick one, change anything.",
      eyebrow: "LANDING PAGE STUDIO", search: "Search: try “offer”, “quote” or “event”", empty: "No landing page templates of your own yet. In Landing Page Studio, Save as template keeps one here.",
      blankTitle: "Start from an empty page", blankUse: "An empty page in your brand. You add every section yourself.",
    },
  },
  canvas: {
    id: "canvas", name: "Canvas Studio", mode: "designhub", product: null, finalAction: "Save",
    start: {
      title: "Templates", subtitle: "Our templates or yours, already in your colors, fonts and logo. Load one and it opens as a new design; the template itself never changes.",
      eyebrow: "CANVAS STUDIO", search: "Search: try “holiday”, “offer” or “story”", empty: "No templates of your own yet. Inside the canvas, Save as template keeps one here for everyone in your business.",
      blankTitle: "Blank canvas", blankUse: "An empty canvas in your brand. You pick the size next, and add everything yourself.",
    },
  },
  media: {
    id: "media", name: "Media Studio", mode: "logo", product: null, finalAction: "Save",
    start: {
      title: "Templates", subtitle: "Our templates or yours, already in your colors, fonts and logo. Load one and it opens as a new design; the template itself never changes.",
      eyebrow: "MEDIA STUDIO", search: "Search: try “logo”, “icon” or “banner”", empty: "No templates of your own yet. Inside Media Studio's canvas, Save as template keeps one here.",
      blankTitle: "Blank media", blankUse: "An empty media in your brand. You pick the size next, and add everything yourself.",
    },
  },
};

/** The studio a builder opened without one runs as: its mode's own studio. */
export function studioOfMode(mode: ModeId): StudioId {
  if (mode === "document") return "document";
  if (mode === "email") return "email";
  if (mode === "designhub" || mode === "social") return "canvas";
  if (mode === "logo") return "media";
  return "website";
}

/**
 * The widgets a studio's panel offers: its subset of the ONE registry, only
 * those the registry tags with the studio's mode, and only those whose tool
 * (design/tools.ts) is on for the studio. A widget is never defined a second
 * time for a studio.
 */
export function widgetsForStudio(id: StudioId, offered: boolean = STUDIO_OFFERED_WIDGETS): WidgetDef[] {
  const s = STUDIOS[id];
  const list = s.widgets ?? MODES[s.mode].widgets;
  // The 26 Nov 2026 widgets are offered only while their switch is on (design/offeredSwitch.ts).
  return list.map((t) => WIDGETS[t]).filter((d): d is WidgetDef => !!d && d.modes.includes(s.mode) && toolOn(id, d.tool) && (offered || !tileHeld(d.type, id, s.mode)));
}
