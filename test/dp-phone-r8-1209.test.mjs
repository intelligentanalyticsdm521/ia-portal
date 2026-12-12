// Codex phone r7 (9 Dec 2026): the phone finishes a post with the standard layout; Social channels lists each channel's posts this month; Calendar rows are one line and honest.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sectionsWithText } from "../src/arion/sites/phonePostLayout.ts";
import { channelPostsFrom, inThisMonth, postHref, postsOnChannel, postsWithNoNetwork } from "../src/lib/socialChannelPosts.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-09T12:00:00Z");

test("1 Standard post layout: the typed text goes into the Article start's text widget", () => {
  const start = [{ id: "s", columns: [{ id: "c", widgets: [{ id: "w", type: "text", content: { body: "<p>old</p>" } }] }] }];
  const out = sectionsWithText(start, "Hello there");
  assert.match(out[0].columns[0].widgets[0].content.body, /Hello there/);
  assert.match(start[0].columns[0].widgets[0].content.body, /old/); // the start is not changed
});

test("2 New post on a phone offers Use the standard post layout (on by default) and still names the computer as optional", () => {
  const p = src("src/arion/sites/PostsHub.tsx");
  assert.match(p, /Use the standard post layout/);
  assert.match(p, /useState\(true\)/);
  assert.match(p, /const useStandard = phoneBody != null && standardLayout/);
  assert.match(p, /webStudioTemplates\('post'/);
  assert.match(p, /savePostDesign\(siteId, String\(saved\.postId\), \{ sections \}\)/);
  assert.match(p, /Finishing the layout on a computer is optional/);
});

const rows = [
  { post_id: "a", body_default: "Mulch", status: "scheduled", scheduled_for: "2026-12-12T10:00:00Z", targets: [{ platform: "facebook" }] },
  { post_id: "b", body_default: "Old", status: "draft", created_at: "2026-11-19T10:00:00Z", targets: [{ platform: "facebook" }] },
  { post_id: "c", body_default: "None", status: "draft", created_at: "2026-12-02T10:00:00Z", targets: [] },
];
test("3 Channel posts: only this month, per channel, and no-network posts apart", () => {
  const ps = channelPostsFrom({ data: rows });
  assert.equal(inThisMonth("2026-11-19T10:00:00Z", NOW), false);
  assert.deepEqual(postsOnChannel(ps, "facebook", NOW).map((p) => p.id), ["a"]);
  assert.deepEqual(postsWithNoNetwork(ps, NOW).map((p) => p.id), ["c"]);
  assert.equal(postHref("a b"), "/app/services/my_brand_calendar?post=a%20b");
});

test("4 Social channels shows the rows on each card; the Hub opens ?post=", () => {
  const c = src("src/pages/myBrand/SocialChannelsPage.tsx");
  assert.match(c, /posts=\{postsOnChannel\(monthPosts, def\.key\)\}/);
  assert.match(c, /data-channel-post/);
  assert.match(c, /Posts this month \(/);
  const h = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(h, /hubParams\.get\("post"\)/);
  assert.match(h, /setOpenPost\(found\)/);
});

test("5 Calendar phone rows are one line (date, channel, title, status) and say Recent posts when older ones are listed", () => {
  const h = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(h, /\{shortDay\(p\)\}/);
  assert.match(h, /\{channelWords\(p\)\}/);
  assert.match(h, /Recent posts \(includes earlier months\)/);
  assert.match(h, /data-social-list-label/);
});
