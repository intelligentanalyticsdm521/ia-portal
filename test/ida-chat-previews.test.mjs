// test/ida-chat-previews.test.mjs - D-IDA-NOT-A-REAL-CHAT piece 1 (20 Nov 2026): every written draft is shown IN Ask
// IDA's chat the way it will look, like an artifact in a Claude chat.
//
// Brandon, 20 Nov 2026: "I talk to you you have the agents work then I can preview in the chat even if it's built in the
// social hub" and "so I can't use my software because I can't view the fucking things in the god damn chat".
//   A  each draft's shape: blog post, reel, carousel, social post
//   B  numbered 1, 2, 3 in date order (so "approve 1, 3 and 5" can name them)
//   C  the preview's view: Needs you's article and cover for a blog post; Social Hub's MP4 for a reel, picture and
//      captions for a post; a carousel's slides from its words
//   D  only the weeks that hold the month's social drafts are read from Social Hub
//   E  the card lists DraftDocs, whose reader in the right pane draws the draft (rendered blog, social mockup per network with reel / slides), Approve all, and
//      a link to where it lives; the mockup plays the reel and swipes the slides
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePlanItem } from "../src/lib/agentKnowledge.ts";
import { readDraft } from "../src/lib/socialHub.ts";
import { carouselSlides } from "../src/lib/draftPreview.ts";
import { shapeOf, draftNumbers, mondaysOf, weeksToRead, viewForDraft, homeOf, approvableOf, draftStateWords, reelScreens } from "../src/lib/chatPreview.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const row = (id, over = {}) => normalizePlanItem({ id, role_key: "arion.social", content_type: "social_post", status: "drafted", topic: `Topic ${id}`, planned_at: "2027-02-10T15:00:00Z", output_id: `0000000${id}-0000-0000-0000-000000000000`, draft_status: "pending", draft_title: `Title ${id}`, draft_body: `Words ${id}`, channels: ["facebook", "instagram"], ...over });

test("A: shapes", () => {
  assert.equal(shapeOf({ role_key: "arion.blog", content_type: "blog_post" }), "blog");
  assert.equal(shapeOf({ role_key: "arion.blog", content_type: null }), "blog");
  assert.equal(shapeOf({ role_key: "arion.social", content_type: "social_reel" }), "reel");
  assert.equal(shapeOf({ role_key: "arion.social", content_type: "social_carousel" }), "carousel");
  assert.equal(shapeOf({ role_key: "arion.social", content_type: "social_post" }), "post");
  assert.equal(homeOf({ role_key: "arion.blog", content_type: "blog_post" }).label, "Open in Website Studio");
  assert.equal(homeOf({ role_key: "arion.social", content_type: "social_reel" }).href, "/app/services/my_brand_calendar?tab=drafts");
});

test("B: numbered in date order, ties keep the plan's order", () => {
  const a = row("1", { planned_at: "2027-02-20T15:00:00Z" });
  const b = row("2", { planned_at: "2027-02-03T15:00:00Z", role_key: "arion.blog", content_type: "blog_post" });
  const c = row("3", { planned_at: "2027-02-20T15:00:00Z" });
  assert.deepEqual(draftNumbers([a, b, c]).map((x) => [x.n, x.item.item_id]), [[1, "2"], [2, "1"], [3, "3"]]);
  assert.deepEqual(approvableOf([a, row("4", { draft_status: "approved" }), row("5", { output_id: null })]).map((x) => x.item_id), ["1"]);
  assert.equal(draftStateWords(row("6", { draft_status: "approved" })), "Approved: it goes out on its date");
  assert.equal(draftStateWords(row("7")), "Waiting for your yes");
});

