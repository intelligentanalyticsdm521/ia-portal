// test/draft-preview.test.mjs — every draft previews as it will look, and Edit
// opens its builder (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT 2026-10-27).
//
// Pins the pure half (src/lib/draftPreview.ts, src/design/email/fromDraft.ts,
// lib/team.ts approveBody): each network's cut-off, which caption a channel
// shows, which preview a row gets, the four widths, what each builder's Save
// sends, and that a row missing the new fields still draws. Plus a few source
// pins that the card, the chat and the Campaigns page are wired to them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  CUT_OFF, PREVIEW_DEVICES, arionEditPath, articleDocument, blogPatchBody, campaignToOpen, captionFor, chatPreviewKind,
  cutCaption, deviceScale, draftKindOf, draftKindOfRole, draftView, emailDocument, emailPatchBody, hashtagCount,
  htmlToPlain, markdownToHtml, mockupChannels, pictureRatio, plainCaption, previewAnswer, socialPatchBody,
} from "../src/lib/draftPreview.ts";
import { approveBody } from "../src/lib/team.ts";
import { emailDesignFromDraft } from "../src/design/email/fromDraft.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/* -- the "more" cut-offs ------------------------------------------------------------------------ */

test("Instagram folds at about 125 characters with '... more', on a word", () => {
  const long = "Fall is the best time to aerate your lawn before the first frost arrives and the ground hardens, so book now while spots are open this week.";
  assert.ok(long.length > 125);
  const c = cutCaption(long, "instagram");
  assert.equal(c.cut, true);
  assert.equal(c.more, "... more");
  assert.ok(c.shown.length <= 125);
  assert.ok(long.startsWith(c.shown));
  assert.ok(long[c.shown.length] === " ", "cut on a word boundary");
  assert.deepEqual(cutCaption("Short and sweet.", "instagram"), { shown: "Short and sweet.", cut: false, more: null });
});

test("Facebook folds at 480 characters or 5 lines, whichever first, with 'See more'", () => {
  const lines = "one\ntwo\nthree\nfour\nfive\nsix\nseven";
  const c = cutCaption(lines, "facebook");
  assert.equal(c.cut, true);
  assert.equal(c.shown, "one\ntwo\nthree\nfour\nfive");
  assert.equal(c.more, "See more");
  const words = "word ".repeat(120).trim();
  const w = cutCaption(words, "facebook");
  assert.equal(w.cut, true);
  assert.ok(w.shown.length <= 480);
  assert.equal(cutCaption("word ".repeat(90).trim(), "facebook").cut, false, "450 characters on one line fit");
});

test("LinkedIn folds at about 210 characters with '...see more'; other networks are not cut", () => {
  const t = "x".repeat(300);
  const c = cutCaption(t, "linkedin");
  assert.equal(c.shown.length, 210);
  assert.equal(c.more, "...see more");
  assert.equal(CUT_OFF.linkedin.chars, 210);
  assert.equal(cutCaption(t, "google").cut, false);
});

test("hashtags are counted, a link's #anchor and an HTML entity are not", () => {
  assert.equal(hashtagCount("Lawn day! #lawncare #FallCleanup #2026"), 3);
  assert.equal(hashtagCount("See https://x.com/page#top &#39;"), 0);
  assert.equal(hashtagCount(""), 0);
});

/* -- the caption each channel shows ------------------------------------------------------------- */

test("a channel shows its own caption, else the post's one body, with no markdown marks", () => {
  const view = { captions: { instagram: "IG words #a" }, body: "**Big** news, [see it](https://ex.com)" };
  assert.equal(captionFor(view, "instagram"), "IG words #a");
  assert.equal(captionFor(view, "facebook"), "Big news, see it https://ex.com");
  assert.equal(captionFor({ captions: null, body: null }, "linkedin"), "");
  assert.equal(plainCaption("## Heading\n*soft* word"), "Heading\nsoft word");
});

test("the picture: Instagram square; Facebook and LinkedIn the picture's shape, no wider than 1.91:1", () => {
  assert.equal(pictureRatio("instagram", 1600, 900), 1);
  assert.equal(pictureRatio("facebook", 3000, 1000), 1.91);
  assert.equal(pictureRatio("linkedin", 1200, 1200), 1);
  assert.equal(pictureRatio("facebook", 800, 2000), 0.8);
  assert.equal(pictureRatio("facebook", null, null), 1.91, "unknown size: the link shape");
});

