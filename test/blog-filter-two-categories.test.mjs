// Brandon, 13 Nov 2026, in the editor: "if you only have 1 the all | xyz | abc goes away until you create two.
// That's fine ... but make sure it's noted that it only shows up with more than one category. Then we should
// probably just include some sample categories, right?"
import test from "node:test";
import assert from "node:assert/strict";
import { samplePosts, filterTabs, SAMPLE_CATEGORIES } from "../src/design/postsQuery.ts";
import { suggestFeature } from "../src/design/postsGuide.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";
import { readFileSync } from "node:fs";

const cats = (posts) => [...new Set(posts.flatMap((p) => p.categories))];

test("one category of the owner's: the preview tops up with sample categories, so the filter bar shows", () => {
  const posts = samplePosts(9, ["Lawn care"]);
  assert.deepEqual(cats(posts), ["Lawn care", "Tips", "News"]);
  assert.ok(filterTabs(posts, []).length >= 2, "the bar has tabs to draw");
});

test("no categories: the three sample ones; two or more of the owner's: only theirs", () => {
  assert.deepEqual(cats(samplePosts(9, [])), SAMPLE_CATEGORIES);
  assert.deepEqual(cats(samplePosts(9, ["Mowing", "Snow"])), ["Mowing", "Snow", "Tips"].slice(0, 3));
  assert.deepEqual(cats(samplePosts(12, ["A", "B", "C", "D"])), ["A", "B", "C", "D"]);
});

test("the two-category rule is said where the owner reads it: IDA's guide, the setting's help, the how-to", () => {
  const f = { business: "Summit Lawn", kind: "blog", postCount: 3, authors: 1, categories: ["Lawn care"], services: [] };
  const why = suggestFeature("filter", f, {}).why;
  assert.match(why, /only when you have two or more categories/);
  assert.match(why, /sample categories/);
  const withServices = suggestFeature("filter", { ...f, services: ["Mowing", "Snow"] }, {}).why;
  assert.match(withServices, /only when you have two or more categories/);
  assert.match(readFileSync(new URL("../src/help/howto/blog-page.ts", import.meta.url), "utf8"), /shows only when two or more categories have posts/);
  assert.match(readFileSync(new URL("../src/design/widgets/posts.ts", import.meta.url), "utf8"), /It shows only when two or more categories have posts; the preview uses sample categories until then\./);
  assert.ok(newPostsOptions);
});
