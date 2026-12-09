// Codex phone r11 (9 Dec 2026): the site list is shown as tappable rows at 640px and below, in Posts and in New post.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 siteTypeWords: WordPress or Website Studio", async () => {
  const m = await import("../src/arion/sites/PostsSitePicker.tsx");
  assert.equal(m.siteTypeWords({ platform: "wordpress" }), "WordPress");
  assert.equal(m.siteTypeWords({}), "WordPress");
  assert.notEqual(m.siteTypeWords({ platform: "static" }), "WordPress");
  assert.equal(m.SITE_ROWS_MAX_PX, 640);
});

test("2 at 640px and below the picker is rows (one tap picks, current ticked); the Posts line has no Change step", () => {
  const p = src("src/arion/sites/PostsSitePicker.tsx");
  assert.match(p, /max-width: ' \+ SITE_ROWS_MAX_PX/);
  assert.match(p, /data-site-row=\{o\.siteId\}/);
  assert.match(p, /onClick=\{\(\) => setSelectedSiteId\(o\.siteId\)\}/);
  assert.match(p, /aria-pressed=\{on\}/);
  assert.match(p, /if \(rows\) return \(\s*<div data-testid="posts-site-line"[^>]*>\s*<PostsSitePicker testId="posts-site-picker" \/>/);
  assert.match(p, /<select value=\{activeSiteId/);
  assert.match(src("src/arion/sites/PostsHub.tsx"), /<PostsSitePicker testId="post-setup-site-picker" \/>/);
});