test("C: the preview's view per shape", () => {
  // Blog: Needs you's article HTML and cover win over the plan's words.
  const blog = row("1", { role_key: "arion.blog", content_type: "blog_post", draft_body: "## Plain" });
  const v = viewForDraft(blog, { id: blog.output_id, detail: { title: "Real title", body_html: "<p>Article</p>", featured_image_url: "https://x.example/c.jpg", preview_path: "/arion/content-agent/output/1/preview" } }, null);
  assert.equal(v.title, "Real title"); assert.equal(v.bodyHtml, "<p>Article</p>"); assert.equal(v.imageUrl, "https://x.example/c.jpg");
  assert.equal(v.videoUrl ?? null, null);
  // Blog, nothing in Needs you (approved): the plan's own words, never empty.
  const v2 = viewForDraft(blog, null, null);
  assert.equal(v2.title, "Title 1"); assert.equal(v2.body, "## Plain");
  // Reel: Social Hub's MP4 and captions per network.
  const reel = row("2", { content_type: "social_reel" });
  const wk = readDraft({ output_id: reel.output_id, kind: "reel", video_url: "https://arion.example/public/content-image/x/s.mp4", captions: { instagram: "IG words", facebook: "FB words" }, channels: ["instagram", "facebook"], screens: ["One", "Two"] });
  const rv = viewForDraft(reel, null, wk);
  assert.equal(rv.videoUrl, "https://arion.example/public/content-image/x/s.mp4");
  assert.deepEqual(rv.captions, { instagram: "IG words", facebook: "FB words" });
  assert.deepEqual(rv.channels, ["instagram", "facebook"]);
  assert.deepEqual(reelScreens(wk), []);
  assert.deepEqual(reelScreens(readDraft({ kind: "reel", screens: ["One"] })), ["One"]);
  // Post: Social Hub's picture.
  const post = row("3");
  assert.equal(viewForDraft(post, null, readDraft({ output_id: post.output_id, image_url: "https://arion.example/p.jpg" })).imageUrl, "https://arion.example/p.jpg");
  // Carousel: slides from the words (H2 sections), as ARION lays them out.
  const car = row("4", { content_type: "social_carousel", draft_body: "Intro line\n\n## Slide one\nFirst words\n\n## Slide **two**\nSecond words" });
  assert.deepEqual(viewForDraft(car, null, null).slides, [{ heading: "Slide one", body: "First words" }, { heading: "Slide two", body: "Second words" }]);
  assert.deepEqual(carouselSlides("Just words", "A title"), [{ heading: "A title", body: "" }, { heading: "", body: "Just words" }]);
});

test("D: only the weeks that hold social drafts are read", () => {
  assert.deepEqual(mondaysOf("2027-02"), ["2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22"]);
  assert.deepEqual(mondaysOf("2026-12"), ["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"]);
  assert.deepEqual(weeksToRead("2027-02", [row("1", { planned_at: "2027-02-10T15:00:00Z" })]), ["2027-02-08"]);
  // A December row moved to 25 Nov: its own week is read (20 Nov click: the reel showed no video).
  assert.deepEqual(weeksToRead("2026-12", [row("1", { planned_at: "2026-11-25T16:00:00Z" })]), ["2026-11-23"]);
  // Late Sunday evening in Chicago is Monday in UTC: both weeks are read.
  assert.deepEqual(weeksToRead("2027-02", [row("1", { planned_at: "2027-02-15T03:00:00Z" })]), ["2027-02-08", "2027-02-15"]);
  assert.deepEqual(weeksToRead("2027-02", [row("1", { role_key: "arion.blog", content_type: "blog_post" })]), []);
});

test("E: the card draws the previews; the mockup plays the reel and swipes the slides", () => {
  const card = read("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(card, /<DraftDocs/);
  assert.match(card, /data-plan-approve-all/);
  assert.match(card, /team\.waiting\(\)/);
  assert.match(card, /api\.socialWeek\(w\)/);
  assert.doesNotMatch(card, /function DraftBox/);
  const pv = read("src/components/argus/knowledge/DraftReader.tsx");
  assert.match(pv, /<DraftPreview kind=\{previewKindOf\(item\)\}/);
  assert.match(pv, /data-chat-preview-home/);
  assert.match(read("src/components/ida/ChatPane.tsx"), /"data-draft-number": doc\.n/, "the number the owner says is on the document card");
  const dp = read("src/components/argus/team/DraftPreview.tsx");
  assert.match(dp, /<video src=\{url\} controls playsInline/);
  assert.match(dp, /snap-x snap-mandatory/);
  assert.match(dp, /if \(view\.videoUrl\) return <Reel/);
});
