// test/studio-opens-what-was-asked.test.mjs — D-STUDIO-REOPENS-LAST-CACHED
// (Brandon, 6 Nov 2026: "There is still that bug where even if I hit back and
// then I hit open website studio it goes to the last cached thing. This new
// process should fix that.").
//
// THE CAUSE (feat/design-parity-p2 db014d2d): the Studio was one switch,
// ?design=website, that named nothing, and the builder opened this browser's
// copy of the website (ia.design.site.v1:<business>:<site>, written by every
// save that did not reach the account, with whatever was on the screen) IN
// PLACE of the copy the door chose: `fromBrowser ?? props.initial`.
//
// THE CHECK: open page A, Back, Edit page B: the Studio shows B, from the
// account's copy, even while this browser still holds the copy last on the
// screen (page A's work). On db014d2d this fails: nothing can name B, and the
// builder opens the browser copy. Mutations (run by hand, 6 Nov 2026):
//   · builderStart ignoring browserCopy (today's `fromBrowser ?? initial`)  → "Edit page B" fails
//   · builderStart ignoring initialPage (always page 0)                    → "Edit page B" fails
//   · closeStudio keeping `id`                                             → "Back" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { builderStart, pageIndexOf } from "../src/design/studioOpen.ts";
import { closeStudio, openStudio, studioFrom, studioKey, studioTarget } from "../src/arion/sites/studioRoute.ts";
import { blankSite } from "../src/design/samples/blank.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** The account's website: Home, A, B. */
function account() {
  const s = blankSite("Summit");
  return { ...s, pages: [s.pages[0], { ...s.pages[0], id: "page-a", title: "Page A", meta: { slug: "a" } }, { ...s.pages[0], id: "page-b", title: "Page B", meta: { slug: "b" } }] };
}

/** What Website Studio opens for an address, given the account's copy and what this browser holds (the door's rule). */
function opens(params, accountSite, browserHolds) {
  const t = studioTarget(params);
  if (!t) return null;
  const i = pageIndexOf(accountSite, t.id);
  const r = builderStart({ account: true, browserCopy: false, saved: browserHolds, initial: accountSite, initialPage: i });
  return { key: studioKey(t), title: r.site.pages[r.page].title, fromBrowser: r.fromBrowser };
}

