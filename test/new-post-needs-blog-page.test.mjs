// Brandon, walk 11 Nov 2026: "+New Posts - failed button doesn't open ... +New Posts with no landing page
// should trigger a popup that says create a landing page first." The button was disabled with a hover-only
// tooltip, so a click or a tap did nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
const btn = src.slice(src.indexOf('data-tour="posts-new"') - 200, src.indexOf('+ New post</button>'));

test("+ New post is never disabled; with no blog page it opens the popup", () => {
  assert.doesNotMatch(btn, /disabled=/, "a disabled button with a hover tooltip does nothing on a click");
  assert.match(btn, /landings\.length \? setSetup\(true\) : setNeedLanding\(true\)/);
});
test("the popup says create your blog page first and leads straight into making one (or to plans on a plan with none)", () => {
  assert.match(src, /title="Create your blog page first"/);
  assert.match(src, /setNeedLanding\(false\); setLandingModal\('new'\)/);
  assert.match(src, /limit === 0[\s\S]{0,80}See plans/);
});
