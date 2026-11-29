// test/property-measure.test.mjs — Measure the property and smart pricing in the
// Portal (SPARK Sales Authority; Brandon, 22 Oct 2026). The pure halves are
// executed; the screens are source-pinned. test/fixtures/property-measure-cases.json
// is byte-identical with oliver-api's, whose suite runs the same cases.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { measureGeometry, lineForShape, quantityIn, measureWords } from "../src/lib/propertyMeasure/geometry.ts";
import { project, unproject, tilesFor, tileUrl, fitZoom } from "../src/lib/propertyMeasure/mercator.ts";
import { measuredNodes, measuredLanding } from "../src/components/propertyMeasure/measuredNodes.ts";
import { priceLineUnitNote } from "../src/builder/widgets/priceLine.ts";
import { pricedLinesOf } from "../src/components/propertyMeasure/smartPricingLines.ts";
import { unitsLine } from "../src/components/propertyMeasure/unitsLine.ts";
import { lineTotals } from "../src/builder/totals.ts";
import { pricedOnOneBasis } from "../src/builder/templates.ts";
import { emptyDocument, makeSection, emptyColumn, addSection } from "../src/builder/model.ts";

const CASES = JSON.parse(readFileSync(new URL("./fixtures/property-measure-cases.json", import.meta.url), "utf8"));
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the shared cases: the Portal measures and prices every shape exactly as oliver-api does", () => {
  for (const c of CASES.measures) assert.deepEqual(measureGeometry(c.geometry), c.measure, c.name);
  for (const c of CASES.lines) assert.deepEqual(lineForShape(c.shape), c.line, c.name);
  const polk = CASES.measures.find((c) => c.name === "polk_parcel_3850_merle_hay").measure.sq_ft;
  assert.ok(Math.abs(polk - CASES.survey.polk_parcel_3850_merle_hay_sq_ft) / CASES.survey.polk_parcel_3850_merle_hay_sq_ft < 0.005);
  assert.equal(measureWords({ kind: "area", sq_ft: 42300, acres: 0.97 }), "42,300 sq ft (0.97 acres)");
  assert.equal(quantityIn(CASES.measures[3].geometry, "acres"), null);
});

test("the map's arithmetic: a point projects and comes back; the tiles cover the view; a fit holds every point", () => {
  const p = [-93.701231, 41.6314344];
  const [x, y] = project(p, 18);
  const back = unproject([x, y], 18);
  assert.ok(Math.abs(back[0] - p[0]) < 1e-9 && Math.abs(back[1] - p[1]) < 1e-9);
  const tiles = tilesFor(x - 400, y - 240, 800, 480, 18);
  assert.ok(tiles.length >= 12 && tiles.length <= 20);
  assert.match(tileUrl({ provider: "osm", attribution: "" }, 18, tiles[0].x, tiles[0].y), /^https:\/\/tile\.openstreetmap\.org\/18\/\d+\/\d+\.png$/);
  assert.match(tileUrl({ provider: "mapbox", token: "pk.test", attribution: "" }, 18, 1, 2), /^https:\/\/api\.mapbox\.com\/v4\/mapbox\.satellite\/18\/1\/2@2x\.jpg90\?access_token=pk\.test$/);
  assert.equal(tileUrl({ provider: "mapbox", token: null, attribution: "" }, 18, 1, 2), "https://tile.openstreetmap.org/18/1/2.png", "no token = OpenStreetMap");
  const ring = CASES.measures.find((c) => c.name === "polk_parcel_3850_merle_hay").geometry.coordinates[0];
  const z = fitZoom(ring, 760, 480, 30);
  const xs = ring.map((q) => project(q, z)[0]);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 700);
});

