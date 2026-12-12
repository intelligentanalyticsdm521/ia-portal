// test/arion-site-design-account.test.mjs — the Website Design Builder's site
// on the business's ACCOUNT (2 Nov 2026, D-WEBSITE-DESIGN-BROWSER-ONLY):
// arion/sites/siteDesignStore.ts against a fake arion-api that keeps the
// conditional-save rule (baseHash) and a fake browser storage, then source
// pins for the wiring (the door, Publish, Staging, the builder's Versions).
// Unit tests and pins; the clicks are on the dev copies.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · saveSiteDesign not sending baseHash          → "a stale tab never writes over" fails
//   · saveSiteDesign not keeping the browser copy  → "Saved in this browser only" fails
//   · openSiteDesign moving a legacy copy by itself → "Move it to your account is offered" fails
//   · chooseCopy not keeping the other copy         → "the copy not chosen is kept" fails
//   · accountDesignForPublish publishing over a browser-only change → "Publish refuses" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import {
  accountDesignForPublish, baseMarkerOf, browserKeyOf, chooseCopy, DesignChangedError, moveToAccount, openSiteDesign,
  readBrowserCopy, saveSiteDesign, versionKindLabel,
} from "../src/arion/sites/siteDesignStore.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { TEMPLATE_KIND, listTemplates, saveTemplate, removeTemplate } from "../src/design/accountStore.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");

/** arion-api's /arion/sites/:id/design, kept in memory with the server's rules. */
function fakeArion({ down = false } = {}) {
  const rows = new Map(); // `${siteId}|${env}` -> row
  const versions = [];
  const calls = [];
  const key = (s, e) => `${s}|${e}`;
  const conflict = (current) => Object.assign(new Error("changed"), { status: 409, code: "DESIGN_CHANGED", body: { data: current } });
  let clock = Date.parse("2026-11-02T10:00:00Z");
  const api = {
    rows, versions, calls,
    set down(v) { down = v; },
    getDesign: async (siteId, env) => { calls.push(["get", env]); if (down) throw new Error("ARION could not be reached. Try again."); return rows.get(key(siteId, env)) || null; },
    putDesign: async (siteId, env, design, o = {}) => {
      calls.push(["put", env, o]);
      if (down) throw new Error("ARION could not be reached. Try again.");
      const old = rows.get(key(siteId, env)) || null;
      if ("baseHash" in o && (o.baseHash === null ? !!old : old?.hash !== o.baseHash)) throw conflict(old);
      const text = JSON.stringify(design);
      const row = { design: JSON.parse(text), hash: sha(text), updatedAt: new Date((clock += 60000)).toISOString(), updatedBy: "owner@acme.test", syncedFromAt: null };
      rows.set(key(siteId, env), row);
      versions.push({ env, kind: o.kind || "save", hash: row.hash });
      return row;
    },
    keepDesignVersion: async (siteId, env, design) => { versions.push({ env, kind: "browser", hash: sha(JSON.stringify(design)) }); return { id: String(versions.length) }; },
  };
  return api;
}
function fakeStore() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const REF = { business: "B1", siteId: "S1", env: "production" };
const site = (name, pages = 1) => {
  const s = blankSite(name);
  return { ...s, pages: Array.from({ length: pages }, (_, i) => ({ ...s.pages[0], id: `p${i}`, title: `Page ${i + 1}` })) };
};

