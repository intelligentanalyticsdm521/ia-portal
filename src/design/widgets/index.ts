/**
 * design/widgets/index.ts — THE widget registry. One type, one definition.
 *
 * Same rule as oliver-api's lib/pdfFamilies/index.js: two files claiming one
 * type is an error at load, never a silent winner.
 */
import type { WidgetDef } from "./types";
import { BASIC_WIDGETS } from "./basic";
import { GENERAL_WIDGETS } from "./general";
import { SITE_WIDGETS } from "./site";
import { DOCUMENT_WIDGETS } from "../documents/widgets";
import { DESIGN_WIDGETS } from "./design";
import { EMAIL_WIDGETS } from "../email/widgets";
import { SHOP_WIDGETS } from "./shop";
import { WORDPRESS_WIDGETS } from "../wordpress/widgets";
import { PLAN_CALCULATOR } from "./planCalculator";
import { ASK_EXAMPLE } from "./askExample";
import { LOGO_WIDGETS } from "./logo";
import { CANVAS_MORE_WIDGETS } from "./canvasMore";
import { CANVAS_APP_WIDGETS } from "./canvasApps";
import { DRAWING } from "./drawing";
import { OFFERED_WIDGETS } from "./offered";
import { PORTED_WIDGETS } from "./ported";

const GROUPS: [string, WidgetDef[]][] = [
  ["basic", BASIC_WIDGETS],
  ["general", GENERAL_WIDGETS],
  ["site", SITE_WIDGETS],
  ["documents", DOCUMENT_WIDGETS],
  ["design", DESIGN_WIDGETS],
  // Email Studio's own: the footer with the unsubscribe link (22 Oct 2026).
  ["email", EMAIL_WIDGETS],
  // The Shop and the donate button on OLIVER Payments (SCOPE_ARION_REDESIGN step 6).
  ["shop", SHOP_WIDGETS],
  // Website Studio on a WordPress page: its parts, sections and blocks (one Design Studio, 11 Nov 2026).
  ["wordpress", WORDPRESS_WIDGETS],
  // Prices that add up as the visitor picks, and the Monthly/Yearly switch (getida.ai Pricing, 15 Nov 2026).
  ["planCalculator", [PLAN_CALCULATOR]],
  // A question and IDA's answer typed in turn, marked as a sample (getida.ai's hero, approved 15 Nov 2026).
  ["askExample", [ASK_EXAMPLE]],
  // Media Studio's Logo template, Curved text and Monogram (approved Media Studio mockup, 16 Nov 2026).
  ["logo", LOGO_WIDGETS],
  // Canvas Studio's Line, Graphic, Table and Text combination (approved Canvas mockup, 16 Nov 2026).
  ["canvasMore", CANVAS_MORE_WIDGETS],
  // Canvas Studio's Review card, Product card and Mockup (the approved Canvas mockup's Apps, 16 Nov 2026).
  ["canvasApps", CANVAS_APP_WIDGETS],
  // Canvas Studio's Drawing (pen, marker, highlighter, eraser; 16 Nov 2026).
  ["drawing", [DRAWING]],
  // The offer file's widgets no panel drew: Off-canvas, Posts carousel, Product cards, Product line items, Custom field, Login (26 Nov 2026).
  ["offered", OFFERED_WIDGETS],
  // Ported from the older WordPress-page builder (Gate D, 26 Nov 2026): Book now, OLIVER invoice, Pay button, Text path,
  // Table of contents, Facebook page and embed, Hotspot, Sitemap, Author box, Post navigation, Price list, Posts (email).
  ["ported", PORTED_WIDGETS],
];

export const WIDGETS: Record<string, WidgetDef> = {};
export const FILE_OF_TYPE: Record<string, string> = {};

/** Later phases (documents, design, logo, social) add their files here. */
export function registerWidgets(file: string, defs: WidgetDef[]) {
  for (const d of defs) {
    if (FILE_OF_TYPE[d.type]) {
      throw new Error(`Two widget files define "${d.type}": ${FILE_OF_TYPE[d.type]} and ${file}.`);
    }
    FILE_OF_TYPE[d.type] = file;
    WIDGETS[d.type] = d;
  }
}

for (const [file, defs] of GROUPS) registerWidgets(file, defs);

export function widgetDef(type: string): WidgetDef | undefined {
  return WIDGETS[type];
}

export function knownTypes(): Set<string> {
  return new Set(Object.keys(WIDGETS));
}

/** Elementor slug → our widget type, for migration and the coverage list. */
export function elementorMap(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of Object.values(WIDGETS)) for (const slug of d.elementor) if (!out[slug]) out[slug] = d.type;
  return out;
}