test("mockups: one per channel the post goes to, else the three main ones", () => {
  assert.deepEqual(mockupChannels({ channels: ["instagram", "gbp"] }), ["instagram", "google"]);
  assert.deepEqual(mockupChannels({ channels: [] }), ["facebook", "instagram", "linkedin"]);
});

/* -- which preview a row gets ------------------------------------------------------------------- */

test("kind: the row's content type, then the fields only one kind carries, then its role; anything else is a reply", () => {
  assert.equal(draftKindOf({ source: "arion", detail: { content_type: "blog_post" } }), "blog");
  assert.equal(draftKindOf({ source: "arion", detail: { content_type: "social_carousel" } }), "social");
  assert.equal(draftKindOf({ source: "spark", agent: "campaign", detail: {}, decide: { approve: { path: "/api/v1/campaign-agent/queue/9/approve" } } }), "email");
  assert.equal(draftKindOf({ source: "arion", detail: { preview_path: "/arion/content-plan/output/1/preview" } }), "blog");
  assert.equal(draftKindOf({ source: "arion", detail: { captions: { facebook: "x" } } }), "social");
  // Today's rows (no content_type yet) read by their role.
  assert.equal(draftKindOf({ source: "arion", job_key: "arion.blog_posts", detail: { body: "# Hi" } }), "blog");
  assert.equal(draftKindOf({ source: "arion", job_key: "arion.social", detail: { body: "Hi" } }), "social");
  assert.equal(draftKindOf({ source: "arion", job_key: "arion.reviews", detail: { body: "Thanks!" } }), "reply");
  assert.equal(draftKindOf({ source: "spark", agent: "responder", job_key: "spark.inquiry_reply", detail: { body: "Hi" } }), "reply");
  assert.equal(draftKindOf({ source: "oliver", job_key: "oliver.outreach", detail: { body: "Hi" } }), "reply");
  assert.equal(draftKindOf({ source: "oliver", detail: null }), "reply");
});

test("the chat's draft card previews only a draft with the product's id and a role that has a builder", () => {
  assert.equal(draftKindOfRole("arion.social"), "social");
  assert.equal(draftKindOfRole("spark.bulk"), "email");
  assert.equal(chatPreviewKind({ refs: ["12"], role_key: "arion.blog" }), "blog");
  assert.equal(chatPreviewKind({ refs: [], role_key: "arion.blog" }), null, "no id: the words as before");
  assert.equal(chatPreviewKind({ refs: ["3"], role_key: "arion.reviews" }), null, "a reply has no builder");
  assert.equal(chatPreviewKind(null), null);
});

/* -- the four widths ---------------------------------------------------------------------------- */

test("a blog post is drawn at Extra wide 1920, Desktop 1280, Tablet 768 and Phone 390, shrunk to fit, never grown", () => {
  assert.deepEqual(PREVIEW_DEVICES.map((d) => [d.label, d.width]), [["Extra wide", 1920], ["Desktop", 1280], ["Tablet", 768], ["Phone", 390]]);
  assert.equal(deviceScale(640, 1280), 0.5);
  assert.equal(deviceScale(640, 390), 1);
  assert.equal(deviceScale(0, 1280), 1);
});

test("the preview route's answer: WordPress's link, else the page to draw ourselves with its words", () => {
  assert.deepEqual(previewAnswer({ ok: true, url: "https://site.com/?p=4&preview=true", expires_at: "2026-10-28T00:00:00Z" }),
    { kind: "url", url: "https://site.com/?p=4&preview=true", expiresAt: "2026-10-28T00:00:00Z" });
  assert.deepEqual(previewAnswer({ data: { ok: false, code: "plugin_update_needed", html: "<p>Hi</p>", words: "Update the plugin to see your theme." } }),
    { kind: "html", html: "<p>Hi</p>", words: "Update the plugin to see your theme.", code: "plugin_update_needed" });
  assert.equal(previewAnswer({ ok: true, url: "javascript:alert(1)" }).kind, "none", "only an https link is framed");
  assert.equal(previewAnswer(null).kind, "none");
});

test("the plain article style escapes the words and keeps a whole page as it is", () => {
  const html = markdownToHtml("## Title <b>\n\nA [link](https://a.com) and [bad](javascript:x)\n\n- one\n- two");
  assert.match(html, /<h2>Title &lt;b&gt;<\/h2>/);
  assert.match(html, /<a href="https:\/\/a\.com">link<\/a>/);
  assert.equal(/javascript:/.test(html), false);
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  const doc = articleDocument({ title: "Fall <care>", html: "<p>x</p>", imageUrl: "https://img/x.png" });
  assert.match(doc, /<h1>Fall &lt;care&gt;<\/h1>/);
  assert.match(doc, /class="hero" src="https:\/\/img\/x\.png"/);
  assert.equal(articleDocument({ html: "<html><body>own</body></html>" }), "<html><body>own</body></html>");
});

