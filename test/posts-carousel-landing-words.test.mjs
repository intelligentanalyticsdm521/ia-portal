// test/posts-carousel-landing-words.test.mjs - pre-walk 26 Nov 2026: the Posts carousel's Cards box said
// "a website fills these from your posts" even on a landing page, which has no posts to fill from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postsCarouselCardsLabel } from "../src/design/widgets/offered.ts";

test("a website's Cards box says it fills from the posts; a landing page's does not", () => {
  assert.match(postsCarouselCardsLabel("website"), /fills these from your posts/);
  const l = postsCarouselCardsLabel("landing");
  assert.ok(!/website|fills|posts/i.test(l), l);
  assert.match(l, /^Cards/);
});
test("the builder uses it for the landing studio", () => {
  const src = readFileSync("src/design/ui/DesignBuilder.tsx", "utf8");
  assert.match(src, /postsCarouselCardsLabel\(props\.studio\)/);
});
