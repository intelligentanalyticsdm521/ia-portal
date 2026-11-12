// test/design-new-opens-blank.test.mjs — D-DESIGN-NEW-OPENS-LAST (Brandon,
// 2 Nov 2026 walk: "The start from blank doesn't open a blank page, it seems
// to be caching whatever I opened last" / "when I try and open a new canvas it
// just goes straight back into the one I just worked on").
//
// The cause: every NEW flyer, post and logo kept its browser copy under ONE
// key per kind (`ia.design.<kind>.v1:<business>`; Canvas Studio's own doors
// used `...:new-post` and `...:tpl-<id>`), and the builder opens whatever its
// key holds; Blank handed back the sample. Now each new design has a key of
// its own, Blank is blank at the chosen size, a copy left in this browser is
// listed in Your designs as "Saved in this browser only" (never opened in
// place of a new design), and a website never opens a leftover, unchanged
// sample: it opens on its account copy, or on Start your website.
//
// Unit tests of the pure rules and source pins for the wiring; not a walk.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · DesignHubDoor back on `ia.design.${open.kind}.v1:${business}`        → "every new design has its own key" pin fails
//   · browserOnlyDesigns listing a des-<id> copy the account lists         → "a copy of a design on the account is not listed twice" fails
//   · openSiteDesign not dropping an unchanged sample                       → "a leftover sample is dropped" fails
//   · blankCanvasSite putting the sample's widgets on                       → "Blank is blank" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  browserOnlyDesigns, designKey, forgetBrowserCopy, legacyDesignKeys, newDesignKey, saveWithFallback,
} from "../src/design/accountStore.ts";
import { blankCanvasSite, CANVAS_SIZES, MEDIA_SIZES } from "../src/design/canvasSizes.ts";
import { flyerSample, logoSample, socialSample } from "../src/design/samples/canvas.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { blankSite, emptySite } from "../src/design/samples/blank.ts";
import { browserKeyOf, isUntouchedStart, openSiteDesign } from "../src/arion/sites/siteDesignStore.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** localStorage as the browser has it: get, set, remove, and the keys by index. */
function fakeStore() {
  const m = new Map();
  return {
    m,
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}
const downApi = () => ({ post: () => Promise.reject(new Error("LUMEN 503")), put: () => Promise.reject(new Error("LUMEN 503")), get: () => Promise.reject(new Error("down")), del: () => Promise.reject(new Error("down")) });

describe("every new design is a new design", () => {
  test("two new designs never share a browser key, and none is the old one-per-kind key", () => {
    const a = newDesignKey("B1"), b = newDesignKey("B1");
    assert.notEqual(a, b);
    for (const k of [a, b]) {
      assert.match(k, /^ia\.design\.canvas\.v1:B1:new-[a-z0-9]+$/);
      assert.ok(!legacyDesignKeys("B1").includes(k));
    }
    assert.equal(designKey("B1", "ROW-1"), "ia.design.canvas.v1:B1:des-ROW-1");
  });

  test("a design the account did not take stays in this browser under ITS key; the next new design finds nothing there", async () => {
    const store = fakeStore();
    const first = newDesignKey("B1");
    const r = await saveWithFallback(downApi(), store, first, null, socialSample("Briarwood"));
    assert.equal(r.where, "browser");
    assert.ok(store.getItem(first), "the first design is kept");
    // What DesignBuilder restores on open is readSaved(storageKey): the next New Canvas reads its own, empty, key.
    const second = newDesignKey("B1");
    assert.equal(store.getItem(second), null, "the next new design opens blank, never the one before");
  });

  test("Blank is blank, at the chosen size, under the chosen name (print keeps its bleed)", () => {
    for (const s of [...CANVAS_SIZES, ...MEDIA_SIZES]) {
      const mode = MEDIA_SIZES.includes(s) ? "logo" : "designhub";
      const site = blankCanvasSite(mode, s.size, "Untitled canvas", "Briarwood");
      const doc = site.pages[0];
      assert.equal(doc.sections.flatMap((x) => x.columns.flatMap((c) => c.widgets)).length, 0, `${s.id} has nothing on it`);
      assert.deepEqual([doc.size.width, doc.size.height, doc.size.unit], [s.size.width, s.size.height, s.size.unit], s.id);
      assert.equal(doc.title, "Untitled canvas");
      assert.equal(doc.mode, mode);
      if (s.size.unit === "in") assert.equal(doc.size.bleed, 0.125, `${s.id} keeps its bleed`);
    }
  });
});

describe("a copy kept in this browser is listed, never opened in place of a new one", () => {
  test("Your designs lists the browser-only copies: new ones, template copies, the old one-per-kind keys", () => {
    const store = fakeStore();
    store.setItem(legacyDesignKeys("B1")[0], JSON.stringify(flyerSample("Briarwood")));          // the old flyer key
    store.setItem(newDesignKey("B1", "aaa"), JSON.stringify(socialSample("Briarwood")));          // never reached the account
    store.setItem(newDesignKey("B1", "bbb"), JSON.stringify(logoSample("Briarwood")));            // reached it once, then a save failed
    store.setItem(`${newDesignKey("B1", "bbb")}:id`, "ROW-9");
    store.setItem(designKey("B1", "ROW-2"), JSON.stringify(socialSample("Briarwood")));           // a row the account no longer lists
    store.setItem(newDesignKey("B1", "bad"), "{not json");                                         // unreadable: skipped
    store.setItem("ia.design.site.v1:B1:S1", JSON.stringify(blankSite("Briarwood")));             // a website: not a canvas
    store.setItem(newDesignKey("B2", "other"), JSON.stringify(socialSample("Other business")));   // another business: not ours
    const list = browserOnlyDesigns(store, "B1", ["ROW-1", "ROW-9"]);
    const keys = list.map((x) => x.key).sort();
    assert.deepEqual(keys, [designKey("B1", "ROW-2"), legacyDesignKeys("B1")[0], newDesignKey("B1", "aaa"), newDesignKey("B1", "bbb")].sort());
    const bbb = list.find((x) => x.key === newDesignKey("B1", "bbb"));
    assert.equal(bbb.rowId, "ROW-9", "it saves back to the row it came from");
    assert.equal(bbb.mode, "logo", "a logo opens in Media Studio's editor");
    assert.equal(list.find((x) => x.key === newDesignKey("B1", "aaa")).rowId, null);
  });

  test("a copy of a design on the account is not listed twice (opening its card opens the newer copy)", () => {
    const store = fakeStore();
    store.setItem(designKey("B1", "ROW-1"), JSON.stringify(socialSample("Briarwood")));
    assert.deepEqual(browserOnlyDesigns(store, "B1", ["ROW-1"]), []);
    assert.equal(browserOnlyDesigns(store, "B1", []).length, 1, "listed while the account does not list it");
  });

  test("Remove from this browser forgets the copy and its row id", () => {
    const store = fakeStore();
    const k = newDesignKey("B1", "ccc");
    store.setItem(k, JSON.stringify(socialSample("Briarwood")));
    store.setItem(`${k}:id`, "ROW-3");
    forgetBrowserCopy(store, k);
    assert.equal(store.m.size, 0);
  });
});

describe("a website never opens a leftover sample", () => {
  const REF = { business: "B1", siteId: "S1", env: "production" };
  const noDesign = { getDesign: async () => null };

  test("a leftover sample (or blank site) never changed is dropped: the website opens on Start your website", async () => {
    for (const start of [iaSampleSite(), blankSite("Briarwood"), emptySite("Briarwood")]) {
      const store = fakeStore();
      store.setItem(browserKeyOf(REF), JSON.stringify(start));
      const o = await openSiteDesign(noDesign, store, REF, [iaSampleSite(), blankSite("Briarwood"), emptySite("Briarwood")]);
      assert.deepEqual(o, { state: "account", site: null, hash: null });
      assert.equal(store.getItem(browserKeyOf(REF)), null, "the leftover copy is gone");
    }
  });

  test("work in this browser is never dropped: a changed sample is offered to move", async () => {
    const store = fakeStore();
    const changed = iaSampleSite();
    changed.pages[0].title = "Rolling In It";
    store.setItem(browserKeyOf(REF), JSON.stringify(changed));
    const o = await openSiteDesign(noDesign, store, REF, [iaSampleSite()]);
    assert.equal(o.state, "move");
    assert.ok(!isUntouchedStart(changed, [iaSampleSite()]));
  });
});

describe("the doors use the rule", () => {
  test("every new design has its own key; Blank is blank; nothing reads the old one-per-kind key", () => {
    const door = read("src/design/ui/DesignHubDoor.tsx");
    assert.doesNotMatch(door, /ia\.design\.\$\{open\.kind\}\.v1/);
    assert.match(door, /key: newDesignKey\(business\)/);
    assert.match(door, /storageKey=\{open\.key\}/);
    assert.match(door, /blank=\{\(\) => blankCanvasSite\(/);
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    assert.doesNotMatch(page, /ia\.design\.canvas\.v1:\$\{business\}:\$\{builder\.key\}/);
    assert.match(page, /storageKey=\{builder\.storageKey\}/);
    assert.match(page, /browserOnlyDesigns\(/);
    assert.match(page, /Saved in this browser only/);
  });

  test("Website Studio: no design yet opens on the shared start screen: the empty page first, then the templates", async () => {
    // One Creative Studio (11 Nov 2026): the old "Start your website: Blank | A
    // template" card is replaced by the one start screen every studio opens on
    // (StudioTemplatePicker), the empty page as its first card.
    const { studioEntries, isBlankPick } = await import("../src/design/studioTemplates.ts");
    const entries = studioEntries([{ id: "t1", name: "Sample", source: "ia", categories: [], useCase: "", bestFor: "", site: () => iaSampleSite() }], "page", undefined, { blank: true });
    assert.ok(isBlankPick(entries[0].id), "the empty page is the first card");
    assert.equal(entries[0].title, "Start from an empty page");
    assert.equal(entries[1].id, "t1");
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /const kind: StudioKind = studioId === "website" \|\| studioId === "wordpress" \? "page" : studioId;/);
    assert.match(b, /onBlank=\{\(\) => setSiteRaw\(props\.blank\(\)\)\}/);
    assert.match(read("src/design/ui/StudioTemplatePicker.tsx"), /page: \{ title: "Start your page",/);
    const door = read("src/design/ui/DesignBuilderDoor.tsx");
    assert.match(door, /openSiteDesign\(ops, store\(\), ref, \[iaSampleSite\(\), blankSite\(name\), emptySite\(name\)\]\)/);
    assert.match(door, /blank=\{\(\) => emptySite\(name\)\}/);
  });
});
