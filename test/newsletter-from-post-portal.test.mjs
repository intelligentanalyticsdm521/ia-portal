// test/newsletter-from-post-portal.test.mjs — Newsletter from a post (approved by
// Brandon 17 Nov 2026: "mockup for the newsletter from a post is approved"; his
// clarification: "I'd prefer the website studio and then it gets converted to a
// newsletter email friendly version"). A post on the Newsletters page is an
// issue: its email is made from the post by CODE (webFormat + finishEmail); the
// post's box, Save draft / Publish with the newsletter, and Newsletter Studio's
// + New post, From your Newsletters page, Refresh from the post, Open the post.
// MUTATION-TESTED (each broken on purpose, red, restored):
//   newsletterLandingOf accepts any landing kind          -> "only a Newsletter page's posts are issues"
//   postBodyHtml skips the public media address           -> "a Studio post's body becomes the email's HTML"
//   fromPostBody sends source_ref for a platform post     -> "what LUMEN is sent"
//   newsletterBox says the slot time for the website (a)  -> "the box: the mockup's words, the website line by question 3 (b)"
//   startingTerms overwrites the post's own terms         -> "a new post starts with Newsletter settings' Category and Tag"
//   the Details button keeps "Publish" on a Newsletters page -> "Save draft | Publish with the newsletter"
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  SERVER_PUBLISH, newsletterLandingOf, postBodyHtml, postHash, postUrl, buildPostEmail, fromPostBody, postInputOf,
  newsletterBox, startingTerms, publishedWords, savedWords, withLastingPictures, postAssetIds, readFromPost,
} from "../src/arion/sites/newsletterPost.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NEWS = { landingId: "AAAAAAAA-0000-4000-8000-000000000003", name: "Newsletters", slug: "intelligence-brief", kind: "newsletter", intro: null };
const BLOG = { landingId: "aaaaaaaa-0000-4000-8000-000000000001", name: "Articles", slug: "articles", kind: "blog", intro: null };
const BASE = "https://api.example/public/site-media/S1";
const studioPost = {
  postId: "9318c245-3221-48a7-83ee-2a54fe0c4886", landingId: NEWS.landingId, title: "The Intelligence Brief: November 2026 | Issue 008",
  slug: "intelligence-brief-november-2026-issue-008", excerpt: "What changed for local search this month.", bodyHtml: "", image: { src: "/media/cover.png", alt: "Cover" },
  status: "draft", publishedAt: null, authorName: null, seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform",
  trashed: false, updatedAt: "", termIds: ["t1", "t2"],
  design: { sections: [{ id: "s1", columns: [{ id: "s1c", widgets: [
    { id: "h", type: "heading", content: { text: "Local search in November" }, options: { level: "h2" } },
    { id: "t", type: "text", content: { body: "<p>Google changed how <a href=\"/articles/maps/\">Maps</a> ranks a business.</p>" } },
    { id: "i", type: "image", content: { image: { src: "/media/chart.png", alt: "A chart" } } },
    { id: "a", type: "image", content: { image: { src: "https://signed.example/x?sig=1", alt: "From the library", assetId: "ABCDEF00-0000-0000-0000-000000000001" } } },
    { id: "f", type: "form", content: {} },
  ] }] }] },
};

test("only a Newsletter page's posts are issues (Blog and Portfolio never)", () => {
  assert.equal(newsletterLandingOf([BLOG, NEWS], NEWS.landingId.toLowerCase())?.slug, "intelligence-brief");
  assert.equal(newsletterLandingOf([BLOG, NEWS], BLOG.landingId), null);
  assert.equal(newsletterLandingOf([{ ...BLOG, kind: "portfolio" }], BLOG.landingId), null);
  assert.equal(newsletterLandingOf(null, NEWS.landingId), null);
});

test("a Studio post's body becomes the email's HTML: headings, words, pictures an inbox can load", () => {
  const html = postBodyHtml(studioPost, BASE, { "abcdef00-0000-0000-0000-000000000001": "https://api.example/api/v1/email-image/L" });
  assert.match(html, /<h2>Local search in November<\/h2>/);
  assert.match(html, /Google changed how/);
  assert.match(html, /src="https:\/\/api\.example\/public\/site-media\/S1\/media\/chart\.png"/, "a kept picture at the public media address");
  assert.match(html, /src="https:\/\/api\.example\/api\/v1\/email-image\/L"/, "a library picture at its lasting address, not the signed one");
  assert.doesNotMatch(html, /signed\.example/);
  assert.equal(postBodyHtml({ ...studioPost, design: null, bodyHtml: '<p>Words <img src="/media/a.png"></p>' }, BASE), `<p>Words <img src="${BASE}/media/a.png"></p>`, "the words editor's body as it is");
  assert.deepEqual(postAssetIds(studioPost), ["abcdef00-0000-0000-0000-000000000001"]);
  assert.equal(withLastingPictures({ src: "x", assetId: "AB" }, { ab: "y" }).src, "y");
});

