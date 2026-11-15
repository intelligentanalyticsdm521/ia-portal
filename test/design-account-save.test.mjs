// test/design-account-save.test.mjs — the Design Builder's account save
// (Brandon, 2 Nov 2026: "build the account save first, then retire the old
// editor"). design/accountStore.ts against a fake LUMEN client and a fake
// browser storage, then source pins for the wiring in the builder, Canvas
// Studio and the doors. Unit tests and pins; not a walk.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · saveDesign POSTing when it has an id      → "an old design saves to THE SAME id" fails
//   · saveWithFallback not writing the copy     → "fallback note on failure" fails
//   · saveWithFallback not keeping the row's id → "the next save after a failure updates the same row" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DESIGN_FORMAT, browserCopyId, canvasModeOf, conversionNote, isDesignBuilderRow, keepInLibrary, listTemplates,
  saveDesign, saveStateLabel, saveTemplate, saveWithFallback, sectionTemplateSite, siteOfRow, TEMPLATE_KIND,
} from "../src/design/accountStore.ts";
import { sceneToSite, OLD_EDITOR_ONLY } from "../src/design/fromScene.ts";
import { socialSample, logoSample } from "../src/design/samples/canvas.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** A LUMEN client that records every call and answers like lumenApi (the envelope already unwrapped). */
function fakeApi({ fail = false } = {}) {
  const calls = [];
  let n = 0;
  const answer = (method, url, body) => {
    calls.push({ method, url, body });
    if (fail) return Promise.reject(new Error("LUMEN 503: Service Unavailable"));
    if (method === "POST" && url === "/api/v1/my-brand/designs") return Promise.resolve({ design_id: `NEW-${++n}`, format: body.format });
    if (method === "PUT") return Promise.resolve({ design_id: decodeURIComponent(url.split("/").pop()), format: body.format });
    if (method === "POST" && url === "/api/v1/design-templates") return Promise.resolve({ template_id: `TPL-${++n}`, name: body.name, kind: body.kind, format: body.format });
    if (method === "POST" && /export-file$/.test(url)) return Promise.resolve({ assetId: "ASSET-1" });
    return Promise.resolve(null);
  };
  return {
    calls,
    get: (url) => { calls.push({ method: "GET", url }); return fail ? Promise.reject(new Error("down")) : Promise.resolve([]); },
    post: (url, body) => answer("POST", url, body),
    put: (url, body) => answer("PUT", url, body),
    del: (url) => answer("DELETE", url),
  };
}
function fakeStore() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe("Save calls the account", () => {
  test("a new design is made on the account as a Design Builder document, with its name", async () => {
    const api = fakeApi();
    const site = socialSample("Briarwood");
    const id = await saveDesign(api, null, site);
    assert.equal(id, "NEW-1");
    assert.equal(api.calls.length, 1);
    assert.equal(api.calls[0].method, "POST");
    assert.equal(api.calls[0].url, "/api/v1/my-brand/designs");
    assert.equal(api.calls[0].body.format, DESIGN_FORMAT);
    assert.equal(api.calls[0].body.canvas, site);
    assert.ok(api.calls[0].body.name);
  });

  test("every later save updates THE SAME row, and the row's name follows the design's Name", async () => {
    const api = fakeApi();
    const id = await saveDesign(api, "ROW-7", socialSample("Briarwood"));
    assert.equal(id, "ROW-7");
    assert.deepEqual(api.calls.map((c) => [c.method, c.url]), [["PUT", "/api/v1/my-brand/designs/ROW-7"]]);
    assert.equal(api.calls[0].body.format, DESIGN_FORMAT);
    assert.equal(api.calls[0].body.name, "Social post");
  });

  test("an old design converts and saves to THE SAME id", async () => {
    const scene = { version: 1, width: 1080, height: 1080, layers: [{ id: "t", kind: "text", x: 10, y: 10, w: 400, h: 60, content: "Bake sale", size: 48 }] };
    const r = sceneToSite(scene, { id: "des-OLD-1", title: "Bake sale", business: "Briarwood" });
    const api = fakeApi();
    const store = fakeStore();
    const out = await saveWithFallback(api, store, "k", "OLD-1", r.site);
    assert.deepEqual(out, { id: "OLD-1", where: "account" });
    assert.equal(api.calls[0].method, "PUT");
    assert.equal(api.calls[0].url, "/api/v1/my-brand/designs/OLD-1");
    assert.equal(api.calls[0].body.canvas.pages[0].sections[0].columns[0].widgets[0].content.text, "Bake sale");
  });

  test("a template's id goes with the first save of a design started from it", async () => {
    const api = fakeApi();
    await saveDesign(api, null, socialSample("B"), { templateId: "TPL-9" });
    assert.equal(api.calls[0].body.templateId, "TPL-9");
  });
});

