/**
 * design/samples/canvas.ts — starting points for the canvas modes: a flyer
 * (print, with bleed), a social post, and a logo built from the business name.
 * Words are placeholders the author replaces; colors are brand/theme tokens.
 */
import type { DesignDoc, DesignSite, ModeId, PageSize, WidgetNode } from "../schema";
import { DEFAULT_THEME } from "../schema";

function site(id: string, name: string, doc: DesignDoc): DesignSite {
  return { schema: "ia-design-site", version: 1, id, name, theme: doc.theme, header: [], footer: [], pages: [doc] };
}

function canvasDoc(mode: ModeId, id: string, title: string, size: PageSize, widgets: WidgetNode[], background = "@bg"): DesignDoc {
  return {
    schema: "ia-design", version: 1, mode, id, title, size,
    theme: { ...DEFAULT_THEME, preset: "classic" },
    sections: [{ id: "canvas", style: { base: { background } }, columns: [{ id: "canvas-c1", widgets }] }],
  };
}

/** A US-letter flyer at 96 px per inch, 1/8" bleed. */
export function flyerSample(business: string): DesignSite {
  const W = 816, H = 1056;
  return site("design-flyer", business, canvasDoc("designhub", "flyer", "Flyer", { name: "flyer-letter", width: 8.5, height: 11, unit: "in", bleed: 0.125 }, [
    { id: "band", type: "shape", content: {}, options: { kind: "rect", fill: "@action" }, frame: { x: -12, y: -12, w: W + 24, h: 420 } },
    { id: "logo", type: "site-logo", content: {}, frame: { x: 56, y: 48, w: 180, h: 72 } },
    { id: "title", type: "heading", content: { text: "Spring clean-up, booked in one call" }, options: { level: "h1" }, style: { base: { color: "@on-action", fontSize: 60 } }, frame: { x: 56, y: 150, w: W - 112, h: 200 } },
    { id: "body", type: "text", content: { body: "<p>Beds edged, leaves gone, lawn ready for the season. Tell us when, we do the rest.</p>" }, style: { base: { fontSize: 24 } }, frame: { x: 56, y: 470, w: W - 112, h: 140 } },
    { id: "list", type: "icon-list", content: { items: [{ text: "Free quote in 24 hours" }, { text: "Insured crews" }, { text: "Pay online after the job" }] }, frame: { x: 56, y: 630, w: 420, h: 140 } },
    { id: "cta", type: "button", content: { label: "Scan to book" }, frame: { x: 56, y: 860, w: 300, h: 72 } },
    { id: "qr", type: "qr-code", content: { url: "https://example.com/book" }, frame: { x: W - 56 - 200, y: 790, w: 200, h: 200 } },
  ], "@bg"));
}

/** A square social post. */
export function socialSample(business: string, mode: ModeId = "designhub"): DesignSite {
  const S = 1080;
  return site("design-post", business, canvasDoc(mode, "post", "Social post", { name: "instagram-square", width: S, height: S, unit: "px" }, [
    { id: "bg", type: "shape", content: {}, options: { kind: "rect", fill: "@surface" }, frame: { x: 0, y: 0, w: S, h: S } },
    { id: "dot", type: "shape", content: {}, options: { kind: "ellipse", fill: "@action" }, frame: { x: 700, y: -160, w: 560, h: 560 } },
    { id: "title", type: "heading", content: { text: "This week only: free first visit" }, options: { level: "h1" }, style: { base: { fontSize: 88 } }, frame: { x: 80, y: 360, w: 900, h: 330 } },
    { id: "body", type: "text", content: { body: "<p>Book by Friday and the first visit is on us.</p>" }, style: { base: { fontSize: 38, color: "@muted" } }, frame: { x: 80, y: 720, w: 900, h: 120 } },
    { id: "logo", type: "site-logo", content: {}, frame: { x: 80, y: 900, w: 260, h: 100 } },
  ]));
}

