// Codex phone r10 (9 Dec 2026): Website > Overview for a site whose plugin is silent still shows what IDA knows, within 3 s.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ownSummary, writePostPath, PLUGIN_SILENT_WORDS, PLUGIN_SLOW_MS } from "../src/arion/sites/OwnSiteData.tsx";
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 The summary line: post count (trash left out) and the blog landing page, or none yet", () => {
  assert.deepEqual(ownSummary(null), { posts: 0, blog: "none yet" });
  const s = ownSummary({ landings: [{ kind: "newsletter", name: "News" }, { kind: "blog", name: "Lawn Care Tips" }], posts: [{ trashed: false }, { trashed: true }, { trashed: false }] });
  assert.deepEqual(s, { posts: 2, blog: "Lawn Care Tips" });
  assert.equal(ownSummary({ landings: [], posts: [] }).blog, "none yet");
});

test("2 Write a post goes straight to New post for that site", () => {
  assert.equal(writePostPath("ABC-1"), "/app/services/arion_website_posts?siteId=ABC-1&newpost=blog");
  const h = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
  assert.match(h, /np !== 'newsletter' && np !== 'blog'/);
});

test("3 The plain line, shown after 3 s of waiting or when the plugin does not answer", () => {
  assert.equal(PLUGIN_SILENT_WORDS, "Your website's plugin isn't answering, so live page counts are missing; these are from IDA.");
  assert.equal(PLUGIN_SLOW_MS, 3000);
  const w = src("src/arion/pages/website/WebsiteOverview.tsx");
  assert.match(w, /<OwnSiteData siteId=\{activeSiteId\} trouble=\{pluginTrouble\} \/>/);
  assert.match(w, /<WordPressSiteOverview onTrouble=\{setPluginTrouble\} \/>/);
  assert.match(w, /return <>\{onTrouble && <PluginSlowReporter on=\{onTrouble\} \/>\}<Loading \/><\/>;/);
  assert.match(w, /\{!pluginConnected && onTrouble && <PluginSlowReporter on=\{onTrouble\} delayMs=\{0\} \/>\}/);
  const o = src("src/arion/sites/OwnSiteData.tsx");
  assert.match(o, /data-testid="own-write-post"/);
  assert.match(o, /data-testid="own-site-landings"/);
  assert.match(o, /\{phone && \(/);
});
