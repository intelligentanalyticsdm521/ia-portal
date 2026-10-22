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

test("staging keeps its own builder draft; production keeps the key it always had", async () => {
  const { builderSiteKey } = await import("../src/arion/sites/siteEnv.ts");
  assert.equal(builderSiteKey("S1", "production"), "S1");
  assert.equal(builderSiteKey("S1", "staging"), "S1~staging");
});

test("every Website page carries the Staging / Production banner, and only Website pages", () => {
  const src = fs.readFileSync(new URL("../src/arion/ArionPageWrapper.tsx", import.meta.url), "utf8");
  for (const k of ["arion_website_overview", "arion_website_pages", "arion_website_posts", "arion_website_performance_images", "arion_website_menus", "arion_website_design", "arion_website_shop", "arion_website_staging"]) {
    assert.match(src, new RegExp(`'${k}'`), k);
  }
  assert.doesNotMatch(src.slice(src.indexOf("const WEBSITE_PAGES"), src.indexOf("]);", src.indexOf("const WEBSITE_PAGES"))), /arion_hosting|arion_seo/);
  const banner = fs.readFileSync(new URL("../src/arion/sites/StagingControls.tsx", import.meta.url), "utf8");
  assert.match(banner, /Building in Staging/);
  assert.match(banner, /Building in Production/);
  assert.match(banner, /Staging is out of sync with production\. Production last updated/);
  assert.match(banner, /Sync and proceed/);
});

test("media/ is left to the server, and an app's own page (HTML) is never published as a picture", async () => {
  const asked = [];
  const html = { ok: true, headers: new Headers({ "content-type": "text/html" }), arrayBuffer: async () => new TextEncoder().encode("<!doctype html>").buffer };
  const out = await withLocalMedia({ "index.html": '<img src="/media/0123456789abcdef.png"><img src="/design-sample/missing.png">' }, async (u) => { asked.push(u); return html; });
  assert.deepEqual(asked, ["/design-sample/missing.png"], "media/ is never fetched from the Portal");
  assert.equal(out["design-sample/missing.png"], undefined, "an HTML answer is not a picture");
  assert.equal(out["media/0123456789abcdef.png"], undefined);
});

test("take your website with you: the two downloads on Settings > ARION > Publishing, saved under arion-api's own name", () => {
  const page = fs.readFileSync(new URL("../src/arion/pages/settings/PublishingSettings.tsx", import.meta.url), "utf8");
  assert.match(page, /title="Take your website with you"/);
  assert.match(page, /ops\.downloadSite\(activeSiteId\)/);
  assert.match(page, /ops\.exportWordPress\(activeSiteId\)/);
  assert.match(page, /'Download your site'/);
  assert.match(page, /'Export posts to WordPress'/);
  const api = fs.readFileSync(new URL("../src/arion/sites/siteOpsApi.ts", import.meta.url), "utf8");
  assert.match(api, /downloadSite: \(siteId: string, env: PublishEnv = 'production'\) => download\(`\$\{site\(siteId\)\}\/export\/site\.zip\?env=\$\{env\}`\)/);
  assert.match(api, /exportWordPress: \(siteId: string\) => download\(`\$\{site\(siteId\)\}\/export\/wordpress\.xml`\)/);
  assert.match(api, /const name = \/filename="\(\[\^"\]\+\)"\/\.exec\(res\.headers\.get\('content-disposition'\)/);
});
