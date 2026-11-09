// Measure the property showed "403 Access blocked" on every map tile (2 Nov
// 2026, production): the Portal sends no Referer site-wide and OpenStreetMap
// blocks browser tile requests without one. The tile pictures must send our
// origin (strict-origin-when-cross-origin); the site-wide header stays.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("map tiles send the site's origin as Referer; the site-wide policy is unchanged", () => {
  const map = readFileSync(new URL("../src/components/propertyMeasure/MeasureMap.tsx", import.meta.url), "utf8");
  assert.match(map, /<img key=\{`\$\{zoom\}[^>]*referrerPolicy="strict-origin-when-cross-origin"/);
  const swa = JSON.parse(readFileSync(new URL("../staticwebapp.config.json", import.meta.url), "utf8"));
  assert.equal(JSON.stringify(swa).includes('"Referrer-Policy":"no-referrer"'), true);
});

// The exhibit picture in a proposal draws the same tiles with new Image(), so it
// needs the same Referer or OpenStreetMap (and a key limited to our address)
// answers 403 and the proposal's picture is blank (2 Nov 2026).
test("the proposal exhibit's tiles send the site's origin as Referer too", () => {
  const ex = readFileSync(new URL("../src/components/propertyMeasure/exhibit.ts", import.meta.url), "utf8");
  assert.match(ex, /img\.referrerPolicy = "strict-origin-when-cross-origin"/);
});

// Satellite for drawing comes from Esri World Imagery (Google's terms forbid
// tracing outlines from its satellite map). Esri's tile path is z/y/x.
test("Esri World Imagery tiles: keyed address, row before column", () => {
  const m = readFileSync(new URL("../src/lib/propertyMeasure/mercator.ts", import.meta.url), "utf8");
  assert.match(m, /provider: "esri" \| "mapbox" \| "osm"/);
  assert.match(m, /ibasemaps-api\.arcgis\.com\/arcgis\/rest\/services\/World_Imagery\/MapServer\/tile\/\$\{z\}\/\$\{y\}\/\$\{xx\}\?token=/);
});
