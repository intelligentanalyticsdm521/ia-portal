// test/scheduled-post-not-counted-published.test.mjs - D-SCHEDULED-POST-COUNTED-PUBLISHED (page-by-page
// pre-walk, third pass): Digital Presence > Website > Posts read "All (1) | Published (1) | Drafts (0)" and
// Website > Overview "1 published" while the only post was Scheduled for Dec 1.
// Fix: arion/sites/postCounts.ts counts a published-status post with a future date as Scheduled, never
// Published; the Published chip's list agrees; the Overview tile says "N scheduled".
// MUTATION-TESTED: isScheduledPost always false -> tests 1 and 2 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postCounts, isScheduledPost } from "../src/arion/sites/postCounts.ts";

const NOW = Date.parse("2026-11-26T12:00:00Z");
const scheduled = { status: "published", publishedAt: "2026-12-01T09:00:00Z" };
const live = { status: "published", publishedAt: "2026-11-01T09:00:00Z" };
const draft = { status: "draft", publishedAt: null };

test("the walked case: one post scheduled for Dec 1 is Scheduled, not Published", () => {
  assert.deepEqual(postCounts([scheduled], NOW), { all: 1, published: 0, scheduled: 1, drafts: 0, trash: 0 });
});
test("live, scheduled, draft and trashed posts each land in their own count", () => {
  const c = postCounts([live, scheduled, draft, { ...live, trashed: true }], NOW);
  assert.deepEqual(c, { all: 3, published: 1, scheduled: 1, drafts: 1, trash: 1 });
  assert.equal(isScheduledPost(draft, NOW), false);
});
test("Posts and the Overview tile both read the one rule", () => {
  const hub = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
  assert.match(hub, /return postCounts\(ps\)/);
  // RR-a2 (28 Nov 2026): one rule for every view (postsWords.ts postViewOf), Scheduled its own link.
  assert.match(hub, /filter\(\(p\) => postViewOf\(p, view\)/);
  const words = readFileSync(new URL("../src/arion/sites/postsWords.ts", import.meta.url), "utf8");
  assert.match(words, /if \(view === 'published'\) return p\.status === 'published' && !isScheduledPost\(p, now\);/);
  const ov = readFileSync(new URL("../src/arion/sites/StaticSiteOverview.tsx", import.meta.url), "utf8");
  assert.match(ov, /postCounts\(shown\)/);
  assert.doesNotMatch(ov, /shown\.filter\(\(p\) => p\.status === 'published'\)/);
});