/** A logo from the business name: a mark and a text mark. */
export function logoSample(business: string): DesignSite {
  const name = business || "Your Business";
  return site("design-logo", name, canvasDoc("logo", "logo", `${name} logo`, { name: "primary", width: 800, height: 800, unit: "px" }, [
    { id: "mark-bg", type: "shape", content: {}, options: { kind: "rect", fill: "@action", radius: 64 }, frame: { x: 250, y: 120, w: 300, h: 300 } },
    { id: "mark-icon", type: "icon", content: { icon: "leaf" }, style: { base: { color: "@on-action" } }, frame: { x: 300, y: 170, w: 200, h: 200 } },
    { id: "name", type: "text-mark", content: { text: name, tagline: "" }, options: { weight: "800", spacing: 2, case: "none" }, style: { base: { align: "center" } }, frame: { x: 40, y: 470, w: 720, h: 140 } },
  ], "@bg"));
}

/** The first letters of up to two words ("Briarwood Lawn Care" is "BL"). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join("") || "?").toUpperCase();
}

/**
 * Logo starting points (parity spec item 23, M2): a monogram, a wordmark, an
 * emblem, a badge and a mark beside the name. Each is built from the business
 * name in the brand's colors, then changed like any design.
 */
export function logoStartingPoints(business: string): { id: string; name: string; site: DesignSite }[] {
  const name = business || "Your Business";
  const ini = initialsOf(name);
  const size = { name: "primary", width: 800, height: 800, unit: "px" as const };
  const make = (id: string, title: string, widgets: WidgetNode[]) => ({ id, name: title, site: site(`design-logo-${id}`, name, canvasDoc("logo", "logo", `${name} logo`, size, widgets, "@bg")) });
  return [
    make("monogram", "Monogram", [
      { id: "mark-bg", type: "shape", content: {}, options: { kind: "ellipse", fill: "@action" }, frame: { x: 200, y: 200, w: 400, h: 400 } },
      { id: "mark-letters", type: "heading", content: { text: ini }, options: { level: "h1" }, style: { base: { fontSize: 180, color: "@on-action", align: "center" } }, frame: { x: 200, y: 290, w: 400, h: 220 } },
    ]),
    make("wordmark", "Wordmark", [
      { id: "name", type: "text-mark", content: { text: name, tagline: "" }, options: { weight: "800", spacing: 1, case: "none" }, style: { base: { align: "center", color: "@action" } }, frame: { x: 40, y: 320, w: 720, h: 160 } },
    ]),
    make("emblem", "Emblem", [
      { id: "ring", type: "shape", content: {}, options: { kind: "ellipse", fill: "@bg", stroke: "@action", strokeWidth: 14 }, frame: { x: 170, y: 60, w: 460, h: 460 } },
      { id: "mark-icon", type: "icon", content: { icon: "leaf" }, style: { base: { color: "@action" } }, frame: { x: 300, y: 190, w: 200, h: 200 } },
      { id: "name", type: "text-mark", content: { text: name, tagline: "Since 2026" }, options: { weight: "800", spacing: 4, case: "upper" }, style: { base: { align: "center" } }, frame: { x: 40, y: 560, w: 720, h: 170 } },
    ]),
    make("badge", "Badge", [
      { id: "badge", type: "shape", content: {}, options: { kind: "rect", fill: "@action", radius: 40 }, frame: { x: 60, y: 260, w: 680, h: 280 } },
      { id: "name", type: "text-mark", content: { text: name, tagline: "" }, options: { weight: "800", spacing: 2, case: "upper" }, style: { base: { align: "center", color: "@on-action" } }, frame: { x: 100, y: 330, w: 600, h: 140 } },
    ]),
    make("beside", "Mark beside the name", [
      { id: "mark-bg", type: "shape", content: {}, options: { kind: "rect", fill: "@action", radius: 48 }, frame: { x: 40, y: 300, w: 200, h: 200 } },
      { id: "mark-icon", type: "icon", content: { icon: "leaf" }, style: { base: { color: "@on-action" } }, frame: { x: 80, y: 340, w: 120, h: 120 } },
      { id: "name", type: "text-mark", content: { text: name, tagline: "Your line here" }, options: { weight: "800", spacing: 1, case: "none" }, style: { base: { align: "left" } }, frame: { x: 270, y: 320, w: 500, h: 170 } },
    ]),
  ];
}