test("Add to the proposal: one priced line per kept shape with the measured quantity and the pricing type, the map as an image", () => {
  const lines = CASES.lines.map((c) => c.line).filter(Boolean);
  const nodes = measuredNodes({ address: "3850 Merle Hay Rd, Des Moines, IA", lines, exhibit: "data:image/jpeg;base64,/9j/AAAA" });
  assert.equal(nodes[0].kind, "image");
  assert.equal(nodes[0].props.src, "data:image/jpeg;base64,/9j/AAAA", "the document model reads src");
  assert.equal(nodes[0].props.image, undefined, "stored once: every reader takes src (D-PROPERTY-MAPS-DOC-OVER-1MB)");
  const priced = nodes.slice(1);
  assert.equal(priced.length, lines.length);
  assert.ok(priced.every((w) => w.kind === "price_line"));
  assert.equal(priced[0].props.quantity, 99.699, "the measurement (in thousands, for a sub-cent rate) is the quantity, not 1");
  assert.equal(priced[0].props.unit_price, 4, "$0.004 a sq ft is $4.00 per 1,000 sq ft: OLIVER keeps whole cents");
  assert.equal(priced[0].props.cadence, "per push");
  assert.equal(priced[0].props.unit_label, "per 1,000 sq ft (99,699 sq ft measured)");
  // Through the ONE money path: totals.ts adds each line as quantity × rate...
  const section = makeSection({ label: "Measured", columns: [{ ...emptyColumn(), widgets: priced }] });
  const doc = addSection(emptyDocument(), section);
  const t = lineTotals(doc);
  assert.equal(t[0].line_total, 398.8);
  // ...and a per-push line beside a seasonal one is "priced per event", never one total.
  assert.equal(pricedOnOneBasis(doc), false);
  assert.equal(measuredNodes({ address: "x", lines, exhibit: null })[0].kind, "price_line", "no picture asked for, none added");
  const fromCatalog = measuredNodes({ address: "x", lines: [{ ...lines[0], offering_id: "aaaaaaaa-0000-0000-0000-000000000001", price_id: "bbbbbbbb-0000-0000-0000-000000000001" }], exhibit: null })[0];
  assert.equal(t.length, lines.length);
  assert.equal(fromCatalog.props.quantity, 99.699);
  assert.equal(fromCatalog.props.overrides.unit_price, 4, "the rate the business set is typed over the catalogue");
  // The smart-pricing call reads the same lines.
  const asked = pricedLinesOf(doc);
  assert.equal(asked.length, lines.length);
  assert.deepEqual(Object.keys(asked[0]).sort(), ["cadence", "description", "key", "offering_id", "quantity"]);
});

