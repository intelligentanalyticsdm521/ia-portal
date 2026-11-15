// Brandon's builder rule, "delete everywhere": Brand & Layout > Headers & footers had Edit and Where it
// shows but no Delete (clicked 15 Nov 2026). Each row now has Delete, asked on the row, saved through
// siteParts removePart (pages that chose it go back to the rules).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addPart, removePart, siteParts } from "../src/design/siteParts.ts";

const src = readFileSync(new URL("../src/arion/sites/HeadersFooters.tsx", import.meta.url), "utf8");

test("each row has Delete, asked on the row (no browser dialog), saved with removePart", () => {
  assert.match(src, /data-testid="parts-delete"/);
  assert.match(src, /data-testid="parts-delete-yes"/);
  assert.match(src, /removePart\(cur \?\? startingSite\(name\), p\.id\)/);
  assert.doesNotMatch(src, /window\.confirm|\bconfirm\(/);
});

test("removePart takes the part away and a page that chose it goes back to the rules", () => {
  const base = { schema: "ia-design-site", version: 1, id: "s", name: "S", theme: {}, header: [], footer: [], pages: [{ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", sections: [] }] };
  const { site, id } = addPart(base, { kind: "footer", name: "Test footer", rules: [{ show: true, place: "site" }], sections: [] }, "2026-11-15T00:00:00Z");
  site.pages[0].parts = { footer: id };
  const out = removePart(site, id);
  assert.ok(!siteParts(out).some((p) => p.id === id));
  assert.equal(out.pages[0].parts, undefined);
});
