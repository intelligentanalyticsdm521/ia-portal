/**
 * builder/proposal/propertyMapsTile.ts: THE PROPERTY MAPS WIDGET.
 *
 * Brandon, 6 Nov 2026: "It's a SPARK feature used in Design Studio ... it
 * would still show just like the other widgets, but locked unless you have
 * SPARK Pro+", and "lets do that so they can drop it exactly where they want
 * it in the builder." It was a button in the builder's top bar
 * (data-measure-property) that landed the result where the caret was; the
 * button is gone and this tile is the one door in the document builder.
 *
 * ── A TILE, LIKE PRODUCT CARDS ────────────────────────────────────────────
 * The same shape as the two catalogue tiles beside it: the kind is never on a
 * page and never stored. Clicking the tile, or dropping it on the page, opens
 * Property Maps in a box (MeasurePropertyDialog), and what LANDS at the spot
 * it was dropped (or where the caret is, for a click) is ordinary widgets: the
 * measured map as an Image and one priced line per kept shape
 * (components/propertyMeasure/measuredNodes.ts). So a stored document never
 * holds a `property_maps` node, no renderer and no PDF path needs a case for
 * it, and closing the box without adding leaves the page as it was.
 *
 * ── DOCUMENT STUDIO ONLY ──────────────────────────────────────────────────
 * `adapters: ["proposal"]` (proposals, quotes and invoices share it). Website,
 * email, landing and brand panes never list it, and the Design Builder's own
 * widget set (src/design/widgets) has no Property Maps:
 * test/property-maps-widget.test.mjs pins both.
 *
 * ── LOCKED, NOT HIDDEN ────────────────────────────────────────────────────
 * The pane draws it greyed with the padlock unless the plan answer for
 * spark_sales_property_measure is allowed: true (lib/propertyMeasure/
 * propertyMaps.ts propertyMapsAnswer), with the sentence naming SPARK Pro.
 *
 * The pane draws the tile as a button with data-widget-kind="property_maps"
 * (WidgetPane.tsx writes data-widget-kind={w.kind}); the Sales walkthrough's
 * Self Guided step points at it (journeys/salesAddonJourney.ts).
 *
 * Pure.
 */
import type { WidgetDef } from "../registry";
import { bar, box, pictureFrom } from "../pictures";
import { PROPERTY_MAPS_TILE_KIND, propertyMapsAnswer } from "../../lib/propertyMeasure/propertyMaps";
import type { WidgetLock } from "../tier";

export { PROPERTY_MAPS_TILE_KIND };

export const PROPERTY_MAPS_TILE_DEF: WidgetDef = {
  kind: PROPERTY_MAPS_TILE_KIND,
  label: "Property Maps",
  description: "Measure the property from above and drop the map and one priced line per shape right here.",
  icon: "Ruler",
  picture: pictureFrom(box(3, 6, 18, 20) + bar(23, 8, 8) + bar(23, 14, 8) + bar(23, 20, 8)),
  category: "Intelligent Analytics",
  adapters: ["proposal"],
  defaults: {},
  controls: [],
};

export function isPropertyMapsTile(kind: unknown): boolean {
  return String(kind ?? "") === PROPERTY_MAPS_TILE_KIND;
}

/**
 * The pane's lock for the tile, from the plan answer's entry. Null only when
 * the entry says allowed: true. The reason is "plan" (a bigger plan opens it)
 * and the tier names SPARK, for the data attribute a test reads. PURE.
 */
export function propertyMapsTileLock(
  entry: { allowed?: boolean | null; needs?: string | null } | null | undefined,
): WidgetLock | null {
  const a = propertyMapsAnswer(entry);
  if (a.open) return null;
  return { reason: "plan", sentence: a.sentence || "", tier: "ia:spark" };
}

/** The lockedKinds map the shell hands the pane. PURE. */
export function propertyMapsLockedKinds(
  entry: { allowed?: boolean | null; needs?: string | null } | null | undefined,
): Record<string, WidgetLock> {
  const lock = propertyMapsTileLock(entry);
  return lock ? { [PROPERTY_MAPS_TILE_KIND]: lock } : {};
}
