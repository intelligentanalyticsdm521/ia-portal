// Codex phone r3 (9 Dec 2026): New post's words match the page, a phone finish path, Connect Google in the Traffic status.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bodyToHtml, defaultLandingId, newsletterBox } from "../src/arion/sites/newsletterPost.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const landings = [{ landingId: "N1", kind: "newsletter", name: "Newsletters" }, { landingId: "B1", kind: "blog", name: "Blog" }];

test("1 New post: a post starts on the Blog page, not the Newsletters page, unless that page was asked for", () => {
  assert.equal(defaultLandingId(landings, null), "B1");
  assert.equal(defaultLandingId(landings, "n1"), "N1");
  assert.equal(defaultLandingId([landings[0]], null), "N1");
  assert.equal(defaultLandingId([], null), "");
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /const first = defaultLandingId\(state\.landings, initialLanding\)/);
});

test("1 New post: a page called Blog that is the newsletter's page is named in the words", () => {
  const fp = { issue: null, number: 13, goes_out: null, schedule_mode: "manual", delivery: "both", web_category: "", web_tag: "", list: null, time_zone: null };
  const w = newsletterBox(fp, { name: "Blog", slug: "blog" });
  assert.equal(w.heading, "This post is Issue #13 of your newsletter");
  assert.match(w.lead, /goes on your Blog page \(\/blog\/\), which is set up as your newsletter's page/);
  assert.match(newsletterBox(fp).lead, /Newsletters page/);
  assert.match(src("src/arion/sites/NewsletterPostBox.tsx"), /newsletterBox\(box, landing\)/);
  assert.match(src("src/arion/sites/PostsHub.tsx"), /onSendTest=\{null\} landing=\{nl\}/);
});

test("1 New post: the newsletter box says it is the Newsletters page, and a hint points to the Blog page", () => {
  const n = src("src/arion/sites/newsletterPost.ts");
  assert.match(n, /This post is on your Newsletters page, where each post is one issue of your newsletter/);
  assert.doesNotMatch(n, /Posts on this page are your newsletter/);
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /data-testid="post-setup-blog-hint"/);
  assert.match(s, /make it a blog post instead, pick your Blog page/);
});

test("2 phone New post: title, short body, Save draft (no template step), Or ask IDA to draft it", () => {
  assert.equal(bodyToHtml("Hello <b>there</b>\n\nSecond & last\nline"), "<p>Hello &lt;b&gt;there&lt;/b&gt;</p><p>Second &amp; last<br>line</p>");
  assert.equal(bodyToHtml("  "), "");
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /data-testid="post-setup-body"/);
  assert.match(s, /data-testid="post-setup-save-draft"[^\n]*make\(null, f\.body\)/);
  assert.match(s, /phoneBody != null \? bodyToHtml\(phoneBody\) : ''/);
  assert.match(s, /if \(phoneBody == null\) \{\s+const base/);
  assert.match(s, /onSaved=\{\(said\) => \{ setSetup\(false\)/);
  assert.match(s, /Or ask IDA to draft it/);
  assert.match(s, /type a title and a short body, then press Save draft/);
});

test("3 Traffic: Connect Google sits in the status block with what happens next", () => {
  const s = src("src/arion/analytics/AnalyticsNotConnected.tsx");
  const status = s.slice(s.indexOf('data-testid="analytics-status"'), s.indexOf('data-testid="analytics-connect-words"'));
  assert.match(status, /ANALYTICS_STATUS_WORDS/);
  assert.match(status, /data-testid="analytics-connect-google"/);
  assert.match(status, /Connect Google\s+<\/a>/);
  assert.match(status, /ANALYTICS_AFTER_WORDS/);
  assert.match(s, /Connect Google opens Connected Accounts\. Press Connect on the Google Analytics card/);
});

test("4 site speed: one precision for CLS (3 decimals) in the real-visitor line and the cards", () => {
  const s = src("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(s, /Number\(m\.p75\)\.toFixed\(3\)/);
  assert.doesNotMatch(s, /Number\(m\.p75\)\.toFixed\(2\)/);
  assert.match(s, /if \(metric === 'cls'\) return Number\(v\)\.toFixed\(3\)/);
});

test("5 site speed on a phone: status and home page size first, the long explanation behind More detail", () => {
  const s = src("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(s, /const phone = useIsPhone\(\)/);
  assert.match(s, /flexDirection: phone \? 'column' : 'row'/);
  assert.match(s, /<details data-testid="speed-more-detail">\s*<summary[^>]*>More detail<\/summary>\s*<div[^>]*>\{storyBand\.body\}/);
  // the page size follows the band directly
  assert.ok(s.indexOf("{storyBand.headline}") < s.indexOf("<HomePageSize") && s.indexOf("<HomePageSize") < s.indexOf("<RealVisitorVitals siteId"));
});
