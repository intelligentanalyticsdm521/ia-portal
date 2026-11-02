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