describe("the fallback note on failure", () => {
  test("when the account does not answer, the design is kept in this browser and the bar says so", async () => {
    const api = fakeApi({ fail: true });
    const store = fakeStore();
    const site = socialSample("Briarwood");
    const out = await saveWithFallback(api, store, "ia.design.canvas.v1:biz:des-ROW-3", "ROW-3", site);
    assert.equal(out.where, "browser");
    assert.match(out.reason, /503/);
    assert.deepEqual(JSON.parse(store.m.get("ia.design.canvas.v1:biz:des-ROW-3")), JSON.parse(JSON.stringify(site)));
    assert.equal(saveStateLabel({ where: out.where, dirty: false }), "Saved in this browser only");
  });

  test("the next save that works moves it to the account and the browser copy goes", async () => {
    const store = fakeStore();
    const key = "ia.design.flyer.v1:biz";
    await saveWithFallback(fakeApi({ fail: true }), store, key, "ROW-4", socialSample("B"));
    assert.ok(store.m.has(key));
    const ok = await saveWithFallback(fakeApi(), store, key, "ROW-4", socialSample("B"));
    assert.equal(ok.where, "account");
    assert.equal(store.m.has(key), false);
    assert.equal(store.m.has(`${key}:id`), false);
  });

  test("the next save after a failure updates the same row instead of making a second one", async () => {
    const store = fakeStore();
    const key = "ia.design.post.v1:biz";
    await saveWithFallback(fakeApi({ fail: true }), store, key, "ROW-5", socialSample("B"));
    assert.equal(browserCopyId(store, key), "ROW-5");
    const api = fakeApi();
    await saveWithFallback(api, store, key, browserCopyId(store, key), socialSample("B"));
    assert.equal(api.calls[0].method, "PUT");
    assert.equal(api.calls[0].url, "/api/v1/my-brand/designs/ROW-5");
  });

  test("a browser that will not keep it either is said too", async () => {
    const store = { getItem: () => null, setItem: () => { throw new Error("QuotaExceeded"); }, removeItem: () => {} };
    const out = await saveWithFallback(fakeApi({ fail: true }), store, "k", null, socialSample("B"));
    assert.equal(out.where, "browser");
    assert.match(out.reason, /this browser would not keep it either/);
  });

  test("the words in the bar", () => {
    assert.equal(saveStateLabel({ where: "saving", dirty: true }), "Saving…");
    assert.equal(saveStateLabel({ where: "account", dirty: false }), "Saved to your account");
    assert.equal(saveStateLabel({ where: "account", dirty: true }), "Not saved yet");
    assert.equal(saveStateLabel({ where: "new", dirty: false }), "Not saved yet");
  });
});

