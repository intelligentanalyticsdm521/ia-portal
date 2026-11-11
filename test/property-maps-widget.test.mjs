// test/property-maps-widget.test.mjs: Property Maps is a SPARK feature used in
// Document Studio (Brandon, 6 Nov 2026: "it would still show just like the
// other widgets, but locked unless you have SPARK Pro+", "so they can drop it
// exactly where they want it in the builder", and "ARION shouldn't be using
// property maps anyway ... it's really just for document studio").
//
//   1. The plan answer: only allowed === true opens it; a decided no and an
//      answer not in yet are both locked, and every lock line names SPARK Pro,
//      never "a Pro plan", "any Pro plan" or "a higher plan".
//   2. The tile: in the proposal builder's Elements list (Intelligent
//      Analytics), and in no other builder: not the website, landing, email or
//      brand panes, and of the one Design Studio's configs only Document
//      Studio offers it (One Creative Studio, 11 Nov 2026).
//   3. A click or a drop asks Document Studio's host; a locked tile refuses
//      with the SPARK Pro sentence; what Property Maps makes lands at the
//      selection.
//   4. The top-bar button is gone.
//
// MUTATION CHECKS: each guard is copied with ONE rule broken and the same
// checks must then fail (the helpers at the bottom of each block).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  PROPERTY_MAPS_NEEDS, PROPERTY_MAPS_TILE_KIND, lockedButtonWords, propertyMapsAnswer, propertyMapsNeeds,
} from "../src/lib/propertyMeasure/propertyMaps.ts";
import {
  PROPERTY_MAPS_TILE_DEF, isPropertyMapsTile, propertyMapsLockedKinds, propertyMapsTileLock,
} from "../src/builder/proposal/propertyMapsTile.ts";
import { BUILDER_ADAPTERS, widgetsFor, WIDGETS_BY_KIND } from "../src/builder/registry.ts";
import { panelGroups } from "../src/builder/widgetGroups.ts";
import { insertNodesAt } from "../src/builder/insertPosition.ts";
import { emptyDocument, makeSection } from "../src/builder/model.ts";
import { makeWidget } from "../src/builder/treeOps.ts";
import { UNRENDERED_KINDS } from "../src/builder/render.ts";
import { WIDGETS as DESIGN_WIDGETS } from "../src/design/widgets/index.ts";
import { proposalPartType } from "../src/design/documents/widgets.ts";
import { STUDIOS, widgetsForStudio } from "../src/design/studios.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
let n = 0;
/** Import a copy of `rel` with `from` replaced by `to` (exactly once), beside the original. */
async function mutated(rel, from, to) {
  const file = path.join(ROOT, rel);
  const src = fs.readFileSync(file, "utf8");
  assert.equal(src.split(from).length - 1, 1, `the mutation target occurs once in ${rel}: ${from}`);
  const tmp = path.join(path.dirname(file), `.__mutant_pmw_${process.pid}_${++n}.ts`);
  fs.writeFileSync(tmp, src.replace(from, to));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
}

const NOT_SPARK = /a Pro plan|any Pro plan|a higher plan/;

/* ── 1. The plan answer ─────────────────────────────────────────────────── */

function answerHolds(answer) {
  const yes = answer({ allowed: true, needs: null });
  assert.equal(yes.open, true);
  assert.equal(yes.sentence, null);
  const no = answer({ allowed: false, needs: "SPARK Pro" });
  assert.equal(no.open, false, "a decided no is locked");
  assert.equal(no.decided, true);
  assert.equal(no.sentence, "Not on your plan. Property Maps comes with SPARK Pro and above, under Settings > Plan & Pricing.");
  for (const undecided of [null, undefined, { allowed: null, needs: null }, {}]) {
    const u = answer(undecided);
    assert.equal(u.open, false, `an answer not in yet never opens it: ${JSON.stringify(undecided)}`);
    assert.equal(u.decided, false);
    assert.match(u.sentence, /SPARK Pro/);
  }
  // The catalog's old words (before migration 115 reaches production) still read SPARK Pro.
  const stale = answer({ allowed: false, needs: "a Pro plan" });
  assert.match(stale.sentence, /SPARK Pro and above/);
  assert.doesNotMatch(stale.sentence, NOT_SPARK);
}

