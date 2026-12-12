// test/property-maps.test.mjs — Property Maps, its own tool (Brandon approved the
// mockup 3 Nov 2026: scopes-and-research/MOCKUP_PROPERTY_MAPS_2026-11-03.html).
// The pure halves run; the steps are rendered from a held state; the pages are
// source-pinned.
//
//   1. the menu: CRM & Marketing > Sales > Property Maps after Proposals, on the
//      catalog key, routed, with its catalog row; the deal card and the builder
//      say the catalog's needs without a Pro plan
//   2. the start state (D-MEASURE-START-UNCLEAR): "Start here..." and the draw
//      buttons wait with "Find the property first."
//   3. Attach to: the contact, deal and proposal go on the save; the deal card
//      hands its deal over in the router's state, never the address bar
//   4. the tile counter: each tile once, one report a session, the street map apart
//   5. without OLIVER: the specs (each shape's size), no catalog, no $0 warning
//   6. the list page: counts, Find, Not in a quote yet, Open / Start a quote
//   7. the builder takes a map's lines once the document is open
//   8. help: the How To, the Tour and the Self Guided stop on the page
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PROPERTY_MAPS_KEY, PROPERTY_MAPS_ROUTE, PROPERTY_MAPS_WORDS, pricingModeOf, mapsListPath, addressLines,
  customerOrDeal, measuredWords, usedInWords, measuredOn, lookupsWords, mapMonthWords, lockedButtonWords,
} from "../src/lib/propertyMeasure/propertyMaps.ts";
import { createTileCounter, tileProviderOf, TILE_REPORT_PATH } from "../src/lib/propertyMeasure/tileCounter.ts";
import { MapStep, PriceStep } from "../src/components/propertyMeasure/MeasureWorkspace.tsx";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { menuPathForRoute } from "../src/help/helpDocs.ts";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";
import { SPARK_JOURNEY } from "../src/journeys/sparkJourney.ts";
import { topicById } from "../src/help/topics.ts";
import { unsafeHits } from "../scripts/help-safety.mjs";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const SQUARE = { type: "Polygon", coordinates: [[[-93.7, 41.6], [-93.6995, 41.6], [-93.6995, 41.6004], [-93.7, 41.6004], [-93.7, 41.6]]] };
const LINE = { type: "LineString", coordinates: [[-93.7, 41.6], [-93.699, 41.6]] };

/** A held state, as useMeasureWork returns it, for rendering the steps. */
function work(over = {}) {
  const noop = () => undefined;
  return {
    mode: "price", offerings: [], cfg: null, lookups: null, tiles: { provider: "osm", token: null, attribution: "" }, countTile: noop,
    query: "", setQuery: noop, places: [], place: null, facts: null, shapes: [], setShapes: noop, notes: [], selectedId: null, setSelectedId: noop,
    drawMode: "none", setDrawMode: noop, view: { center: [-93.6, 41.6], zoom: 15 }, busy: null, error: null, setError: noop, saved: [], measureId: null,
    withExhibit: true, setWithExhibit: noop, notice: null, setNotice: noop, attach: { contactId: null, dealId: null, proposalId: null }, setAttach: noop,
    kept: [], lines: [], unpriced: [], find: noop, pick: noop, useSaved: noop, fitTo: noop, patchShape: noop, patchPricing: noop, removeShape: noop,
    onDrawn: noop, saveMeasurements: noop, save: noop, result: noop, picture: noop,
    ...over,
  };
}
const shape = (id, name, geometry, rate = null) => ({
  id, name, kind: geometry.type === "Polygon" ? "parking" : "sidewalk", source: "drawn", kept: true, geometry,
  pricing: { unit: geometry.type === "Polygon" ? "sq_ft" : "linear_ft", rate, pricing_type: "once", per: 1, offering_id: null, price_id: null },
});