test("an email fragment gets a plain shell so the inbox views can treat it as one", () => {
  assert.match(emailDocument("<p>Hi</p>"), /^<!doctype html><html><head>.*<\/head><body/);
  assert.match(emailDocument("Line one\n\nLine two"), /<p>Line one<\/p><p>Line two<\/p>/);
  assert.equal(emailDocument("<html><head></head><body>x</body></html>"), "<html><head></head><body>x</body></html>");
  assert.equal(htmlToPlain("<p>Hi&nbsp;there</p><p>Bye</p>"), "Hi there\nBye");
});

/* -- a row missing the new fields still draws --------------------------------------------------- */

test("draftView: every new field is optional; addresses only on the product's own paths", () => {
  const old = draftView({ id: 7, detail: { subject: "Post title", body: "# Body" } });
  assert.equal(old.title, "Post title");
  assert.equal(old.body, "# Body");
  for (const k of ["bodyHtml", "captions", "imageUrl", "businessName", "previewPath", "preheader", "fromName", "editPath"]) assert.equal(old[k], null, k);
  assert.deepEqual(old.channels, []);
  const full = draftView({
    id: "9",
    detail: {
      title: "T", body_html: "<p>x</p>", captions: { Facebook: "fb", instagram: "", linkedin: "li" }, channels: ["facebook", "linkedin"],
      featured_image_url: "https://img/a.png", business_name: "Acme Lawn", preview_path: "/arion/content-plan/output/9/preview",
      subject: "S", preheader: "P", from_name: "Acme", edit_path: "/api/v1/campaign-agent/output/9", document_json: { schema: 1 },
    },
  });
  assert.deepEqual(full.captions, { facebook: "fb", linkedin: "li" });
  assert.equal(full.imageUrl, "https://img/a.png");
  assert.equal(full.previewPath, "/arion/content-plan/output/9/preview");
  assert.equal(full.editPath, "/api/v1/campaign-agent/output/9");
  assert.equal(draftView({ detail: { preview_path: "//evil.com/x" } }).previewPath, null);
  assert.equal(draftView({ detail: { edit_path: "/arion/x" } }).editPath, null, "a SPARK edit path must be SPARK's");
  assert.deepEqual(draftView({ detail: { captions: { instagram: "a" } } }).channels, ["instagram"], "channels from the captions when the row names none");
  assert.equal(draftView({ id: 1, detail: {}, plan: { featured_image_url: "https://img/p.png" } }).imageUrl, "https://img/p.png", "the plan's picture");
});

/* -- what each builder's Save sends ------------------------------------------------------------- */

test("the social composer's Save: the one body, and each channel's caption (a blank tab takes the body)", () => {
  assert.equal(arionEditPath("42"), "/arion/content-agent/output/42");
  assert.deepEqual(
    socialPatchBody({ body: "Body", perPlatform: { instagram: "IG #a", facebook: "  " }, channels: ["facebook", "instagram"] }),
    { body_markdown: "Body", captions: { facebook: "Body", instagram: "IG #a" } },
  );
});

test("the post editor's Save and Email Studio's Save, in each route's own names", () => {
  assert.deepEqual(blogPatchBody({ title: " Fall care ", bodyHtml: "<p>x</p>", metaDescription: " Short. " }),
    { title: "Fall care", body_html: "<p>x</p>", meta_description: "Short." });
  assert.deepEqual(emailPatchBody({ subject: " Hi ", preheader: " Pre ", html: "<p>h</p>", text: "h", document_json: { a: 1 } }),
    { subject_line: "Hi", preheader: "Pre", body_html: "<p>h</p>", body_text: "h", document_json: { a: 1 } });
});

