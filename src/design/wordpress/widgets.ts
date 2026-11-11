/**
 * design/wordpress/widgets.ts — Website Studio's own widgets for a WordPress
 * page (one Design Studio, its WordPress config; 11 Nov 2026, loose end 1).
 *
 * Three kinds, all in the ONE registry and tagged for website mode, offered
 * only by the `wordpress` studio (design/studios.ts):
 *
 *   wp-block           a website block the engine has no widget for (a hero's
 *                      part, a counter, Book Now), drawn by the website
 *                      renderer (builder/render.ts + siteRender.ts) exactly as
 *                      the page it came from, and published by arion-api as
 *                      before. Its settings are the section's field spec or
 *                      the block's own definition, drawn by the studio host.
 *   wp-section:<key>   a section arion-api builds from the business's own
 *                      details (Hero banner, What you do, Contact and form):
 *                      a door, the host asks the server and puts the section
 *                      on the page.
 *   wp:<kind>          every other website block (Video, Google Maps, Book
 *                      Now, IA Reviews and the rest): lands as a wp-block with
 *                      the block's own defaults.
 *
 * The plan locks are the website plan's (sitePlan.ts), handed in by the host
 * (DesignBuilder widgetLocks), never decided here.
 */
import { DOCUMENT_CSS, makeContext, renderWidget, type RenderContext } from "../../builder/render";
import type { Widget as BWidget } from "../../builder/model";
import { adapterText, widgetsFor, WIDGETS_BY_KIND } from "../../builder/registry";
import { renderSiteWidget, SITE_CSS } from "../../builder/adapters/website/siteRender";
import { SITE_PREMADE } from "../../builder/adapters/website/siteTemplates";
import { esc, minCss } from "../html";
import type { WidgetDef } from "../widgets/types";
import { WP_BLOCK } from "./bridge";

const WEB: WidgetDef["modes"] = ["website"];

/** The website kinds the engine draws itself (design/wordpress/bridge.ts wpForward) or holds as a Box. */
const ENGINE_KINDS = new Set(["container", "grid", "inner-section", "heading", "paragraph", "image", "button", "divider", "spacer", "list"]);

export const WP_SECTION = "wp-section:";
export const WP_PART = "wp:";
export const wpSectionType = (key: string) => `${WP_SECTION}${key}`;
export const wpPartType = (kind: string) => `${WP_PART}${kind}`;
export const sectionKeyOf = (type: string): string | null => (type.startsWith(WP_SECTION) ? type.slice(WP_SECTION.length) : null);
export const partKindOf = (type: string): string | null => (type.startsWith(WP_PART) ? type.slice(WP_PART.length) : null);

const cloneJson = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? {}));

/** The context a page's blocks are drawn with when the host gives none (a template thumbnail). */
function fallbackCtx(): RenderContext {
  return makeContext({ v: 2, settings: { style: "site" }, sections: [] }, { mode: "view", extra: renderSiteWidget });
}

export const WP_BLOCK_DEF: WidgetDef = {
  type: WP_BLOCK, label: "Website part", group: "Site", modes: WEB, elementor: [],
  hint: "A part of your WordPress page, drawn the way your website draws it.",
  slots: { kind: { type: "data", label: "Kind" } },
  css: minCss(DOCUMENT_CSS + SITE_CSS) + ".ds-legacy.bx-doc{background:transparent;color:inherit;font-size:inherit;padding:0;max-width:none;box-shadow:none}",
  render(w, ctx) {
    const source = (w.ext?.source ?? null) as BWidget | null;
    if (!source) return "";
    const rc = (ctx.extras?.siteCtx as RenderContext | undefined) ?? fallbackCtx();
    const vars = ` style="--bx-accent:${esc(rc.accent)};--bx-head:${esc(rc.headingFont)};--bx-body:${esc(rc.bodyFont)}"`;
    return `<div${ctx.root("ds-legacy bx-doc bx-style-site", vars)}>${renderWidget(source, rc)}</div>`;
  },
};

/** The settings panel's name for a placed part: the section's own name (Hero banner), or the block's (Counter). */
WP_BLOCK_DEF.titleOf = (w) => {
  const kind = String((w.ext?.source as { kind?: string } | undefined)?.kind ?? w.content?.kind ?? "");
  if (kind === "site_custom") return "Built on the website";
  if (kind.startsWith("site_")) return SITE_PREMADE.find((p) => p.kind === kind.slice(5))?.name ?? "Website section";
  return WIDGETS_BY_KIND[kind]?.label ?? "Website part";
};

/** The sections arion-api builds, as tiles (the older builder's "Pre-made sections", one per kind). */
export const WP_SECTION_TILES: WidgetDef[] = SITE_PREMADE.map((p): WidgetDef => ({
  type: wpSectionType(p.key), label: p.name, group: "Sections", modes: WEB, elementor: [], slots: {}, css: "",
  hint: p.description,
  // A door: the studio host builds the section on the server (onPickWidget).
  make: (id) => ({ id, type: "heading", content: { text: p.name }, options: { level: "h2" } }),
  render: () => "",
}));

function partGroup(category: string): WidgetDef["group"] {
  if (category === "Basic") return "Basic";
  // The registry's own category for our widgets (Book Now, IA Reviews) is the company's name.
  if (category === "Site" || /^Intelligent /.test(category)) return "Site";
  return "General";
}

/** Every other website block, landing with its own defaults. */
export const WP_PART_TILES: WidgetDef[] = widgetsFor("website")
  .filter((d) => !ENGINE_KINDS.has(d.kind) && !d.kind.startsWith("site_"))
  .map((d): WidgetDef => ({
    type: wpPartType(d.kind), label: d.label, group: partGroup(d.category), modes: WEB, elementor: [], slots: {}, css: "",
    hint: adapterText(d.description, "website"),
    make: (id) => ({ id, type: WP_BLOCK, content: { kind: d.kind }, ext: { source: { id, kind: d.kind, props: cloneJson(d.defaults) } } }),
    render: () => "",
  }));

export const WORDPRESS_WIDGETS: WidgetDef[] = [WP_BLOCK_DEF, ...WP_SECTION_TILES, ...WP_PART_TILES];

/** Website Studio for a WordPress page: the engine's own widgets the bridge publishes, the sections, the parts. */
export const WORDPRESS_SUBSET: string[] = [
  "group", "heading", "text", "image", "button", "divider", "spacer", "icon-list",
  ...WP_SECTION_TILES.map((d) => d.type),
  ...WP_PART_TILES.map((d) => d.type),
];
