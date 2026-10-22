/**
 * components/propertyMeasure/smartPricingLines.ts — the lines smart pricing asks
 * about (SPARK Sales Authority, 22 Oct 2026). PURE.
 */
import type { BuilderDocument } from "../../builder/model";
import { walkWidgets } from "../../builder/model";
import { priceLineFields } from "../../builder/widgets";

/** The priced lines of a document, keyed by widget id, as the compare call reads them. PURE. */
export function pricedLinesOf(doc: BuilderDocument) {
  const out: Array<{ key: string; description: string; offering_id: string | null; cadence: string | null; quantity: number }> = [];
  for (const { widget } of walkWidgets(doc)) {
    if (widget.kind !== "price_line" && widget.kind !== "priced_line") continue;
    const f = priceLineFields(widget.props as Record<string, unknown>);
    if (!f.name.trim() && !f.offeringId) continue;
    out.push({ key: widget.id, description: f.name || f.description, offering_id: f.offeringId || null, cadence: f.cadence, quantity: f.quantity });
  }
  return out;
}