describe("the plan answer: SPARK Pro, and only allowed: true opens it", () => {
  test("open on allowed: true; locked on a decided no and on an answer not in yet; the words name SPARK Pro", () => {
    answerHolds(propertyMapsAnswer);
  });

  test("the needs words: SPARK words are kept, anything else reads SPARK Pro", () => {
    assert.equal(PROPERTY_MAPS_NEEDS, "SPARK Pro");
    assert.equal(propertyMapsNeeds("SPARK Pro"), "SPARK Pro");
    assert.equal(propertyMapsNeeds("SPARK Business"), "SPARK Business");
    for (const old of ["a Pro plan", "any Pro plan", "a higher plan", "OLIVER Pro", "", null, undefined]) {
      assert.equal(propertyMapsNeeds(old), "SPARK Pro", String(old));
    }
    assert.equal(lockedButtonWords("Measure", "a higher plan"), "Measure: comes with SPARK Pro");
    assert.equal(lockedButtonWords("Property Maps", ""), "Property Maps: comes with SPARK Pro");
  });

  test("mutation: undecided opening it is caught", async () => {
    const m = await mutated("src/lib/propertyMeasure/propertyMaps.ts",
      "if (entry?.allowed === true) return { open: true", "if (entry?.allowed !== false) return { open: true");
    assert.throws(() => answerHolds(m.propertyMapsAnswer));
  });

  test("mutation: the old any-Pro-plan words are caught", async () => {
    const m = await mutated("src/lib/propertyMeasure/propertyMaps.ts",
      "return /\\bSPARK\\b/.test(n) ? n : PROPERTY_MAPS_NEEDS;", "return n || \"a Pro plan\";");
    assert.throws(() => answerHolds(m.propertyMapsAnswer));
  });
});

/* ── 2. The tile, Document Studio only ──────────────────────────────────── */

function tileIsDocumentStudioOnly(def) {
  assert.deepEqual(def.adapters, ["proposal"], "Property Maps is Document Studio only");
  for (const a of BUILDER_ADAPTERS) {
    const listed = (a === "proposal" ? widgetsFor(a) : widgetsFor(a)).some((w) => w.kind === PROPERTY_MAPS_TILE_KIND);
    assert.equal(listed, a === "proposal", `${a}: Property Maps ${a === "proposal" ? "must" : "must not"} be listed`);
  }
}

describe("the Property Maps tile is in Document Studio's Elements list and nowhere else", () => {
  test("listed in the proposal builder's Intelligent Analytics group, like the other widgets", () => {
    const def = WIDGETS_BY_KIND[PROPERTY_MAPS_TILE_KIND];
    assert.ok(def, "registered");
    assert.equal(def, PROPERTY_MAPS_TILE_DEF);
    assert.equal(def.label, "Property Maps");
    assert.equal(def.category, "Intelligent Analytics");
    const ia = panelGroups("proposal").find((g) => g.group === "Intelligent Analytics");
    assert.ok(ia.widgets.some((w) => w.kind === PROPERTY_MAPS_TILE_KIND), "a tile in the group");
    assert.ok(isPropertyMapsTile("property_maps") && !isPropertyMapsTile("price_line"));
    assert.ok(UNRENDERED_KINDS.includes(PROPERTY_MAPS_TILE_KIND), "never on a page: what lands is an Image and priced lines");
    tileIsDocumentStudioOnly(def);
  });

  test("not in the website, landing, email or brand panes, and not in the Design Builder's studios", () => {
    for (const a of BUILDER_ADAPTERS.filter((x) => x !== "proposal")) {
      assert.ok(!widgetsFor(a).some((w) => /property/i.test(w.kind) || /Property Maps/i.test(w.label)), a);
    }
    // ONE CREATIVE STUDIO (11 Nov 2026): every studio is the Design Studio with
    // a config, and Property Maps is one of Document Studio's proposal parts.
    // Only Document Studio's subset offers it; Website, Landing Page, Email,
    // Newsletter, Canvas and Media Studio never do.
    const tile = proposalPartType(PROPERTY_MAPS_TILE_KIND);
    assert.ok(DESIGN_WIDGETS[tile], "Property Maps is in the one registry as a proposal part");
    assert.deepEqual(DESIGN_WIDGETS[tile].modes, ["document"], "tagged for Documents only");
    for (const id of Object.keys(STUDIOS)) {
      const offered = widgetsForStudio(id).some((d) => d.type === tile || /Property Maps/i.test(d.label));
      assert.equal(offered, id === "document", `${id}: Property Maps ${id === "document" ? "must" : "must not"} be offered`);
    }
    // The measuring box is the proposal host's, never the Design Studio engine's.
    const dir = path.join(ROOT, "src", "design");
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) files.push(p); } };
    walk(dir);
    const hits = files.filter((f) => /spark_sales_property_measure|MeasurePropertyDialog/.test(fs.readFileSync(f, "utf8")));
    assert.deepEqual(hits.map((f) => path.relative(ROOT, f)), [], "the Design Studio engine never opens Property Maps itself");
  });

  test("the lock the pane draws: greyed, the padlock, and the SPARK Pro sentence unless allowed: true", () => {
    assert.deepEqual(propertyMapsLockedKinds({ allowed: true, needs: null }), {});
    for (const entry of [{ allowed: false, needs: "SPARK Pro" }, { allowed: null }, null]) {
      const kinds = propertyMapsLockedKinds(entry);
      const lock = kinds[PROPERTY_MAPS_TILE_KIND];
      assert.ok(lock, JSON.stringify(entry));
      assert.equal(lock.reason, "plan");
      assert.equal(lock.tier, "ia:spark");
      assert.match(lock.sentence, /SPARK Pro/);
      assert.doesNotMatch(lock.sentence, NOT_SPARK);
      assert.doesNotMatch(lock.sentence, /—/, "no em dash on screen");
    }
    assert.equal(propertyMapsTileLock({ allowed: true }), null);
  });

  test("mutation: offering the tile on the website pane is caught", async () => {
    const m = await mutated("src/builder/proposal/propertyMapsTile.ts", 'adapters: ["proposal"],', 'adapters: ["proposal", "website"],');
    assert.throws(() => tileIsDocumentStudioOnly(m.PROPERTY_MAPS_TILE_DEF));
  });

  test("mutation: a tile lock that opens on an undecided answer is caught", async () => {
    const m = await mutated("src/builder/proposal/propertyMapsTile.ts", "if (a.open) return null;", "if (a.open || !a.decided) return null;");
    assert.ok(m.propertyMapsTileLock({ allowed: false }), "a decided no still locks in the mutant");
    assert.equal(m.propertyMapsTileLock({ allowed: null }), null, "the mutant opens on undecided");
    assert.ok(propertyMapsTileLock({ allowed: null }), "the real one does not");
  });
});