describe("Your designs lists both formats", () => {
  test("a Design Builder row opens as saved, in its own canvas; an old editor row is told apart", () => {
    const logo = logoSample("Briarwood");
    assert.equal(isDesignBuilderRow({ format: DESIGN_FORMAT }), true);
    assert.equal(isDesignBuilderRow({ format: "scene-v1" }), false);
    assert.equal(isDesignBuilderRow({}), false, "a row from before migration 236 is the old editor's");
    const site = siteOfRow({ format: DESIGN_FORMAT, canvas: JSON.parse(JSON.stringify(logo)) });
    assert.equal(canvasModeOf(site), "logo");
    assert.equal(canvasModeOf(socialSample("B")), "designhub");
    assert.equal(siteOfRow({ format: "scene-v1", canvas: { version: 1, layers: [] } }), null);
  });

  test("Canvas Studio lists both kinds of design, tags the old ones and opens each the right way", () => {
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    assert.match(page, /\/api\/v1\/my-brand\/designs\?limit=50/);
    assert.match(page, /oldEditor: !isDesignBuilderRow\(d\)/);
    assert.match(page, />Old editor</);
    assert.match(page, /if \(row && isDesignBuilderRow\(row\)\) \{\n\s+const stored = siteOfRow\(row\);/);
    assert.match(page, /const site = stored && des \? withName\(stored, des\.name\) : stored;/);
    assert.match(page, /account=\{\{ id: builder\.designId, templateId: builder\.templateId \}\}/);
    // Rename, duplicate and delete on a design card.
    assert.match(page, /renameDesign\(lumen, renaming\.card\.designId, renaming\.name\)/);
    assert.match(page, /duplicateDesign\(lumen, card\.designId\)/);
    assert.match(page, /del\(`\/api\/v1\/my-brand\/designs\/\$\{confirmDelete\.designId\}`\)/);
    // Section templates belong to Website and Documents, not this gallery. 2 Nov 2026 (approved
    // mockup screens 1 to 3): templates moved behind Templates and + New Canvas, into THE picker,
    // which leaves logos to Media Studio and section templates to their builders (pinned on purpose).
    assert.match(read("src/design/studioTemplates.ts"), /const NOT_CANVAS = new Set\(\["design-logo", "design-website", "design-document"\]\);/);
  });
});

describe("an old design that uses what the new editor lacks says so first", () => {
  test("the note names what will not carry over", () => {
    assert.equal(conversionNote([]), null);
    assert.match(conversionNote(["charts", "curved text (it comes across straight)"]), /will not carry over when you save this design in the new editor: charts; curved text/);
    assert.match(conversionNote(["charts"]), /will not carry over/);
  });

  test("Canvas Studio asks before converting a design, and offers Keep a copy of the original", () => {
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    assert.match(page, /if \(des && note\) \{ setConverting\(/);
    assert.match(page, /Keep a copy of the original/);
    assert.match(page, /await keepOriginal\(lumen, converting\.open\.designId\)/);
    assert.match(page, /Open without a copy/);
  });

  test("what the new editor does not do yet is shown where the old editor used to open", () => {
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    assert.match(page, /data-testid="canvas-not-yet"/);
    assert.match(page, /OLD_EDITOR_ONLY\.map/);
    assert.ok(!OLD_EDITOR_ONLY.some((x) => /account|browser|Media Library/.test(x)), "the account save and Save to Media Library are built");
  });
});

describe("templates on the account", () => {
  test("each mode keeps its own kind; section templates are the design with only those sections", async () => {
    assert.deepEqual(TEMPLATE_KIND, { designhub: "design-canvas", logo: "design-logo", website: "design-website", document: "design-document" });
    const api = fakeApi();
    const site = socialSample("B");
    const t = await saveTemplate(api, "website", "Our hero", sectionTemplateSite(site, 0, [site.pages[0].sections[0]]));
    assert.equal(api.calls[0].body.kind, "design-website");
    assert.equal(api.calls[0].body.format, DESIGN_FORMAT);
    assert.equal(api.calls[0].body.canvas.pages[0].sections.length, 1);
    assert.equal(t.name, "Our hero");
  });

  test("the gallery reads only Design Builder templates of its own kind", async () => {
    const site = JSON.parse(JSON.stringify(socialSample("B")));
    const api = { get: async (url) => { assert.equal(url, "/api/v1/design-templates?kind=design-document"); return [
      { template_id: "a", name: "Ours", kind: "design-document", format: DESIGN_FORMAT, canvas: site },
      { template_id: "b", name: "Old", kind: "design-document", format: "scene-v1", canvas: { version: 1 } },
    ]; } };
    const list = await listTemplates(api, "document");
    assert.deepEqual(list.map((t) => t.name), ["Ours"]);
  });

  test("the builder saves Website and Documents section templates to the account first, this browser only on failure", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    // 2 Nov 2026: the name comes from the builder's own box (no browser pop-up); the section is taken when it is asked.
    assert.match(b, /const snapshot = sectionTemplateSite\(site, page, sections\);\s*setNameAsk\(\{/);
    assert.match(b, /saveAccountTemplate\(lumen, mode, nm, snapshot\)\.then\(/);
    assert.match(b, /data-testid="ds-name-ask"/);
    assert.match(b, /const r = saveSections\(localTplKey, nm, sections, Date\.now\(\)\);/);
    assert.match(b, /\(saved in this browser only\)/);
    assert.match(b, /listAccountTemplates\(lumen, mode\)\.then\(setAccountSections/);
    // Canvas Save as template goes to the account.
    assert.match(b, /props\.account && isCanvas && TEMPLATE_KIND\[mode\]/);
  });
});

describe("the builder's wiring", () => {
  const b = read("src/design/ui/DesignBuilder.tsx");
  test("Save and the autosave write to the account; this browser is only the fallback", () => {
    // 2 Nov 2026: the save is handed in (the Website builder saves its site to arion-api; the canvases to LUMEN).
    assert.match(b, /: \(id: string \| null, s: DesignSite\) => saveDesign\(lumen, id, s, \{ templateId: acct\.templateId \?\? null \}\);/);
    // 6 Nov 2026: Website Studio keeps the whole website in this browser itself (KEPT_BY_CALLER), never what is on its screen.
    assert.match(b, /saveWithFallbackUsing\(saver, ownCopy \? browserStore\(\) : KEPT_BY_CALLER, props\.storageKey, accountId\.current, siteRef\.current!/);
    assert.match(b, /const t = setTimeout\(\(\) => \{ void saveToAccount\(\); \}, 1500\);/);
    assert.match(b, /if \(props\.account\) \{\n\s+explicitSave\.current = true;\n\s+void saveToAccount\(\)/);
    assert.match(b, /const keepInBrowser = ownCopy && !props\.account && \(!props\.onSaveDraft \|\| dirty\);/);
    assert.match(b, /data-testid="ds-account-state"/);
  });
  test("a copy left in this browser opens first and goes to the account", () => {
    // The rule is design/studioOpen.ts builderStart (D-STUDIO-REOPENS-LAST-CACHED): only a builder that keeps its own copy opens it,
    // and (one Creative Studio, 11 Nov 2026) only the copy of the account row being opened, named by its id.
    assert.match(b, /const \[start\] = useState\(\(\) => builderStart\(\{ account: !!props\.account, accountId: props\.account\?\.id \?\? null, browserCopy: props\.browserCopy, saved: ownCopy \? readSaved\(props\.storageKey\) : null,/);
    assert.match(b, /const \[fromBrowser\] = useState<DesignSite \| null>\(\(\) => \(start\.fromBrowser \? start\.site : null\)\);/);
    assert.match(b, /useState\(fromBrowser \? 1 : 0\)/);
  });
  test("Save to Media Library sends the file the canvas drew to the account", async () => {
    assert.match(b, /await keepInLibrary\(lumen, accountId\.current, \{ format, \.\.\.f \}\)/);
    const api = fakeApi();
    assert.equal(await keepInLibrary(api, "ROW-1", { format: "png", dataUrl: "data:image/png;base64,AA==", filename: "post" }), "ASSET-1");
    assert.equal(api.calls[0].url, "/api/v1/my-brand/designs/ROW-1/export-file");
    assert.equal(api.calls[0].body.data, "data:image/png;base64,AA==");
  });
});

describe("the retire stands: every way in opens the new editor on the account", () => {
  test("+ New design, the template cards and Your designs open the Design Builder; the doors save to the account", () => {
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    // 2 Nov 2026 (approved mockup): + New Canvas is Blank Canvas | Start from a Template (pinned on purpose).
    assert.match(page, /<NewDesignDialog kind="canvas"/);
    assert.match(page, /<StudioTemplatePicker\s+kind="canvas"/);
    assert.match(page, /onClick=\{\(\) => openCard\(card\)\}/);
    assert.match(page, /<DesignBuilder\s+mode=\{builder\.mode\}/);
    assert.doesNotMatch(page, /<StudioBuilder/);
    const door = read("src/design/ui/DesignHubDoor.tsx");
    assert.match(door, /account=\{\{ id: open\.id \}\}/);
    assert.match(door, /canvasModeOf\(site\) === "logo"/);
  });
});