describe("D-STUDIO-REOPENS-LAST-CACHED: the Studio opens exactly what was asked for", () => {
  test("open page A, Back, Edit page B: the Studio shows B", () => {
    const acct = account();
    // What this browser holds: the last thing on the screen (page A's work, a whole website copy).
    const lastOnScreen = { ...acct, pages: [{ ...acct.pages[1], title: "Page A (cached)" }] };
    let params = new URLSearchParams("tab=x");
    params = openStudio(params, { kind: "page", id: "page-a" });
    assert.deepEqual(opens(params, acct, lastOnScreen), { key: "page:page-a", title: "Page A", fromBrowser: false });
    params = closeStudio(params);
    assert.equal(studioTarget(params), null, "Back: nothing is open");
    assert.equal(params.toString(), "tab=x", "Back returns to the list it came from");
    params = openStudio(params, { kind: "page", id: "page-b" });
    assert.deepEqual(opens(params, acct, lastOnScreen), { key: "page:page-b", title: "Page B", fromBrowser: false });
  });

  test("the old rule is gone: what this browser holds never opens over what was asked, unless it is the copy of the very row being opened", () => {
    const acct = account();
    const lastOnScreen = { ...acct, pages: [{ ...acct.pages[1], title: "Page A (cached)" }] };
    // The old builder (`fromBrowser ?? initial`) opened "Page A (cached)" here.
    const now = builderStart({ account: true, saved: lastOnScreen, initial: acct, initialPage: 2 });
    assert.equal(now.site.pages[now.page].title, "Page B");
    assert.equal(now.fromBrowser, false);
    // The one copy of this browser's that ever opens: THE design being opened, by its account row.
    const own = builderStart({ account: true, accountId: "row-1", saved: lastOnScreen, initial: acct, initialPage: 2 });
    assert.equal(own.fromBrowser, true);
    assert.equal(own.site, lastOnScreen);
    assert.match(read("src/design/ui/DesignBuilderDoor.tsx"), /browserCopy=\{!phase\.onAccount\}/, "on the account, the Studio never opens its own browser copy");
  });

  test("a new target is a new Studio; the page asked for, never the one open last", () => {
    const door = read("src/design/ui/DesignBuilderDoor.tsx");
    assert.match(door, /key=\{`\$\{shopKnown \? "shop" : "no-shop"\}:\$\{tKey\}:\$\{opening\}`\}/);
    assert.match(door, /initialPage=\{w\.page\}/);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /const \[page, setPage\] = useState\(start\.page\);/);
    assert.match(b, /saveWithFallbackUsing\(saver, ownCopy \? browserStore\(\) : KEPT_BY_CALLER,/, "a failed save never writes what is on the screen over the website kept in this browser");
  });

  test("a page that is gone says so, and opens nothing else", () => {
    assert.equal(pageIndexOf(account(), "deleted"), -1);
    assert.equal(pageIndexOf(account(), ""), 0, "no id: the home page (the old ?design=website)");
    assert.equal(pageIndexOf({ pages: [] }, ""), -1);
    assert.match(read("src/design/ui/DesignBuilderDoor.tsx"), /That page is not on your website any more\./);
  });

  test("the address: every kind, Back to where it came from, the old switch reads as the home page", () => {
    let p = openStudio(new URLSearchParams("design=website&pageId=4"), { kind: "header", id: "main-header" });
    assert.equal(p.get("design"), null, "the old switch never reopens anything by itself");
    assert.equal(p.get("pageId"), null);
    assert.deepEqual(studioTarget(p), { kind: "header", id: "main-header" });
    p = openStudio(openStudio(new URLSearchParams(), { kind: "page", id: "page-a" }), { kind: "header", id: "main-header" }, { kind: "page", id: "page-a" });
    assert.deepEqual(studioFrom(p), { kind: "page", id: "page-a" });
    assert.deepEqual(studioTarget(closeStudio(p)), { kind: "page", id: "page-a" }, "Back from Edit header returns to the page's Studio");
    assert.equal(closeStudio(closeStudio(p)).toString(), "", "and Back again to the list");
    assert.deepEqual(studioTarget(new URLSearchParams("design=website")), { kind: "page", id: "" });
    assert.equal(studioTarget(new URLSearchParams("studio=nope&id=1")), null);
    for (const k of ["page", "post", "header", "footer"]) assert.deepEqual(studioTarget(openStudio(new URLSearchParams(), { kind: k, id: "x" })), { kind: k, id: "x" });
  });

  test("builderStart: one rule for every studio (one Creative Studio, 11 Nov 2026)", () => {
    const s = account();
    assert.equal(builderStart({ account: true, accountId: "design-1", saved: s, initial: null }).fromBrowser, true, "Canvas and Media Studio: a copy of THIS design left by a failed save opens first");
    assert.equal(builderStart({ account: true, saved: s, initial: null }).site, null, "a new design (no account row): never this browser's copy, the start screen instead");
    assert.equal(builderStart({ account: false, saved: s, initial: null }).site, null, "Email and Newsletter Studio: never restores by itself");
    assert.equal(builderStart({ account: true, accountId: "design-1", browserCopy: false, saved: s, initial: null }).site, null, "Website Studio: the opener chose the copy");
    assert.equal(builderStart({ account: false, saved: null, initial: s, initialPage: 9 }).page, 2, "a page past the end opens the last");
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /builderStart\(\{ account: !!props\.account, accountId: props\.account\?\.id \?\? null,/, "the builder names the row it is opening");
  });
});

/* ── changes made before the Studio opens (+ New page, + New header, Where it shows) ── */

import crypto from "node:crypto";
import { changeSiteDesign, browserKeyOf, saveSiteDesign } from "../src/arion/sites/siteDesignStore.ts";
import { createPage, startingFields } from "../src/design/newPage.ts";

const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
function fakeArion() {
  const rows = new Map();
  const calls = [];
  const api = {
    rows, calls, down: false,
    getDesign: async () => { if (api.down) throw new Error("ARION could not be reached."); return rows.get("S1") || null; },
    putDesign: async (_s, _e, design, o = {}) => {
      calls.push(o);
      const old = rows.get("S1") || null;
      if ("baseHash" in o && (o.baseHash === null ? !!old : old?.hash !== o.baseHash)) throw Object.assign(new Error("changed"), { status: 409, code: "DESIGN_CHANGED", body: { data: old } });
      const text = JSON.stringify(design);
      const row = { design: JSON.parse(text), hash: sha(text), updatedAt: "2026-11-06T10:00:00Z" };
      rows.set("S1", row);
      return row;
    },
  };
  return api;
}
const fakeStore = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const REF = { business: "B1", siteId: "S1", env: "production" };

describe("+ New page is made on the account's copy, from the copy it read", () => {
  test("the page is on the account (a Save, from the account's hash); the Studio then opens it by its id", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, account(), null, "save");
    const before = api.rows.get("S1").hash;
    let made = "";
    await changeSiteDesign(api, store, REF, (cur) => { const r = createPage(cur, startingFields(cur, "Spring Cleanup Offer", "Summit")); made = r.site.pages[r.index].id; return r.site; });
    assert.equal(made, "spring-cleanup-offer");
    assert.deepEqual(api.calls.at(-1), { kind: "save", baseHash: before });
    assert.equal(api.rows.get("S1").design.pages.at(-1).title, "Spring Cleanup Offer");
  });

  test("a website with no design yet: the first page is made (the account had none)", async () => {
    const api = fakeArion();
    await changeSiteDesign(api, fakeStore(), REF, (cur) => { assert.equal(cur, null); return createPage({ ...blankSite("Summit"), pages: [] }, startingFields({ ...blankSite("Summit"), pages: [] }, "Welcome", "Summit")).site; });
    assert.equal(api.calls.at(-1).baseHash, null);
    assert.equal(api.rows.get("S1").design.pages[0].meta.slug, "", "it is the home page");
  });

  test("a browser copy the owner has not chosen about, or no answer: nothing changes, and it says what to do", async () => {
    const api = fakeArion();
    const store = fakeStore();
    await saveSiteDesign(api, store, REF, account(), null, "save");
    store.setItem(browserKeyOf(REF), JSON.stringify({ ...account(), name: "only here" }));
    await assert.rejects(changeSiteDesign(api, store, REF, (c) => c), /not on your account yet, so nothing was changed\. Open any page with Edit/);
    api.down = true;
    await assert.rejects(changeSiteDesign(api, fakeStore(), REF, (c) => c), /did not answer .*nothing was changed/);
  });
});