describe("the site saves to the account", () => {
  test("the builder's key is the one it always had; staging keeps its own", () => {
    assert.equal(browserKeyOf(REF), "ia.design.site.v1:B1:S1");
    assert.equal(browserKeyOf({ ...REF, env: "staging" }), "ia.design.site.v1:B1:S1~staging");
  });

  test("nothing anywhere: the builder opens empty, the first save makes the account's copy (only if it still has none)", async () => {
    const api = fakeArion();
    const store = fakeStore();
    const o = await openSiteDesign(api, store, REF);
    assert.deepEqual(o, { state: "account", site: null, hash: null });
    const h = await saveSiteDesign(api, store, REF, site("Acme"), o.hash, "autosave");
    assert.equal(api.calls.at(-1)[2].baseHash, null, "the first save says the account had none");
    assert.equal(api.calls.at(-1)[2].kind, "autosave");
    assert.equal(api.rows.get("S1|production").hash, h);
    assert.equal(store.m.size, 0, "nothing is kept in this browser");
  });

  test("reopened: the account's copy opens, and each save goes from the copy before it", async () => {
    const api = fakeArion();
    const store = fakeStore();
    const h1 = await saveSiteDesign(api, store, REF, site("Acme"), null, "save");
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "account");
    assert.equal(o.site.name, "Acme");
    const h2 = await saveSiteDesign(api, store, REF, site("Acme 2"), o.hash, "autosave");
    assert.equal(api.calls.at(-1)[2].baseHash, h1);
    await saveSiteDesign(api, store, REF, site("Acme 3"), h2, "autosave");
    assert.equal(api.rows.get("S1|production").design.name, "Acme 3");
  });

  test("a stale tab never writes over the account's copy: refused, kept in this browser, the owner chooses", async () => {
    const api = fakeArion();
    const store = fakeStore();
    const h1 = await saveSiteDesign(api, store, REF, site("Tab A"), null, "save");
    await saveSiteDesign(api, store, REF, site("Tab B"), h1, "autosave"); // another tab
    await assert.rejects(saveSiteDesign(api, store, REF, site("Tab A again"), h1, "autosave"), (e) => e instanceof DesignChangedError && e.current.design.name === "Tab B");
    assert.equal(api.rows.get("S1|production").design.name, "Tab B", "the account kept the other tab's save");
    assert.equal(readBrowserCopy(store, REF).site.name, "Tab A again", "this tab's work is kept in this browser");
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "choose");
  });

  test("Saved in this browser only: the account does not answer, the copy is kept with what it was made from, and goes up next time", async () => {
    const api = fakeArion();
    const store = fakeStore();
    const h1 = await saveSiteDesign(api, store, REF, site("Acme"), null, "save");
    api.down = true;
    await assert.rejects(saveSiteDesign(api, store, REF, site("Offline edit"), h1, "autosave"), /could not be reached/);
    assert.equal(store.m.get(baseMarkerOf(REF)), h1);
    api.down = false;
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "pending", "the account has not changed since: the browser copy opens and goes up");
    await saveSiteDesign(api, store, REF, o.site, o.hash, "autosave");
    assert.equal(api.rows.get("S1|production").design.name, "Offline edit");
    assert.equal(store.m.size, 0);
  });

  test("the account did not answer when the builder opened: the first save reads it first and never writes over a copy it never saw", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, site("On the account"), null, "save");
    api.down = true;
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "offline");
    api.down = false;
    await assert.rejects(saveSiteDesign(api, store, REF, site("Started offline"), undefined, "autosave"), DesignChangedError);
    assert.equal(api.rows.get("S1|production").design.name, "On the account");
  });
});

describe("a copy saved in this browser before the account save", () => {
  test("Move it to your account is offered, never done by itself; Move puts it on the account and forgets the browser copy", async () => {
    const api = fakeArion();
    const store = fakeStore();
    store.setItem(browserKeyOf(REF), JSON.stringify(site("Legacy", 3)));
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "move");
    assert.equal(api.calls.filter((c) => c[0] === "put").length, 0, "opening never writes");
    const r = await moveToAccount(api, store, REF, o.browser);
    assert.equal(api.rows.get("S1|production").design.pages.length, 3);
    assert.equal(api.calls.at(-1)[2].baseHash, null, "only when the account still has none");
    assert.equal(r.hash, api.rows.get("S1|production").hash);
    assert.equal(store.m.size, 0);
  });

  test("a legacy copy and a different account copy: the owner chooses, and the copy not chosen is kept in Versions", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, site("Account"), null, "save");
    store.setItem(browserKeyOf(REF), JSON.stringify(site("Browser")));
    const o = await openSiteDesign(api, store, REF);
    assert.equal(o.state, "choose");
    const r = await chooseCopy(api, store, REF, "account", o.browser, o.account);
    assert.equal(r.site.name, "Account");
    assert.equal(api.versions.at(-1).kind, "browser", "the browser copy is kept on the account");
    assert.equal(api.rows.get("S1|production").design.name, "Account");
    assert.equal(store.m.size, 0);
  });

  test("choosing this browser's copy puts it on the account from the account's copy (the account's stays a version)", async () => {
    const api = fakeArion();
    const store = fakeStore();
    const h = await saveSiteDesign(api, store, REF, site("Account"), null, "save");
    store.setItem(browserKeyOf(REF), JSON.stringify(site("Browser")));
    const o = await openSiteDesign(api, store, REF);
    await chooseCopy(api, store, REF, "browser", o.browser, o.account);
    assert.equal(api.rows.get("S1|production").design.name, "Browser");
    assert.equal(api.calls.at(-1)[2].baseHash, h);
    assert.ok(api.versions.some((v) => v.hash === h), "the account's copy is a version");
  });

  test("a browser copy that is the account's own (or what was last pulled from it) is forgotten, not asked about", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, site("Same"), null, "save");
    store.setItem(browserKeyOf(REF), JSON.stringify(api.rows.get("S1|production").design));
    assert.equal((await openSiteDesign(api, store, REF)).state, "account");
    assert.equal(store.m.size, 0);
    const pulled = JSON.stringify(site("Pulled last week"));
    store.setItem(browserKeyOf(REF), pulled);
    store.setItem(`arion.designPulled.B1:S1`, sha(pulled));
    assert.equal((await openSiteDesign(api, store, REF)).state, "account");
  });
});

