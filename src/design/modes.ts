/**
 * design/modes.ts — the one Design Builder opened in a MODE.
 *
 * A mode is configuration, not a second engine: which widgets the panel
 * offers, what a page is (a scrolling web page, a printed sheet, a fixed
 * canvas), what it exports, and which checks run.
 */
import type { ModeId, PageSize } from "./schema";
import { WIDGETS } from "./widgets";
import type { WidgetDef } from "./widgets/types";
import { STUDIO_OFFERED_WIDGETS, tileHeld } from "./offeredSwitch";

export interface ModeConfig {
  id: ModeId;
  label: string;
  /**
   * The studio's name on screen, top left in the builder ("Canvas Studio ·
   * Spring flyer"). Decided 27 Oct 2026: no "Design Builder" anywhere on
   * screen; each mode is its own studio (Design Studio is the family name).
   */
  studio: string;
  /** What one document is. "email" is a 600px table layout for inboxes (Email Studio). */
  page: "web" | "print" | "canvas" | "email";
  /** Widget types the panel offers, in panel order. Types not yet built are listed in `planned`. */
  widgets: string[];
  /** Exports the mode offers. */
  exports: ("html" | "folder" | "pdf" | "png" | "jpg" | "svg" | "email" | "mp4" | "gif")[];
  /** Named sizes (page-sized modes). */
  sizes?: PageSize[];
  /** Built now, or declared for a later phase. */
  status: "built" | "declared";
  phase: number;
}

const IN = (w: number, h: number, name: string, bleed = 0): PageSize => ({ name, width: w, height: h, unit: "in", bleed, margin: 0.75 });
const PX = (w: number, h: number, name: string): PageSize => ({ name, width: w, height: h, unit: "px" });

