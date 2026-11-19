/**
 * components/propertyMeasure/measuredNodes.ts — what "Add to the proposal"
 * puts on the page (Measure the property, 22 Oct 2026). PURE.
 *
 *   · the measured map, an ordinary Image widget, when one was made, stored
 *     ONCE under `src` (D-PROPERTY-MAPS-DOC-OVER-1MB, 19 Nov 2026): every
 *     reader takes `src` (oliver-api's document model, pictureOf on the canvas
 *     and the customer's page, the Document Studio bridge). The picture is
 *     its stored ADDRESS when oliver-api kept it (PUT /property-measure/:id/
 *     exhibit answers `url`; the PDF fetches it), else the data: picture,
 *     once. It was written twice (`image` + `src`), and four maps took the
 *     document past 1 MB, which the save then lost;
 *   · one `price_line` per kept shape: its name, the measured quantity in the
 *     line's unit, the rate, "per sq ft (42,300 sq ft measured)" as the line's
 *     unit label, and the pricing type as its cadence. A line priced from the
 *     catalog keeps the catalog row (the wire's service_offering_id /
 *     service_price_id, so an accepted proposal still converts to a quote),
 *     and the name and rate the business set are its own typed values.
 *
 * Price lines are money (totals.ts PRICED_KINDS); lines on different pricing
 * types make the document "Priced per event — no single total", which is how
 * a per-push price and a seasonal price must read.
 */
import { makeWidget, type BuilderDocument, type Selection, type Widget } from "../../builder/model";
import { priceLinePropsFromCatalogue, selectionProps } from "../../builder/widgets";
import type { MeasuredLine } from "../../lib/propertyMeasure/geometry";

export interface MeasuredPick {
  address: string;
  lines: MeasuredLine[];
  exhibit: string | null;
}

export function measuredLineWidget(l: MeasuredLine): Widget {
  const base = {
    ...priceLinePropsFromCatalogue({
      name: l.name, description: "", unit_price: l.unit_price, cadence: l.cadence,
      offering_id: l.offering_id || "", price_id: l.price_id, label: l.unit_label,
    }),
    // AFTER the catalogue writer, which always says quantity 1: the measurement is the quantity.
    quantity: l.quantity,
  };
  if (!l.offering_id) return makeWidget("price_line", base);
  return makeWidget("price_line", {
    ...base,
    ...selectionProps("oliver:catalogue", { offeringId: String(l.offering_id), priceId: String(l.price_id || "") }),
    refresh: "live",
    on_empty: "hide",
    // The business named the shape and set the rate here: typed over the catalogue.
    overrides: { name: l.name, unit_price: l.unit_price, unit_label: l.unit_label },
  });
}

/**
 * THE PICTURE A PROPOSAL TAKES (D-PROPERTY-MAPS-DOC-OVER-1MB): the stored
 * address oliver-api answered for the exhibit (`{ data: { url } }` or the
 * unwrapped `{ url }`), else the picture itself. PURE.
 */
export function proposalPicture(answer: unknown, inline: string | null): string | null {
  const a = answer && typeof answer === "object" ? answer as Record<string, any> : null;
  const url = a ? (a.data && typeof a.data === "object" ? a.data.url : a.url) : null;
  return typeof url === "string" && /^https?:\/\//i.test(url) ? url : inline;
}

export function measuredNodes(r: MeasuredPick): Widget[] {
  const out: Widget[] = [];
  if (r.exhibit) {
    out.push(makeWidget("image", {
      src: r.exhibit,
      alt: `Measured map of ${r.address}`,
      caption: `Measured property: ${r.address}`,
    }));
  }
  for (const l of r.lines) out.push(measuredLineWidget(l));
  return out;
}

/**
 * WHERE THE MEASURED LINES LAND when nothing is selected: after the document's
 * last priced line (its "What it costs" part), not at the foot of the page
 * under the signature (found clicking it, 22 Oct 2026). Top-level lines only;
 * no priced line = null, and the engine's own placement rule decides. PURE.
 */
export function measuredLanding(doc: BuilderDocument): Selection | null {
  let spot: Selection | null = null;
  for (const section of doc.sections) {
    section.columns.forEach((col, columnIndex) => {
      col.widgets.forEach((w, widgetIndex) => {
        if (w.kind === "price_line" || w.kind === "priced_line") {
          spot = { kind: "widget", sectionId: section.id, columnIndex, widgetIndex, id: w.id };
        }
      });
    });
  }
  return spot;
}
