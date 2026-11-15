// 12 Nov 2026 (main session's click on 5173): the "Create your blog page first" popup's words sat
// against its left edge. IadmModal's body has no padding of its own, so a size="confirm" popup pads
// its own words. The three ARION confirm popups are pinned here; removing the padding turns this red.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
test("the blog page popup pads its words", () => {
  // the popup's own paragraph (the one holding the limit === 0 words), not another <p> on the page
  assert.match(read("src/arion/sites/PostsHub.tsx"), /<p style=\{\{ fontSize: 14, margin: 0, padding: '16px 20px', lineHeight: 1\.6 \}\}>\s*\{limit === 0/);
});
test("the staging popups pad their words", () => {
  assert.match(read("src/arion/pages/website/WebsiteStaging.tsx"), /color: '#0B1C24', padding: '16px 20px' \}\}>/);
  assert.match(read("src/arion/sites/StagingControls.tsx"), /textAlign: 'left', padding: '16px 20px' \}\}>/);
});