export const MODES: Record<ModeId, ModeConfig> = {
  website: {
    id: "website", label: "Website", studio: "Website Studio", page: "web", status: "built", phase: 1,
    widgets: [
      "group", "heading", "text", "button", "buttons", "image", "icon", "spacer", "divider", "html", "anchor", "code",
      "icon-list", "icon-box", "image-box", "testimonial", "counter", "progress-bar", "rating", "price-table", "plan-calculator", "ask-example", "alert", "cta", "countdown",
      "accordion", "toggle", "tabs", "flip-box", "social-icons",
      "gallery", "carousel", "video", "audio", "map",
      "site-logo", "site-title", "nav-menu", "breadcrumbs",
      "form", "posts",
      // The Shop (step 6): shop and category page, product page, cart, donate. Sold through OLIVER.
      "shop-grid", "shop-product", "shop-cart", "donate",
      // The offer file's widgets (26 Nov 2026): Off-canvas, Posts carousel (Loop Carousel), Product cards, Product line items, Custom field, Login.
      "off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login",
      // Ported from the older WordPress-page builder (Gate D, 26 Nov 2026; design/widgets/ported.ts).
      "book-now", "oliver-invoice", "pay-button", "text-path", "table-of-contents", "facebook-embed", "facebook-page", "hotspot", "sitemap", "author-box", "post-navigation", "price-list",
      // Ported from the older Creative Studio (11 Nov 2026): shapes, a photo in a shape, a photo collage, charts.
      "shape", "frame", "photo-grid", "chart",
    ],
    exports: ["html", "folder"],
  },
  document: {
    id: "document", label: "Documents", studio: "Document Studio", page: "print", status: "built", phase: 2,
    widgets: ["group", "heading", "text", "data-field", "line-items", "totals", "price-table", "signature", "page-break", "image", "icon-list", "spacer", "divider", "site-logo", "testimonial", "button", "proposal-block", "alert", "progress-bar", "code"],
    exports: ["pdf", "html"],
    sizes: [IN(8.5, 11, "letter"), IN(8.27, 11.69, "a4"), IN(8.5, 14, "legal")],
  },
  designhub: {
    id: "designhub", label: "Canvas Studio", studio: "Canvas Studio", page: "canvas", status: "built", phase: 3,
    // Frame, Grid and Chart: ported from the older Creative Studio (11 Nov 2026).
    // Line, Graphic, Table and Text combination: the approved Canvas mockup (Canvas parity, 16 Nov 2026), in its order.
    widgets: ["heading", "text", "image", "shape", "icon", "qr-code", "button", "icon-list", "divider", "site-logo", "text-combo", "line", "graphic", "frame", "photo-grid", "chart", "table",
      // The mockup's Apps (16 Nov 2026): Review card, Product card, Countdown, Mockup.
      "review-card", "product-card", "countdown", "mockup", "drawing", "template", "your-designs"],
    // MP4 and GIF: Animate (approved Canvas mockup piece 14, 16 Nov 2026).
    exports: ["png", "jpg", "pdf", "mp4", "gif"],
    sizes: [PX(1080, 1080, "square"), PX(1920, 1080, "presentation"), IN(8.5, 11, "flyer-letter", 0.125), IN(3.5, 2, "business-card", 0.125), IN(4, 6, "postcard", 0.125), IN(24, 36, "poster", 0.125)],
  },
  logo: {
    id: "logo", label: "Media Studio", studio: "Media Studio", page: "canvas", status: "built", phase: 3,
    // The approved Media Studio mockup's list (16 Nov 2026): Logo template, Curved text and Monogram join the Logo group.
    widgets: ["logo-template", "text-mark", "curved-text", "monogram", "shape", "icon", "image"],
    exports: ["svg", "png"],
    sizes: [PX(512, 512, "icon"), PX(1200, 400, "horizontal"), PX(800, 800, "primary")],
  },
  social: {
    // 11 Nov 2026 (Brandon): Social Studio is Social Hub, and a post's picture is made in
    // Canvas Studio (the post builder's Create this with Canvas Studio, mode designhub).
    // No door opens this mode now; a design saved in it opens under Canvas Studio's name.
    id: "social", label: "Social", studio: "Canvas Studio", page: "canvas", status: "built", phase: 4,
    widgets: ["heading", "text", "image", "shape", "site-logo", "button"],
    exports: ["png", "jpg"],
    sizes: [PX(1080, 1080, "instagram-square"), PX(1080, 1350, "instagram-portrait"), PX(1080, 1920, "story"), PX(1200, 630, "facebook-link"), PX(1200, 627, "linkedin"), PX(1200, 900, "google-business")],
  },
  // Email Studio (22 Oct 2026): the email-safe set. No forms, no effects, no
  // menus, no maps; a video is its picture linking to the video. Compiled by
  // email/compileEmail.ts to a 600px table layout, never by compile.ts.
  email: {
    id: "email", label: "Email Studio", studio: "Email Studio", page: "email", status: "built", phase: 5,
    widgets: [
      // The Box is Elementor's Container: side by side it compiles to a table row (28 Oct 2026).
      "group", "heading", "text", "button", "buttons", "image", "site-logo", "divider", "spacer",
      "image-box", "icon-list", "testimonial", "counter", "rating", "progress-bar", "alert", "cta", "social-icons", "video", "email-footer",
      // Custom field (the offer file's custom_field, 26 Nov 2026): one merge field, styled like text.
      "custom-field",
      // Ported from the older email builder (Gate D, 26 Nov 2026): Icon, Icon box, Price table, Price list, Raw HTML,
      // Product cards, Posts (the stories the author adds) and Book now.
      "icon", "icon-box", "price-table", "price-list", "html", "product-cards", "email-posts", "book-now",
    ],
    exports: ["email"],
  },
};

/** The definitions a mode's panel offers right now (built ones only). */
export function widgetsForMode(mode: ModeId, offered: boolean = STUDIO_OFFERED_WIDGETS): WidgetDef[] {
  // The 26 Nov 2026 widgets are offered only while their switch is on (design/offeredSwitch.ts), as in studios.ts.
  return MODES[mode].widgets.map((t) => WIDGETS[t]).filter((d): d is WidgetDef => !!d && d.modes.includes(mode) && (offered || !tileHeld(d.type, "", mode)));
}

/** Types a mode declares that no file defines yet: the later phases' work list. */
export function plannedForMode(mode: ModeId): string[] {
  return MODES[mode].widgets.filter((t) => !WIDGETS[t]);
}
