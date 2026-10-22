// test/arion-site-publish.test.mjs — the Portal side of publishing an ARION
// site (SCOPE_ARION_REDESIGN step 5, piece 2): the builder's own autosave key,
// the compiler's files, pictures named by a path on this app, and the screens'
// words (no credential, no "tenant").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { builderStorageKey, compileForPublish, withLocalMedia } from "../src/arion/sites/sitePublish.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

test("the autosave key is the one the builder writes", () => {
  const door = fs.readFileSync(new URL("../src/design/ui/DesignBuilderDoor.tsx", import.meta.url), "utf8");
  assert.match(door, /storageKey=\{`ia\.design\.site\.v1:\$\{business\}:\$\{siteKey \?\? "site"\}`\}/);
  assert.equal(builderStorageKey("B1", "S1"), "ia.design.site.v1:B1:S1");
});

test("the compiler's files: a home page, its CSS, robots; the origin goes into the sitemap", () => {
  const files = compileForPublish(iaSampleSite(), { origin: "https://example.org/" });
  assert.ok(files["index.html"].startsWith("<!doctype html>"));
  assert.ok(Object.keys(files).some((f) => /^assets\/.+\.css$/.test(f)));
  assert.match(files["sitemap.xml"], /<loc>https:\/\/example\.org\/<\/loc>/);
  assert.match(files["index.html"], /rel="canonical" href="https:\/\/example\.org\/"/);
});

test("pictures named by a path on this app are fetched and published with the site; full addresses are left alone", async () => {
  const asked = [];
  const out = await withLocalMedia({ "index.html": '<img src="/design-sample/a.svg"><img src="https://cdn.example.org/b.png"><link href="/assets/p-1.css">' }, async (u) => {
    asked.push(u);
    return { ok: true, arrayBuffer: async () => new TextEncoder().encode("<svg/>").buffer };
  });
  assert.deepEqual(asked, ["/design-sample/a.svg"]);
  assert.equal(atob(out["design-sample/a.svg"].base64), "<svg/>");
});

test("the publishing screens never show a credential and never say tenant", () => {
  for (const f of ["../src/arion/pages/settings/PublishingSettings.tsx", "../src/arion/sites/SitePublishBar.tsx"]) {
    const src = fs.readFileSync(new URL(f, import.meta.url), "utf8");
    assert.doesNotMatch(src, /secret_ref|secretRef|password/i, f);
    const code = src.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    // Words a person reads: string literals and JSX text (identifiers are not on screen).
    assert.doesNotMatch(code, /(['"`])[^'"`\n]*\btenant\b[^'"`\n]*\1|>[^<{]*\btenant\b[^<]*</i, f);
  }
});
