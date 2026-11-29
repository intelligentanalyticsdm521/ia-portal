// test/header-undo-keeps-last-changed.test.mjs - D-HEADER-STAMPED-WITHOUT-CHANGE (PBP-30, page-by-page pre-walk, found 27 Nov 2026,
// fixed 29 Nov 2026). Website > Brand & Layout > Headers & footers > Main header > Edit, tick a setting, Undo, Back: the list then
// read "Last changed: <today>" although nothing had changed, because every autosave of the header's Studio stamped it. Now a header
// or footer back as it was opened is saved exactly as it was (its Last changed too), and Back from a changed one asks first.
// Also D-MAP-A-PROPERTY-SQUEEZED-PHONE: Sales > Property Maps > Map a property was two fixed columns at 390 (Step 1 a 40 px sliver).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { workingChanged, putPartBack } from "../src/design/partWorking.ts";
import { workingCopy, applyWorking, siteParts } from "../src/design/siteParts.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("tick, autosave, Undo: the header is saved as it was opened, Last changed included", () => {
  const real = iaSampleSite();
  const part = siteParts(real)[0];
  const opened = { ...part, updatedAt: "2026-11-26T10:00:00.000Z" };
  const realWith = { ...real, parts: (real.parts ?? siteParts(real)).map((p) => (p.id === part.id ? opened : p)) };
  const wc = workingCopy(realWith, opened);
  assert.equal(workingChanged(opened, wc), false);
  const ticked = { ...wc, pages: [{ ...wc.pages[0], ext: { part: { ...wc.pages[0].ext.part, settings: { ...(opened.settings ?? {}), sticky: !opened.settings?.sticky } } } }] };
  assert.equal(workingChanged(opened, ticked), true);
  const stamped = applyWorking(realWith, opened.id, ticked, "2026-11-29T03:00:00.000Z");
  assert.equal(siteParts(stamped).find((p) => p.id === opened.id).updatedAt, "2026-11-29T03:00:00.000Z", "a real change is stamped");
  assert.equal(siteParts(putPartBack(stamped, opened)).find((p) => p.id === opened.id).updatedAt, "2026-11-26T10:00:00.000Z");
});

test("the Studio saves an unchanged header as it was, and Back from a changed one asks Keep / Put it back / Keep editing", () => {
  const d = read("src/design/ui/DesignBuilderDoor.tsx");
  assert.match(d, /: opened && opened\.id === target\.id && !workingChanged\(opened, site\) \? putPartBack\(realRef\.current \?\? site, opened\)/);
  assert.match(d, /onClose=\{leaveStudio\}/);
  for (const k of ['data-testid="part-leave-keep"', 'data-testid="part-leave-undo"', 'data-testid="part-leave-stay"']) assert.ok(d.includes(k), k);
});

test("Map a property is one column below 720 px of page, two above", () => {
  const e = read("src/components/propertyMeasure/PropertyMapEditor.tsx");
  assert.ok(e.includes('className="grid gap-3 grid-cols-1 [@container(min-width:720px)]:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]" data-map-grid'));
  assert.ok(!e.includes('style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(300px, 2fr)" }}'));
});
