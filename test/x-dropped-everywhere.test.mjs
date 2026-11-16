// X (Twitter) is dropped (Brandon, 16 Nov 2026: "we can drop X ... I don't want to pay for API access").
// Nothing a customer reads or picks offers it: plan page and compare row, the ARION basics How To, Canvas Studio's
// sizes, the website builders' pickers, a blog post's share row. Code that only tolerates an old stored X
// (a connection, a post, a share button, a social-icon row) stays, so nothing already saved breaks.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CANVAS_SIZES } from "../src/design/canvasSizes.ts";
import { MODES } from "../src/design/modes.ts";
import { postCanvasSize } from "../src/design/postPicture.ts";
import { SHARE_NETWORKS, DEFAULT_SHARE_BUTTONS, chosenNetworks } from "../src/builder/widgets/families/f3-buttons-icons-panels/shareButtons.ts";
import { SOCIAL_NETWORKS } from "../src/builder/widgets/families/f3-buttons-icons-panels/socialIcons.ts";
import { SOCIAL_NETWORKS as ICON_NETWORKS } from "../src/builder/widgets/icons.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the plan page and the How Tos say LinkedIn, never X and LinkedIn", () => {
  for (const f of ["src/pages/arion/ArionUsagePage.tsx", "src/help/howto/arion-basics.ts", "src/journeys/content/arionPages.ts", "src/help/howto/creative-studio-posts.ts", "src/config/serviceCatalog.ts"]) {
    const t = read(f);
    assert.doesNotMatch(t, /X and LinkedIn|LinkedIn or X\b|adds X and|, X, TikTok|X post/, f);
  }
  assert.match(read("src/pages/arion/ArionUsagePage.tsx"), /LinkedIn, 90 days ahead/);
});

test("Canvas Studio offers no X size, and a post only for X opens at the square", () => {
  assert.ok(!CANVAS_SIZES.some((s) => s.id === "x" || /^X\b/.test(s.label)));
  assert.ok(!MODES.social.sizes.some((s) => s.name === "x"));
  assert.equal(postCanvasSize("post", new Set(["x"])).id, "square");
  assert.equal(postCanvasSize("post", new Set(["linkedin"])).id, "linkedin");
});

test("the builders' pickers do not offer X; a stored X row still draws and shares as X", () => {
  assert.ok(!SHARE_NETWORKS.some((n) => /x/i.test(n.value) && /twitter|^x/i.test(n.value + n.label)));
  assert.deepEqual(DEFAULT_SHARE_BUTTONS.map((r) => r.button), ["facebook", "linkedin"]);
  assert.ok(!SOCIAL_NETWORKS.some((n) => n.value === "x"));
  assert.ok(!ICON_NETWORKS.some((n) => n.value === "x"));
  assert.equal(chosenNetworks({ share_buttons: [{ button: "x-twitter" }] }).length, 1, "an old stored X share button still shares");
  assert.doesNotMatch(read("src/design/ui/SlotEditors.tsx"), /x-social/);
  assert.doesNotMatch(read("src/arion/build/buildForm.ts"), /x-social/);
});

test("a blog post's share row has no X link", () => {
  assert.doesNotMatch(read("src/arion/sites/postPages.ts"), /x-social|x\.com\/intent/);
});