/* ── 3. Dropped where the author wants it ───────────────────────────────── */

describe("the map and its lines land where the tile was dropped", () => {
  test("insertNodesAt puts the nodes at the spot, in order, and the caret on the last", () => {
    const a = makeWidget("heading", { text: "A" });
    const b = makeWidget("paragraph", { text: "B" });
    const section = makeSection({ label: "S" });
    section.columns[0].widgets = [a, b];
    const doc = { ...emptyDocument(), sections: [section] };
    const pic = makeWidget("image", { src: "x" });
    const line = makeWidget("paragraph", { text: "line" });
    const spot = { hostId: section.columns[0].id, sectionId: section.id, columnIndex: 0, index: 1 };
    const out = insertNodesAt(doc, spot, [pic, line]);
    assert.ok(out.spot);
    assert.deepEqual(out.doc.sections[0].columns[0].widgets.map((w) => w.id), [a.id, pic.id, line.id, b.id], "between A and B, where it was dropped");
    assert.equal(out.selection.id, line.id);
    assert.equal(insertNodesAt(doc, null, [pic]).doc, doc, "no spot: unchanged by identity");
    assert.equal(insertNodesAt(doc, spot, []).doc, doc);
  });

  // ONE CREATIVE STUDIO (11 Nov 2026): the tile is a Document Studio door.
  // Clicking it or dropping it asks the host first; the host refuses with the
  // SPARK Pro sentence when locked, else opens Property Maps, and what it makes
  // lands after the selection (inside it when it is a Box) as one change.
  test("Document Studio asks the host on a click or a drop; a locked tile never opens the box; the result lands at the selection", () => {
    const db = read("src/design/ui/DesignBuilder.tsx");
    assert.match(db, /onDropNew: \(type, to\) => \{\s*if \(pickRef\.current\?\.\(type\)\) return;/, "a drop asks the host first");
    assert.match(db, /onAdd=\{\(type\) => \{\s*if \(props\.onPickWidget\?\.\(type\)\) return;/, "a click asks the host first");
    const pb = read("src/builder/proposal/ProposalStudio.tsx");
    assert.match(pb, /if \(isPropertyMapsTile\(kind\)\) \{\s*const lock = propertyMapsTileLock\(featureGate\.entry\(PROPERTY_MAPS_KEY\)\);\s*if \(lock\) \{ refuse\(PROPOSAL_ANCHORS\.save, lock\.sentence\); return true; \}\s*setMeasuring\(true\);/,
      "a locked tile never opens the box, from any door");
    assert.match(pb, /onPickWidget=\{pickWidget\}/);
    assert.match(pb, /placePicked\(measuredNodes\(r\), \{ afterLastPriced: true \}\);/);
    assert.match(pb, /const at = selected \?\? \(o\.afterLastPriced \? lastPricedId\(site\.pages\[page\]\) : null\);/, "at the selection; with nothing selected, after the last priced line");
    assert.match(pb, /insertWidgets\(site, page, nodes\.map\(\(n\) => widgetFrom\(n\)\), at\)/);
  });
});

/* ── 4. The top-bar button is gone ──────────────────────────────────────── */

test("the proposal builder's top-bar Property Maps button is deleted; the widget is the one door", () => {
  const pb = read("src/builder/proposal/ProposalStudio.tsx");
  assert.doesNotMatch(pb, /<button[^>]*data-measure-property/, "no top-bar button");
  assert.doesNotMatch(read("src/journeys/salesAddonJourney.ts"), /\[data-measure-property\]/, "no walkthrough step points at the deleted button");
});

test("no screen words say Property Maps comes with any Pro plan", () => {
  const files = [
    "src/config/serviceCatalog.ts", "src/help/helpTerms.ts", "src/help/howto/property-maps.ts", "src/help/howto/sales-addon.ts",
    "src/help/howto/pipeline-deals.ts", "src/journeys/content/sparkPages.ts", "src/journeys/salesAddonJourney.ts",
  ];
  for (const f of files) {
    const lines = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
      .filter((l) => /Property Maps|Measure/.test(l) && /any Pro plan|Any Pro plan/.test(l));
    assert.deepEqual(lines, [], `${f} still says any Pro plan for Property Maps`);
  }
});