describe("Publish reads the account's copy", () => {
  test("it publishes what is on the account", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, site("Live", 2), null, "save");
    const s = await accountDesignForPublish(api, store, REF);
    assert.equal(s.name, "Live");
    assert.equal(api.calls.filter((c) => c[0] === "put").length, 1, "publishing writes nothing");
  });

  test("it refuses while this browser holds changes the account does not have, and says where to move them", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, site("Account"), null, "save");
    store.setItem(browserKeyOf(REF), JSON.stringify(site("Only here")));
    await assert.rejects(accountDesignForPublish(api, store, REF), /not on your account yet, so nothing was published.*Move it to your account/);
    assert.equal(api.rows.get("S1|production").design.name, "Account", "and never puts the browser copy up itself");
  });

  test("the version kinds read as words", () => {
    assert.equal(versionKindLabel("autosave"), "Autosave");
    assert.equal(versionKindLabel("restore"), "Restored");
    assert.equal(versionKindLabel("browser"), "Copy from a browser");
  });
});

describe("the wiring", () => {
  test("Website > Pages opens the door with the website and its environment; the door saves through the store and offers Versions", () => {
    const pages = read("src/arion/pages/website/WebsitePages.tsx");
    // 6 Nov 2026: the door opens on what the address names (studioRoute), with the website and its environment.
    // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the door gets studioMedia, the same field.media (null when the site is not a plugin site); the pin names both the door and where its media comes from.
    assert.match(pages, /const studioMedia = api\?\.field\.media \?\? null;/);
    assert.match(pages, /<DesignBuilderDoor target=\{target\} media=\{studioMedia\} siteKey=\{selectedSite && sid \? builderSiteKey\(sid, siteEnv\) : null\} siteId=\{selectedSite && sid \? sid : null\} env=\{siteEnv\}/);
    const door = read("src/design/ui/DesignBuilderDoor.tsx");
    // 2 Nov 2026 (D-DESIGN-NEW-OPENS-LAST): the door also hands the untouched starting points to drop.
    assert.match(door, /openSiteDesign\(ops, store\(\), ref, \[/);
    // 9 Dec 2026 (pages draft/publish): the whole website goes through stampSavedPages first (each changed page carries when it was saved).
    assert.match(door, /const stamped = stampSavedPages\(realRef\.current, whole, /);
    assert.match(door, /saveSiteDesign\(ops, store\(\), ref, stamped, hash\.current, kind\)/, "the whole website (a header\x27s Studio puts its band back first)");
    assert.match(door, /Move it to your account/);
    assert.match(door, /Use this browser's copy/);
    assert.match(door, /versions=\{phase\.onAccount && !declined\.current \? versions : null\}/);
    const builder = read("src/design/ui/DesignBuilder.tsx");
    assert.match(builder, /data-testid="ds-versions-open"/);
    assert.match(builder, /const saver = acct\.save/);
    // Restore asks in the row (a browser confirm box cannot be answered everywhere; clicked 2 Nov 2026).
    assert.match(builder, /data-testid="ds-version-restore-yes"/);
    assert.doesNotMatch(builder, /window\.confirm\(`Restore/);
    // Not now keeps the builder in this browser only: no account save, so nothing says the account "did not answer".
    assert.match(door, /onAccount: false, notice: "Kept in this browser only, as you chose\./);
  });

  test("Publish, Push, Create staging and Sync read the account's copy; nothing pushes this browser's copy up", () => {
    for (const f of ["src/arion/sites/SitePublishBar.tsx", "src/arion/sites/StagingControls.tsx", "src/arion/pages/website/WebsiteStaging.tsx"]) {
      const src = read(f);
      assert.doesNotMatch(src, /saveDraftToPlatform|writeDraft|pullUnlessChanged/, f);
      assert.match(src, /accountDesign\(ops, /, f);
    }
    assert.match(read("src/arion/sites/SitePublishBar.tsx"), /await accountDesign\(ops, businessId, siteId, env\)/);
    assert.doesNotMatch(read("src/arion/sites/siteEnv.ts"), /ops\.putDesign/);
  });
});

describe("section templates go to the route gated by their own builder", () => {
  test("each builder's kind, through /api/v1/design-templates", async () => {
    assert.deepEqual({ ...TEMPLATE_KIND }, { designhub: "design-canvas", logo: "design-logo", website: "design-website", document: "design-document" });
    const calls = [];
    const api = {
      get: async (url) => { calls.push(["GET", url]); return []; },
      post: async (url, body) => { calls.push(["POST", url, body.kind]); return { template_id: "T1", name: body.name }; },
      put: async () => null,
      del: async (url) => { calls.push(["DELETE", url]); return null; },
    };
    await listTemplates(api, "website");
    await saveTemplate(api, "document", "Mine", blankSite("x"));
    await removeTemplate(api, "T1");
    assert.deepEqual(calls, [
      ["GET", "/api/v1/design-templates?kind=design-website"],
      ["POST", "/api/v1/design-templates", "design-document"],
      ["DELETE", "/api/v1/design-templates/T1"],
    ]);
  });
});
