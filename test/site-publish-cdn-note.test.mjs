// test/site-publish-cdn-note.test.mjs - a failed CDN purge after Publish now (arion-api lib/sitePublish/cdnPurge.js)
// is shown as a note under the result, on the Publish bar and on Push to production. 16 Nov 2026.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/site-publish-cdn-note.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the result type carries the purge answer, and the Publish bar shows its note when there is one", () => {
  assert.match(read("src/arion/sites/siteOpsApi.ts"), /cdn\?: \{ status: 'purged' \| 'no_cdn' \| 'skipped' \| 'failed'; note: string \| null \} \| null;/);
  const bar = read("src/arion/sites/SitePublishBar.tsx");
  assert.match(bar, /\{result\?\.cdn\?\.note && <div role="status" data-testid="publish-cdn-note"[^>]*>\{result\.cdn\.note\}<\/div>\}/);
});

test("Push to production says it too", () => {
  assert.match(read("src/arion/sites/StagingControls.tsx"), /\$\{r\.cdn\?\.note \? ` \$\{r\.cdn\.note\}` : ''\}/);
});

// Studio search build B5 (MOCKUP_IA_SEO_PAGE_2026-11-15, approved 15 Nov 2026): what the search engines were told
// after Publish now (arion-api lib/sitePublish/searchNotice.js) is one line under the result, amber when something
// was not sent; Push to production says it too.
test("Publish now shows the search engine line; Push to production says it too", () => {
  assert.match(read("src/arion/sites/siteOpsApi.ts"), /search\?: \{ line: string; google: \{ status: string; note\?: string \}; bing: \{ status: string; note\?: string \}; indexNow: \{ status: string; count: number; note\?: string \} \} \| null;/);
  assert.match(read("src/arion/sites/SitePublishBar.tsx"), /\{result\?\.search\?\.line && <div role="status" data-testid="publish-search-note" style=\{\{ fontSize: 13, marginTop: 4, color: \/not sent\/i\.test\(result\.search\.line\) \? '#B45309' : '#475569' \}\}>\{result\.search\.line\}<\/div>\}/);
  assert.match(read("src/arion/sites/StagingControls.tsx"), /\$\{r\.search\?\.line \? ` \$\{r\.search\.line\}` : ''\}/);
});
