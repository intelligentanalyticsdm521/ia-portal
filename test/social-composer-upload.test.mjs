// 26 Oct 2026 — the post composer's Upload button was a stub: it showed a local
// preview and the file was filtered out of the post, so an uploaded picture
// never reached Facebook or Instagram. It now stores the picture in the Asset
// Library and attaches the real asset.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src = fs.readFileSync(new URL("../src/components/myBrand/SocialComposerModal.tsx", import.meta.url), "utf8");

test("Upload stores the picture and attaches the stored asset", () => {
  assert.match(src, /spark\.post\("\/api\/v1\/my-brand\/assets\/upload", \{ data, filename: file\.name \}\)/);
  assert.match(src, /asset_id: String\(up\.assetId\)/);
});

test("no placeholder id is made, so nothing is silently left out of the post", () => {
  assert.doesNotMatch(src, /asset_id: `local:/);
  assert.doesNotMatch(src, /startsWith\("local:"\)/);
});