test("gating: both doors read their own catalog keys; below Authority the plan card, never an error", () => {
  const dialog = src("src/components/propertyMeasure/MeasurePropertyDialog.tsx");
  assert.match(dialog, /useSalesFeature\(PROPERTY_MEASURE_KEY\)/);
  // Named Property Maps by Brandon, 3 Nov 2026.
  assert.match(dialog, /if \(gate\.locked\) \{[\s\S]{0,400}<FeatureLocked name="Property Maps" requiredPlan=\{gate\.needs\}/);
  const hook = src("src/components/propertyMeasure/useSalesFeature.ts");
  assert.match(hook, /PROPERTY_MEASURE_KEY = "spark_sales_property_measure"/);
  assert.match(hook, /SMART_PRICING_KEY = "spark_sales_smart_pricing"/);
  assert.match(hook, /locked: !!entry && entry\.allowed === false/, "only a decided no locks (undecided opens; the API meters spend)");
  const keys = JSON.parse(readFileSync(new URL("./fixtures/feature-keys.json", import.meta.url), "utf8")).keys;
  assert.ok(keys.includes("spark_sales_property_measure") && keys.includes("spark_sales_smart_pricing"), "both keys are in the catalog copy");
  const smart = src("src/components/propertyMeasure/SmartPricing.tsx");
  assert.match(smart, /if \(gate\.locked \|\| !lines\.length\)/, "a locked business never calls the API");
  assert.match(smart, /comes with <strong>\{smart\.needs\}<\/strong>/);
  assert.match(smart, /if \(smart\.locked \|\| !a\) return null;/, "under the minimum history nothing is shown beside a line");
});

test("the doors: the builder's Property Maps widget opens Property Maps, the deal card opens Map a property; the builder shows smart pricing by the line and the total", () => {
  const b = src("src/builder/proposal/ProposalStudio.tsx");
  // 6 Nov 2026 (Brandon): the top-bar button is gone; the Property Maps widget in the Elements
  // list opens the box. One Creative Studio (11 Nov 2026): the result lands at the selection
  // in Document Studio (test/property-maps-widget.test.mjs).
  assert.doesNotMatch(b, /<button[^>]*data-measure-property/);
  assert.match(b, /if \(isPropertyMapsTile\(kind\)\) \{[\s\S]{0,200}setMeasuring\(true\);\s*return true;/);
  assert.match(b, /onAdd=\{\(r: MeasureResult\) => \{\s*placePicked\(measuredNodes\(r\), \{ afterLastPriced: true \}\);/);
  assert.match(b, /<SmartPricePanel smart=\{smart\} doc=\{doc\} noTotal=\{!!perEventBasis\} \/>/, "no total comparison on a document priced per event");
  assert.match(b, /<SmartPriceHint smart=\{smart\} widgetId=\{w\.id\} \/>/);
  const d = src("src/pages/spark/SparkDealsPage.tsx");
  // Wave 5 (28 Nov 2026, RR-k3): the card's ... menu item carries the hook (lib/dealCard.ts DEAL_ACTION_HOOKS).
  assert.match(src("src/lib/dealCard.ts"), /measure: "data-measure-deal",/);
  assert.match(d, /case "measure": measureDeal\(d\); break;/);
  // 3 Nov 2026: Measure opens Property Maps > Map a property, set to the deal (test/property-maps.test.mjs).
  assert.match(d, /navigate\(`\$\{PROPERTY_MAPS_ROUTE\}\?map=new`, \{ state: \{ preset \} \}\)/);
  const work = src("src/components/propertyMeasure/MeasureWorkspace.tsx");
  assert.match(work, /\/property-measure\?deal_id=\$\{o\.deal\.dealId\}/, "a deal's saved measurements are offered");
  assert.match(work, /Use these/, "next season's quote re-uses them in one click");
});

test("found clicking it (22 Oct 2026): a sub-cent rate prints its own digits, and the lines land after the last priced line", () => {
  const m = (n) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  assert.equal(priceLineUnitNote({ quantity: 51295, unitPrice: 0.004, unitLabel: "per sq ft" }, m), "51295 × $0.004 · per sq ft");
  assert.equal(priceLineUnitNote({ quantity: 12, unitPrice: 18, unitLabel: "Per 1,000 sq ft" }, m), "12 × $18.00 · Per 1,000 sq ft", "whole cents print as before");
  assert.equal(priceLineUnitNote({ quantity: 3, unitPrice: 0.5, unitLabel: "" }, m), "3 × $0.50");
  const lines = CASES.lines.map((c) => c.line).filter(Boolean);
  const priced = measuredNodes({ address: "x", lines: lines.slice(0, 1), exhibit: null });
  const words = { id: "w-words", kind: "text", props: { text: "Signature" } };
  const costs = makeSection({ label: "Costs", columns: [{ ...emptyColumn(), widgets: priced }] });
  const sign = makeSection({ label: "Sign", columns: [{ ...emptyColumn(), widgets: [words] }] });
  const doc = addSection(addSection(emptyDocument(), costs), sign);
  const at = measuredLanding(doc);
  assert.equal(at.kind, "widget");
  assert.equal(at.id, priced[0].id, "after the last priced line, not under the signature");
  assert.equal(measuredLanding(emptyDocument()), null);
});

test("D-MEASURE-CONDO-UNITS (31 Oct 2026): at a condominium the panel says the figures are one unit's; one parcel, no line", () => {
  // oliver-api's facts at 431 7th St S, Minneapolis: 304 unit parcels drawn with the tower's outline.
  assert.equal(unitsLine({ unit_count: 304 }), "This building has 304 units on the county's records. The figures below are for one unit.");
  assert.equal(unitsLine({ unit_count: 1304 }), "This building has 1,304 units on the county's records. The figures below are for one unit.");
  assert.equal(unitsLine({ unit_count: 2 }), "This building has 2 units on the county's records. The figures below are for one unit.");
  assert.equal(unitsLine({ unit_count: null }), null, "one parcel, or neighbors with outlines of their own");
  assert.equal(unitsLine({ unit_count: 1 }), null);
  assert.equal(unitsLine({}), null, "a measurement saved before the count carries none");
  assert.equal(unitsLine(null), null);
  // The panel lives in the one body both frames draw (MeasureWorkspace, 3 Nov 2026).
  const dialog = src("src/components/propertyMeasure/MeasureWorkspace.tsx");
  const card = dialog.slice(dialog.indexOf("function FactsCard"), dialog.indexOf("function ShapeRow"));
  assert.match(card, /const units = unitsLine\(facts\);/);
  const line = card.indexOf("data-county-units");
  assert.ok(line > card.indexOf("{facts.county}</div>") && line < card.indexOf('row("Parcel"'), "the line sits above the figures it describes");
  assert.match(dialog, /unit_count\?: number \| null;/);
});