describe("1. the menu, the route and the gate", () => {
  const nav = src("src/components/SubNav.tsx");
  test("Sales gains Property Maps after Proposals, on the Measure buttons' catalog key", () => {
    const at = nav.indexOf('{ key: "spark_sales_quote_tracking", label: "Proposals"');
    const pm = nav.indexOf('{ key: "spark_sales_property_measure", label: "Property Maps", route: "/app/services/spark_sales_property_measure" }');
    assert.ok(at > 0 && pm > at, "right after Proposals");
    assert.ok(pm < nav.indexOf('label: "Customer Success"'), "inside Sales");
    assert.equal(PROPERTY_MAPS_KEY, "spark_sales_property_measure");
    assert.equal(PROPERTY_MAPS_ROUTE, "/app/services/spark_sales_property_measure");
    const keys = JSON.parse(src("test/fixtures/feature-keys.json")).keys;
    assert.ok(keys.includes(PROPERTY_MAPS_KEY), "a catalog key");
    assert.deepEqual(menuPathForRoute(PROPERTY_MAPS_ROUTE), ["CRM & Marketing", "Sales", "Property Maps"]);
  });
  test("its route opens the page, and its catalog row names it (the page wall reads that row)", () => {
    assert.match(src("src/pages/ServiceRouter.tsx"), /case 'spark_sales_property_measure': sparkPage = <SparkPropertyMapsPage \/>; break;/);
    const row = SERVICE_CATALOG.find((s) => s.key === PROPERTY_MAPS_KEY);
    assert.equal(row?.displayName, "Property Maps");
    assert.equal(row?.route, PROPERTY_MAPS_ROUTE);
    assert.match(row.description, /\(SPARK Pro\)/, "SPARK Pro since 6 Nov 2026 (platform-api migration 115)");
    assert.doesNotMatch(row.description, /any Pro plan/);
  });
  test("without SPARK Pro the deal card and the builder's widget say SPARK Pro (Brandon, 6 Nov 2026)", () => {
    assert.equal(lockedButtonWords("Measure", "SPARK Pro"), "Measure: comes with SPARK Pro");
    assert.equal(lockedButtonWords("Measure", "a Pro plan"), "Measure: comes with SPARK Pro", "the old catalog words never reach the screen");
    assert.equal(lockedButtonWords("Property Maps", ""), "Property Maps: comes with SPARK Pro");
    const deals = src("src/pages/spark/SparkDealsPage.tsx");
    assert.match(deals, /const maps = propertyMapsAnswer\(featureGate\.entry\(PROPERTY_MAPS_KEY\)\);/, "the same answer as the builder's widget");
    assert.match(deals, /if \(!maps\.open\) \{ setNotice/, "only allowed: true opens Map a property from a card");
    assert.match(deals, /lockedButtonWords\("Measure", maps\.needs\)/);
    // Wave 5 (28 Nov 2026, RR-k3): Measure is in the card's ... menu ("Proposal"), with the same words.
    assert.match(deals, /measureWords=\{measureWords\}/);
    assert.match(src("src/components/spark/sales/DealCardActions.tsx"), /\{dealActionLabel\(k, deal, measureWords\)\}/);
    const b = src("src/builder/proposal/ProposalStudio.tsx");
    // One Creative Studio (11 Nov 2026): the widget is a Document Studio door;
    // pressing or dropping it reads the same answer and says its sentence.
    assert.match(b, /const lock = propertyMapsTileLock\(featureGate\.entry\(PROPERTY_MAPS_KEY\)\);\s*if \(lock\) \{ refuse\(PROPOSAL_ANCHORS\.save, lock\.sentence\); return true; \}/, "the widget's lock comes from the same answer");
    assert.match(src("src/components/propertyMeasure/MeasurePropertyDialog.tsx"), /<FeatureLocked name="Property Maps" requiredPlan=\{gate\.needs\}/);
  });
});

describe("2. the start state (D-MEASURE-START-UNCLEAR)", () => {
  test("before a property is found: Start here, and the draw buttons wait with why", () => {
    const html = renderToStaticMarkup(h(MapStep, { w: work() }));
    assert.match(html, /Start here: type the address above and click Find the property\./);
    assert.match(html, /<button[^>]*disabled=""[^>]*title="Find the property first\."[^>]*data-draw-area/);
    assert.match(html, /<button[^>]*disabled=""[^>]*title="Find the property first\."[^>]*data-draw-line/);
    assert.equal(PROPERTY_MAPS_WORDS.startHere, "Start here: type the address above and click Find the property.");
  });
  test("once a property is found the buttons open and the words are gone", () => {
    const html = renderToStaticMarkup(h(MapStep, { w: work({ place: { label: "3800 Merle Hay Rd", lat: 41.6, lon: -93.7 } }) }));
    assert.doesNotMatch(html, /Find the property first/);
    assert.doesNotMatch(html, /Start here/);
    assert.match(html, /data-measure-map/);
  });
});

describe("3. Attach to", () => {
  const ws = src("src/components/propertyMeasure/MeasureWorkspace.tsx");
  const ed = src("src/components/propertyMeasure/PropertyMapEditor.tsx");
  test("the save carries the contact, the deal and the proposal picked", () => {
    assert.match(ws, /deal_id: a\.dealId \?\? null, contact_id: a\.contactId \?\? null, proposal_id: a\.proposalId \?\? null/);
    assert.match(ws, /const a = \{ \.\.\.attach, \.\.\.over \};/);
    assert.match(ws, /measureId \? await api\.patch<any>\(`\/property-measure\/\$\{measureId\}`, payload\) : await api\.post<any>\("\/property-measure", payload\)/);
  });
  test("the page's three pickers write the attachment; all optional, with the mockup's words", () => {
    for (const hook of ["data-attach-to", "data-attach-contact-search", "data-attach-deal", "data-attach-proposal"]) assert.ok(ed.includes(hook), hook);
    assert.match(ed, /w\.setAttach\(\(a\) => \(\{ \.\.\.a, contactId: c\.contact_id \}\)\)/);
    assert.match(ed, /w\.setAttach\(\(a\) => \(\{ \.\.\.a, dealId: e\.target\.value \? Number\(e\.target\.value\) : null \}\)\)/);
    assert.match(ed, /w\.setAttach\(\(a\) => \(\{ \.\.\.a, proposalId: e\.target\.value \|\| null \}\)\)/);
    assert.equal(PROPERTY_MAPS_WORDS.attachNote, "All optional. The map is saved either way and shows on each one you pick.");
    assert.match(ed, /const r = await w\.result\(\{ proposalId: chosen \}\);/, "Add to a proposal… saves the map on that proposal");
    assert.match(ed, /void oliver\.patch\(`\/property-measure\/\$\{mid\}`, \{ proposal_id: pid \}\)/, "a new proposal is kept on the map");
  });
  test("the deal card hands its deal over in the router's state, never the address bar", () => {
    const deals = src("src/pages/spark/SparkDealsPage.tsx");
    assert.match(deals, /const preset: MapPreset = \{ deal: \{ dealId: d\.id, title: d\.title, personName: d\.person_name \|\| null \} \};/);
    assert.match(deals, /navigate\(`\$\{PROPERTY_MAPS_ROUTE\}\?map=new`, \{ state: \{ preset \} \}\)/);
    assert.doesNotMatch(deals, /MeasurePropertyDialog/, "one tool: the page, not a second box");
  });
});

describe("4. the tile counter (cost tracking)", () => {
  test("each tile once a session; one report, then nothing until more load", () => {
    const c = createTileCounter();
    assert.equal(c.take(), null, "nothing loaded, nothing sent");
    c.loaded("esri", "18/1/2"); c.loaded("esri", "18/1/2"); c.loaded("esri", "18/1/3"); c.loaded("osm", "18/1/2");
    assert.deepEqual(c.peek(), { esri: 2, mapbox: 0, osm: 1 });
    assert.deepEqual(c.take(), { esri: 2, mapbox: 0, osm: 1 });
    assert.equal(c.take(), null, "a report is never sent twice");
    c.loaded("esri", "18/1/2");
    assert.equal(c.take(), null, "a tile seen this session is not counted again");
    c.loaded("mapbox", "19/4/4");
    assert.deepEqual(c.take(), { esri: 0, mapbox: 1, osm: 0 });
  });
  test("the provider is the server the tile really comes from", () => {
    assert.equal(tileProviderOf({ provider: "esri", token: "AAPK" }), "esri");
    assert.equal(tileProviderOf({ provider: "esri", token: null }), "osm", "no key = the street map");
    assert.equal(tileProviderOf({ provider: "mapbox", token: "pk.x" }), "mapbox");
    assert.equal(tileProviderOf({ provider: "osm", token: null }), "osm");
  });
  test("the map and the picture count; the report goes once, when the session ends, never per tile", () => {
    assert.equal(TILE_REPORT_PATH, "/property-measure/usage/tiles");
    assert.match(src("src/components/propertyMeasure/MeasureMap.tsx"), /onLoad=\{\(\) => p\.onTileLoad\?\.\(`\$\{zoom\}\/\$\{t\.x\}\/\$\{t\.y\}`\)\}/);
    assert.match(src("src/components/propertyMeasure/exhibit.ts"), /tiles\.forEach\(\(t, i\) => \{ if \(imgs\[i\]\) opts\.onTile\?\.\(`\$\{z\}\/\$\{t\.x\}\/\$\{t\.y\}`\); \}\);/);
    const ws = src("src/components/propertyMeasure/MeasureWorkspace.tsx");
    assert.match(ws, /const report = counter\.current\.take\(\);\s*if \(report\) void apiRef\.current\.post\(TILE_REPORT_PATH, report\)/);
    assert.match(ws, /window\.addEventListener\("pagehide", flush\);\s*return \(\) => \{ window\.removeEventListener\("pagehide", flush\); flush\(\); \};/);
    assert.equal((ws.match(/TILE_REPORT_PATH/g) || []).length, 2, "imported once, posted once");
    assert.match(ws, /onTileLoad=\{w\.countTile\}/);
  });
});

describe("5. without OLIVER: the specs", () => {
  test("the pricing mode follows OLIVER", () => {
    assert.equal(pricingModeOf(new Set(["spark", "oliver"])), "price");
    assert.equal(pricingModeOf(new Set(["spark"])), "specs");
    assert.equal(pricingModeOf(["OLIVER"]), "price");
    assert.equal(pricingModeOf(null), "specs");
  });
  const kept = [shape("a", "Parking lot", SQUARE), shape("b", "Drive lane", LINE)];
  const offerings = [{ offering_id: "o1", name: "Snow plowing", prices: [{ price_id: "p1", unit_amount: 0.12, label: "per push" }] }];
  test("specs: every shape with its size, no catalog to pick from, no $0 warning", () => {
    const html = renderToStaticMarkup(h(PriceStep, { w: work({ mode: "specs", place: { label: "x" }, shapes: kept, kept, offerings, unpriced: kept, lines: [] }) }));
    assert.match(html, /data-pricing-mode="specs"/);
    assert.match(html, /data-measure-specs/);
    assert.match(html, /Parking lot/);
    assert.match(html, /sq ft/);
    assert.match(html, /Drive lane/);
    assert.doesNotMatch(html, /data-shape-catalog/, "Products & Services is OLIVER's");
    assert.doesNotMatch(html, /without a rate yet/, "no prices required");
    assert.match(html, /Without OLIVER: Property Maps returns the specs/);
  });
  test("with OLIVER: each shape picks a product from Products & Services", () => {
    const html = renderToStaticMarkup(h(PriceStep, { w: work({ mode: "price", place: { label: "x" }, shapes: kept, kept, offerings, unpriced: kept, lines: [] }) }));
    assert.match(html, /data-pricing-mode="price"/);
    assert.match(html, /data-shape-catalog/);
    assert.match(html, /Snow plowing/);
    assert.doesNotMatch(html, /data-measure-specs/);
    assert.match(html, /With OLIVER: each shape picks a product from your Products &amp; Services/);
  });
  test("the page heads Step 3 by the mode", () => {
    const ed = src("src/components/propertyMeasure/PropertyMapEditor.tsx");
    assert.match(ed, /\{mode === "price" \? PW\.step3Price : PW\.step3Specs\}/);
    assert.match(ed, /const mode = pricingModeOf\(ownedProducts\);/);
  });
});

describe("6. the list page", () => {
  test("its address carries Find, Not in a quote yet and the page", () => {
    assert.equal(mapsListPath({}), "/property-measure/list?limit=50");
    assert.equal(mapsListPath({ find: " merle hay ", unquoted: true, offset: 50 }), "/property-measure/list?q=merle+hay&unquoted=1&limit=50&offset=50");
  });
  test("each cell's words", () => {
    assert.deepEqual(addressLines("3800 Merle Hay Rd, Des Moines, IA"), ["3800 Merle Hay Rd", "Des Moines, IA"]);
    assert.deepEqual(addressLines("Somewhere"), ["Somewhere", ""]);
    assert.equal(customerOrDeal({ deal_title: "Deal for Bob Burgers", contact_name: "Bob Burgers" }), "Deal for Bob Burgers");
    assert.equal(customerOrDeal({ deal_title: null, contact_name: "Bob Burgers" }), "Bob Burgers");
    assert.equal(measuredWords({ measured: [{ name: "Parking lot", size: "51,295 sq ft" }, { name: "Drive lane", size: "1,240 ft" }] }), "Parking lot 51,295 sq ft · Drive lane 1,240 ft");
    assert.equal(usedInWords({ proposal_id: null }), "Not in a quote yet");
    assert.equal(usedInWords({ proposal_id: "p", proposal_title: "Snow season 2026-27" }), "Proposal: Snow season 2026-27");
    assert.equal(measuredOn("2026-11-03T15:00:00Z"), "Nov 3, 2026");
  });
  test("the counts: saved, in a quote or proposal, paid lookups of the allowance, and the month's maps", () => {
    assert.equal(lookupsWords({ allowance: 50, used_this_month: 0, left_this_month: 50, pack_left: 0 }), "0 of 50");
    assert.equal(lookupsWords(null), "-");
    assert.equal(mapMonthWords({ allowance: 50, used_this_month: 0, left_this_month: 50, pack_left: 0, map: { period: "2026-11", maps_run: 3, esri_tiles: 120, mapbox_tiles: 0, street_tiles: 1 } }),
      "This month: 3 maps run, 120 satellite tiles, 1 street map tile (free).");
    assert.equal(mapMonthWords({ allowance: 50, used_this_month: 0, left_this_month: 50, pack_left: 0, map: null }), null);
    const page = src("src/pages/spark/SparkPropertyMapsPage.tsx");
    for (const w of ["W.savedMaps", "W.inProposal", "W.paidLookups", "data-property-maps-find", "data-property-maps-unquoted", "data-new-property-map", "data-property-map-open", "data-property-map-start-quote"]) assert.ok(page.includes(w), w);
    assert.match(page, /\{!r\.proposal_id && \(/, "Start a quote only on a map not in a quote yet");
    assert.deepEqual(PROPERTY_MAPS_WORDS.head, ["Property", "Customer or deal", "What was measured", "Used in", "Measured", "Actions"]);
  });
  test("Map a property: back top left, the three buttons, the three steps, the picture box", () => {
    const ed = src("src/components/propertyMeasure/PropertyMapEditor.tsx");
    const back = ed.indexOf("data-back-to-property-maps");
    assert.ok(back > 0 && back < ed.indexOf("data-map-save"), "the back button comes first, top left");
    assert.ok(ed.indexOf("data-map-save") < ed.indexOf("data-map-add-to-proposal") && ed.indexOf("data-map-add-to-proposal") < ed.indexOf("data-map-start-proposal"));
    assert.deepEqual([PROPERTY_MAPS_WORDS.save, PROPERTY_MAPS_WORDS.addToProposal, PROPERTY_MAPS_WORDS.startProposal], ["Save", "Add to a proposal…", "Start a proposal with these lines"]);
    for (const w of ["PW.step1", "PW.step2", "PW.pictureTitle", "PW.pictureBox", "<AddressStep w={w} />", "<MapStep w={w} height={460} />", "<PriceStep w={w} maxHeight={540} />"]) assert.ok(ed.includes(w), w);
    assert.equal(PROPERTY_MAPS_WORDS.pictureBox, "Add this picture to the proposal, with each shape's size labeled");
  });
});

describe("7. the builder takes a map's lines once the document is open", () => {
  test("arriving lines land once, the moment the document is open, the way the builder's own Property Maps widget puts them", () => {
    const b = src("src/builder/proposal/ProposalStudio.tsx");
    assert.match(b, /arriving\?: MeasureResult \| null;/);
    assert.match(b, /if \(!arriving \|\| arrivedRef\.current \|\| !ready\) return;\s*arrivedRef\.current = true;\s*placePicked\(measuredNodes\(arriving\), \{ afterLastPriced: true \}\);/);
    assert.match(b, /onAdd=\{\(r: MeasureResult\) => \{\s*placePicked\(measuredNodes\(r\), \{ afterLastPriced: true \}\);/, "the same path as the widget's own result");
  });
});

describe("8. help: How To, Tour and Self Guided", () => {
  const t = topicById("property-maps");
  test("the How To: its path, its page, updated, and its Tour and Self Guided are the page's stop", () => {
    assert.ok(t);
    assert.deepEqual(t.path, ["CRM & Marketing", "Sales", "Property Maps"]);
    assert.equal(t.open.route, PROPERTY_MAPS_ROUTE);
    assert.ok(t.updated >= "2026-11-03");
    assert.deepEqual(t.tour, ["spark.spark_sales_property_measure"]);
    assert.deepEqual(t.selfGuided, ["spark.spark_sales_property_measure"]);
    const words = t.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
    for (const w of ["Map a property", "Find the property", "Attach to", "Add to a proposal…", "Start a proposal with these lines", "Without OLIVER", "Start here", "Paid property lookups this month"]) assert.ok(words.includes(w), w);
  });
  test("the CRM & Marketing walkthrough has the Property Maps stop, under Sales, with practice steps", () => {
    const step = SPARK_JOURNEY.steps.find((s) => s.id === "spark.spark_sales_property_measure");
    assert.ok(step);
    assert.equal(step.sectionLabel, "Sales");
    assert.equal(step.route, PROPERTY_MAPS_ROUTE);
    assert.ok((step.doIt || []).length >= 8);
  });
  test("every Tour and Self Guided hook is on the page it runs on", () => {
    const c = SPARK_PAGES.spark_sales_property_measure;
    const pageSrc = ["src/pages/spark/SparkPropertyMapsPage.tsx", "src/components/propertyMeasure/PropertyMapEditor.tsx", "src/components/propertyMeasure/MeasureWorkspace.tsx", "src/components/spark/SparkStatStrip.tsx"].map(src).join("\n");
    const sels = [...c.onPage.map((o) => o.targetSelector), ...c.doIt.map((d) => d.targetSelector)].flatMap((s) => s.split(",").map((x) => x.trim()));
    const missing = sels.filter((s) => { const attr = /^\[([a-z-]+)/.exec(s)?.[1]; return !attr || !new RegExp(`(?:\\s|")${attr}(?=[\\s=>/{"])`).test(pageSrc); }); // "attr": a hook the shared table's rowAttrs puts on the row (PBP-44)
    assert.deepEqual(missing, []);
  });
  test("plain words: no tenant, no em dash, no unsafe help words", () => {
    const c = SPARK_PAGES.spark_sales_property_measure;
    const all = [c.title, c.body, ...c.onPage.flatMap((o) => [o.title, o.body, o.whenMissing]), ...c.doIt.flatMap((d) => [d.title, d.body, d.whenMissing]),
      ...t.sections.flatMap((s) => [s.heading, ...(s.text || []), ...(s.steps || [])]), ...Object.values(PROPERTY_MAPS_WORDS).flat()].filter(Boolean);
    const bad = [];
    for (const w of all) {
      if (/\btenant/i.test(w)) bad.push(`tenant: ${w.slice(0, 40)}`);
      if (w.includes("—")) bad.push(`em dash: ${w.slice(0, 40)}`);
      if (/\b(colour|organis|centre|cancelled)/i.test(w)) bad.push(`spelling: ${w.slice(0, 40)}`);
      for (const x of unsafeHits(w)) bad.push(`${x.why}: ${x.match}`);
    }
    for (const f of ["src/pages/spark/SparkPropertyMapsPage.tsx", "src/components/propertyMeasure/PropertyMapEditor.tsx", "src/components/propertyMeasure/MeasureWorkspace.tsx", "src/lib/propertyMeasure/propertyMaps.ts"]) {
      if (/—/.test(src(f))) bad.push(`em dash in ${f}`);
    }
    assert.deepEqual(bad, []);
  });
});

// Map a property opens at the top: from a deal card low on Deals it opened
// 387px down, Step 1 out of sight (clicked on the dev copy, 3 Nov 2026).
// Mutation: the effect removed → this fails.
test("Map a property and the list open scrolled to the top", () => {
  const page = readFileSync(new URL("../src/pages/spark/SparkPropertyMapsPage.tsx", import.meta.url), "utf8");
  assert.match(page, /useEffect\(\(\) => \{[\s\S]{0,200}document\.querySelector\("main"\)\?\.scrollTo\?\.\(\{ top: 0 \}\);[\s\S]{0,80}\}, \[map\]\);/);
  assert.ok(page.indexOf('querySelector("main")') < page.indexOf("if (map) {"), "the effect runs before the early return");
});