test("the post's version: the same post, the same version; a changed word, a new one", () => {
  const a = postHash("T", "S", "<p>x</p>");
  assert.equal(a, postHash("T", "S", "<p>x</p>"));
  assert.notEqual(a, postHash("T", "S", "<p>y</p>"));
  assert.notEqual(a, postHash("T2", "S", "<p>x</p>"));
  assert.notEqual(a, postHash("T", "S2", "<p>x</p>"));
  assert.match(a, /^[0-9a-f]{8}$/);
  assert.equal(postUrl("intelligentanalyticsdm.com", "intelligence-brief", "issue-8"), "https://intelligentanalyticsdm.com/intelligence-brief/issue-8/");
  assert.equal(postUrl(null, "x", "y"), null);
});

test("the email is made from the post by code: email layout, absolute pictures and links, Read it on our website", async () => {
  const url = "https://intelligentanalyticsdm.com/intelligence-brief/intelligence-brief-november-2026-issue-008/";
  const html = postBodyHtml(studioPost, BASE);
  const f = await buildPostEmail({ post: studioPost, html, url, businessName: "Intelligent Analytics", issue: 8, kit: NEUTRAL_BRAND_KIT, mediaBase: BASE });
  assert.equal(f.subject, "The Intelligence Brief: November 2026 | Issue 008", "the subject is the post title (question 6)");
  assert.match(f.html, /<table/i, "laid out for email");
  assert.match(f.html, /Read it on our website/);
  assert.ok(f.html.includes(url), "the button links to the post");
  assert.match(f.html, /https:\/\/intelligentanalyticsdm\.com\/articles\/maps\//, "a link on the post gets its full address");
  assert.ok(f.html.includes(`${BASE}/media/chart.png`));
  assert.ok(f.html.includes(`${BASE}/media/cover.png`), "the post's picture leads the email");
  assert.doesNotMatch(f.html, /src="\/media\//, "no picture an inbox cannot load");
  assert.ok(f.text.includes("Local search in November"));
  assert.equal(f.document_json.pages[0].mode, "email", "it opens in Newsletter Studio to edit");
});

test("what LUMEN is sent: the post, its version, its status; live only when published; the import's WordPress id", () => {
  const email = { html: "<table>e</table>", text: "e", document_json: { pages: [] } };
  const b = fromPostBody({ siteId: "S1", post: studioPost, url: "https://x/y/", hash: "abc12345", email, live: true });
  assert.equal(b.site_post_id, studioPost.postId);
  assert.equal(b.status, "draft");
  assert.equal(b.live, false, "a draft is never live");
  assert.equal(b.source_ref, null);
  assert.equal(b.email.content_html, "<table>e</table>");
  const imported = fromPostBody({ siteId: "S1", post: { ...studioPost, status: "published", source: "wordpress", sourceRef: "4990" }, url: null, hash: "h", email, live: true });
  assert.equal(imported.source_ref, "4990", "IA's 001 to 007 find their issue");
  assert.equal(imported.status, "published");
  assert.equal(imported.live, true);
});

test("LUMEN's answer is read whole (created, followed, skipped beside data), through the client that keeps the envelope", () => {
  assert.deepEqual(readFromPost({ data: { id: 9, issue_number: 8 }, created: true, followed: false, skipped: null }), { row: { id: 9, issue_number: 8 }, created: true, followed: false, skipped: null });
  assert.deepEqual(readFromPost({ data: { id: 7, issue_number: 7 }, skipped: "sent" }), { row: { id: 7, issue_number: 7 }, created: false, followed: true, skipped: "sent" });
  assert.deepEqual(readFromPost(null), { row: null, created: false, followed: true, skipped: null });
  const hook = read("src/arion/sites/useNewsletterPost.ts");
  assert.match(hook, /readFromPost\(await spark\.post\('\/api\/v1\/newsletters\/from-post'/, "useSparkApi keeps the envelope; useLumenApi would drop followed and skipped");
  assert.doesNotMatch(hook, /lumen\.(get|post)\([^)]*\/api\/v1\/newsletters\//, "no newsletter call on the unwrapping client");
});

test("Publish with the newsletter saves the post as it is, published, its categories and tags by name", () => {
  const terms = [{ termId: "T1", kind: "category", name: "The Intelligence Brief", slug: "x", description: null, posts: 1 }, { termId: "t2", kind: "tag", name: "newsletter", slug: "n", description: null, posts: 1 }];
  const i = postInputOf(studioPost, terms, "published", "2026-11-17T15:00:00Z");
  assert.deepEqual(i.categories, ["The Intelligence Brief"]);
  assert.deepEqual(i.tags, ["newsletter"]);
  assert.equal(i.status, "published");
  assert.equal(i.slug, studioPost.slug);
  assert.equal(i.landingId, NEWS.landingId);
});

const BOX = { issue: null, number: 8, goes_out: { web_at: "2026-11-26T14:00:00.000Z", email_at: "2026-11-26T14:30:00.000Z" }, schedule_mode: "monthly", delivery: "both", web_category: "The Intelligence Brief", web_tag: "newsletter", list: { id: 28, name: "Newsletter" }, time_zone: "America/Chicago" };

test("the box: the mockup's words, the website line by question 3 (b) until server publishing is built", () => {
  assert.equal(SERVER_PUBLISH, false, "question 3 (a) is not built");
  const w = newsletterBox(BOX);
  assert.equal(w.heading, "This post is Issue #8 of your newsletter");
  assert.equal(w.lead, "This post is on your Newsletters page, where each post is one issue of your newsletter. Newsletter Studio sends each one on your schedule.");
  assert.deepEqual(w.lines, ["Website: live as soon as you press Publish with the newsletter", "Email: Thu, Nov 26 at 8:30 AM to Newsletter (your email list)"]);
  assert.equal(w.note, null);
  assert.deepEqual(newsletterBox({ ...BOX, delivery: "email" }).lines, ["Email: Thu, Nov 26 at 8:30 AM to Newsletter (your email list)"]);
  assert.deepEqual(newsletterBox({ ...BOX, delivery: "website", issue: { id: 9, issue_number: 8, status: "published", published_at: "2026-11-17T15:00:00Z" } }).lines, ["Website: live on your website"]);
  assert.match(newsletterBox({ ...BOX, goes_out: null, schedule_mode: "none" }).lines[1], /when you press Send now in Newsletter Studio \(no schedule is set\)/);
  assert.match(newsletterBox({ ...BOX, issue: { id: 7, issue_number: 7, status: "sent", email_sent_at: "2026-10-29T13:30:00Z" } }).lines[0], /^Email: sent Thu, Oct 29\. A sent issue does not change when its post does\./);
  assert.match(newsletterBox({ ...BOX, issue: { id: 9, issue_number: 8, status: "published", email_edited_at: "x", post_changed: true } }).note, /The post changed after you edited the email: Refresh from the post there/);
  for (const s of [w.heading, w.lead, ...w.lines]) assert.doesNotMatch(s, /[–—]|tenant|credits/i);
});

test("a new post on the Newsletters page starts with Newsletter settings' Category and Tag; the post's own win", () => {
  assert.deepEqual(startingTerms(BOX, { categories: [], tags: [] }), { categories: ["The Intelligence Brief"], tags: ["newsletter"] });
  assert.deepEqual(startingTerms(BOX, { categories: ["Mine"], tags: ["mine"] }), { categories: ["Mine"], tags: ["mine"] });
  assert.deepEqual(startingTerms(null, { categories: [], tags: [] }), { categories: [], tags: [] });
});

test("the words after a save and after Publish with the newsletter", () => {
  assert.equal(publishedWords({ issue: 8, live: true, failed: null, box: BOX }), "Issue #8 is Published and your post is live on your website. The email goes Thu, Nov 26 at 8:30 AM to Newsletter.");
  assert.match(publishedWords({ issue: 8, live: false, failed: "ARION could not be reached. Try again.", box: BOX }), /Your website did not publish \(ARION could not be reached\. Try again\.\): press Publish now at the top of Digital Presence > Website > Posts/);
  assert.match(publishedWords({ issue: 8, live: false, failed: null, dated: "December 1, 9:00 AM", box: BOX }), /Your post is dated December 1, 9:00 AM, so it shows on your website at the first Publish after then\./);
  assert.match(publishedWords({ issue: 8, live: true, failed: null, box: BOX, followed: false }), /keeps the changes you made in Newsletter Studio/);
  assert.equal(savedWords({ issue: 8, status: "draft", followed: true }), "Saved. Issue #8 stays a Draft in Newsletter Studio, its email made from this post.");
  assert.match(savedWords({ issue: 8, status: "published", followed: false }), /Refresh from the post/);
  assert.match(savedWords({ issue: 7, status: "published", followed: false, skipped: "sent" }), /already sent/);
});

test("Website > Posts: the box in Set up the post and Details, Save draft | Publish with the newsletter, + New post from Newsletter Studio", () => {
  const hub = read("src/arion/sites/PostsHub.tsx");
  // RR-a2 (28 Nov 2026): the button's words are one rule (postsWords.ts publishLabel): a later date reads Schedule for its day.
  assert.match(hub, /publishLabel\(\{ newsletter: !!nl, editingPublished: f\.status === 'published' && !!post, publishedAt: f\.publishedAt \}\)/);
  assert.match(read("src/arion/sites/postsWords.ts"), /if \(o\.newsletter\) return 'Publish with the newsletter';/);
  assert.equal((hub.match(/<NewsletterPostBox /g) || []).length, 2, "Set up the post and Details");
  assert.match(hub, /params\.get\('newpost'\) !== 'newsletter'/);
  assert.match(hub, /setF\(\(x\) => \(\{ \.\.\.x, \.\.\.startingTerms\(b, x\) \}\)\)/);
  assert.match(hub, /npost\.publishWithNewsletter\(siteId, domain, saved, nl, state\.terms\)/);
  assert.match(hub, /Filled from Newsletter settings/);
});

test("Website Studio's top bar on a Newsletters post: Save draft (Save once published) | Publish with the newsletter", () => {
  const door = read("src/design/ui/DesignBuilderDoor.tsx");
  assert.match(door, /saveLabel: post\.status === "published" \? "Save" : "Save draft"/);
  // 9 Dec 2026 (pages draft/publish): a page or a header in production reads Save draft | Publish; a newsletter post keeps its own words.
  assert.match(door, /applyLabel=\{newsletter \? "Publish with the newsletter" : draftPublish \? "Publish" : undefined\}/);
  assert.match(door, /await save\(s, null, "save"\);/, "the body is saved before it is published");
  const b = read("src/design/ui/DesignBuilder.tsx");
  assert.match(b, /\{props\.saveLabel \?\? \(props\.onSaveDraft \? "Save draft" : "Save"\)\}/);
  assert.match(b, /if \(ok && props\.afterSave\)/);
  // 9 Dec 2026: a message can also be a note (Published, with its lines and Open it).
  assert.match(b, /if \(typeof ok === "string" \|\| isNote\(ok\)\) setMessage\(ok\)/);
});

test("Newsletter Studio: + New post, From your Newsletters page, Refresh from the post, Open the post; nothing dropped (Gate D)", () => {
  const p = read("src/pages/spark/SparkNewsletterPage.tsx");
  assert.match(p, /data-tour="newsletter-new-post"/);
  assert.match(p, /<Plus className="h-3\.5 w-3\.5" \/> New post/);
  assert.match(p, /From your Newsletters page/);
  assert.match(p, /The post changed after you edited the email\.\{" "\}/);
  assert.match(p, />Refresh from the post<\/button>/);
  assert.match(p, /<Globe className="h-3\.5 w-3\.5" \/> Open the post/);
  assert.match(p, /fromPostRow\(n\) \? "Open \(the email\)" : "Open"/);
  assert.match(p, /studio=post&id=/);
  for (const kept of ["Send me a test", "Send now", "Post to my website now", "Back to draft", "Delete", "<Plus className=\"h-3.5 w-3.5\" /> Website post", "<Plus className=\"h-3.5 w-3.5\" /> New issue", "Newsletter settings"]) assert.ok(p.includes(kept), kept);
  const pull = read("src/design/ui/NewsletterReformat.tsx");
  assert.match(pull, /studio\?: StudioPostSource \| null/, "+ Website post reads Website Studio posts too");
});

test("one publish: the Publish bar and Publish with the newsletter both compile through compileAndPublish", () => {
  assert.match(read("src/arion/sites/SitePublishBar.tsx"), /await compileAndPublishChecked\(ops, \{ siteId, env, site: prep\.site/);
  // 9 Dec 2026: the newsletter's publish sends the pages as they are live (planFor republish), never a draft.
  assert.match(read("src/arion/sites/useNewsletterPost.ts"), /return compileAndPublishChecked\(ops, \{ siteId, env: 'production', site: plan\.site, kit/);
});