test("Approve carries what a builder saved: ARION takes body_html and captions; SPARK the subject and HTML", () => {
  const blog = approveBody("arion", "/arion/content-agent/queue/1/approve", { edits: ["title", "body"] }, { title: "T", body_html: "<p>x</p>" });
  assert.deepEqual(blog, { title: "T", body_html: "<p>x</p>" });
  const social = approveBody("arion", "/arion/content-agent/queue/1/approve", { edits: ["body"], when: "schedule" },
    { body: "B", captions: { facebook: "F" } }, "2026-10-28T15:00:00.000Z");
  assert.deepEqual(social, { body_markdown: "B", captions: { facebook: "F" }, scheduled_for: "2026-10-28T15:00:00.000Z" });
  const email = approveBody("spark", "/api/v1/campaign-agent/queue/1/approve", { edits: ["subject", "body"] }, { subject: "S", body: "<p>h</p>" });
  assert.deepEqual(email, { subject_line: "S", body_html: "<p>h</p>" });
  // A route that does not take the body never gets the builder's fields.
  assert.deepEqual(approveBody("arion", "/arion/content-agent/queue/1/approve", { edits: ["title"] }, { body_html: "<p>x</p>", captions: {} }), {});
});

test("Email Studio opens the draft's own design, else its HTML read into blocks, with its subject and preview line", () => {
  const site = emailDesignFromDraft({ bodyHtml: "<h2>Fall deal</h2><p>Save 10% this week.</p>", subject: "Fall deal", preheader: "This week only" }, "Acme");
  const page = site.pages[0];
  assert.equal(page.email.subject, "Fall deal");
  assert.equal(page.email.preheader, "This week only");
  const main = page.sections.find((s) => s.id === "main");
  assert.deepEqual(main.columns[0].widgets.map((w) => w.type), ["heading", "text"]);
  assert.ok(page.sections.some((s) => s.id !== "main"), "the footer stays");
  const own = emailDesignFromDraft({ documentJson: site, subject: "New subject" }, "Acme");
  assert.equal(own.pages[0].email.subject, "New subject");
  assert.deepEqual(own.pages[0].sections, page.sections, "its own design, not re-read from HTML");
});

test("Campaigns opens the campaign an address names (?campaign=<id>&open=1)", () => {
  const p = (q) => new URLSearchParams(q);
  assert.equal(campaignToOpen(p("campaign=12&open=1")), 12);
  assert.equal(campaignToOpen(p("campaign=12")), 12);
  assert.equal(campaignToOpen(p("campaign=abc")), null);
  assert.equal(campaignToOpen(p("campaign=0")), null);
  assert.equal(campaignToOpen(p("")), null);
});

/* -- wiring (source pins) ----------------------------------------------------------------------- */

test("the Needs you card draws DraftPreview and opens DraftEditor; a reply keeps the text box", () => {
  const card = read("src/components/argus/team/NeedsYouCard.tsx");
  assert.match(card, /<DraftPreview/);
  assert.match(card, /<DraftEditor kind=\{draftKind\}/);
  assert.match(card, /draftKind !== "reply"/);
  assert.match(card, /onEditInBuilder=\{hasBuilder \? \(\) => setBuilding\(true\) : undefined\}/);
  const approval = read("src/components/agents/AgentApprovalCard.tsx");
  assert.match(approval, /if \(onEditInBuilder\) \{ onEditInBuilder\(\); return; \}/);
  assert.match(approval, /className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"/, "the text box stays for the kinds with no builder");
  const list = read("src/components/argus/team/NeedsYouList.tsx");
  assert.match(list, /onChanged=\{onRetry\}/);
});

test("the social composer's draft mode saves through the caller, never as a new Social Studio post", () => {
  const src = read("src/components/myBrand/SocialComposerModal.tsx");
  const draftBranch = src.slice(src.indexOf("if (draft) {\n      // Draft mode"), src.indexOf("const realAssetIds"));
  assert.match(draftBranch, /await draft\.onSave\(/);
  assert.equal(/social\/posts/.test(draftBranch), false);
  assert.match(src, /draft\s*\?\s*"Save the draft"/);
});

test("the chat's draft card and the Campaigns page are wired", () => {
  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.match(page, /preview=\{chatPreviewOf\(m\.draft\)\}/);
  const chat = read("src/components/argus/ChatDraftPreview.tsx");
  assert.match(chat, /Open in the builder/);
  const campaigns = read("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(campaigns, /const id = campaignToOpen\(params\);/);
  assert.match(campaigns, /setEditCampaignId\(id\);/);
});

test("no screen in this build says 'tenant'", () => {
  for (const f of ["src/components/argus/team/DraftPreview.tsx", "src/components/argus/team/DraftEditor.tsx", "src/components/argus/ChatDraftPreview.tsx"]) {
    const visible = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|import)/.test(l)).join("\n");
    assert.equal(/tenant/i.test(visible), false, f);
  }
});
