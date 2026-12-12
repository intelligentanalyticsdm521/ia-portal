// Codex phone r9 (9 Dec 2026): a post can be started for any site from the phone without visiting Overview first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 New post on a phone has a Site picker (the active site by default); the Posts list shows the site with Change", () => {
  const h = src("src/arion/sites/PostsHub.tsx");
  assert.match(h, /<PostsSitePicker testId="post-setup-site-picker" \/>/);
  assert.match(h, /\{phoneList && <PostsSiteLine domain=\{domain\} \/>\}/);
  assert.doesNotMatch(h, /Change it with the website picker at the top of the page/);
  const p = src("src/arion/sites/PostsSitePicker.tsx");
  assert.match(p, /value=\{activeSiteId \|\| ''\}/);
  assert.match(p, /onChange=\{\(e\) => setSelectedSiteId\(e\.target\.value\)\}/);
  assert.match(p, /pickerOptions\(sites, mainSiteId, activeSiteId, ''\)/);
  assert.match(p, /data-posts-site-change/);
  assert.match(p, /sites\.length < 2\) return null/);
  assert.match(src("src/help/howto/blog-page.ts"), /Site picker/);
});
