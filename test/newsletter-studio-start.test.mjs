// test/newsletter-studio-start.test.mjs — Newsletter Studio, 27 Oct 2026
// (Brandon's walk of SPARK -> Outreach -> Newsletter Studio before the October send).
//
//   D-NEWSLETTER-START-SCREEN          "New issue" opens the start screen EVERY time;
//                                      a browser draft is only a "Continue your draft" choice.
//   D-NEWSLETTER-EXIT-ASKS-TO-SAVE     Back with unsaved changes: Save as draft / Exit
//                                      without saving / Keep editing; the draft goes to the account.
//   D-NEWSLETTER-REAL-BUSINESS-DATA    the business's own name, website, address in the issue and preview.
//   D-NEWSLETTER-PAST-ISSUE-AND-TEMPLATE  a past issue or a template opens as the NEXT issue.
//   D-NEWSLETTER-SVG-LOGO              an SVG logo is swapped for LUMEN's PNG before an email uses it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { businessSample, missingNotice, withBusiness, asNextIssue, isSvgLogo, DRAFT_SOURCE } from "../src/design/email/newsletterStart.ts";
import { builderStart } from "../src/design/studioOpen.ts";
import { newsletterStarter } from "../src/design/email/samples.ts";
import { fillPreview } from "../src/design/email/mergeTags.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const IA = {
  business_name: "Intelligent Analytics", website: "https://intelligentanalyticsdm.com", phone: "(641) 555-0100",
  owner_name: "Brandon", address: "12 Main St, Marshalltown, IA, 50158", city: "Marshalltown",
  logo_url: "https://cdn.example/logo.svg", missing: [],
};
const hrefs = (v, out = []) => {
  if (Array.isArray(v)) v.forEach((x) => hrefs(x, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k === "href") out.push(x); else hrefs(x, out); }
  return out;
};

/* ── D-NEWSLETTER-REAL-BUSINESS-DATA ─────────────────────────────────────── */

test("the preview fills the sender's own tags with the business's real details, not the samples", () => {
  const s = businessSample(IA);
  assert.equal(fillPreview("{{my business name}} · {{address}} · {{website}}", s), "Intelligent Analytics · 12 Main St, Marshalltown, IA, 50158 · https://intelligentanalyticsdm.com");
  assert.doesNotMatch(fillPreview("{{address}} {{website}}", s), /Your Town|example\.com/);
  assert.deepEqual(businessSample(null), {});
});

test("a starter carries the business's name and website, never 'Your Business' or an empty link", () => {
  const raw = newsletterStarter("", 7, "Oct 29, 2026");
  assert.match(JSON.stringify(raw), /Your Business/, "the raw starter has the placeholder (so this test means something)");
  const site = withBusiness(raw, IA);
  const json = JSON.stringify(site);
  assert.doesNotMatch(json, /Your (Business|Company)/);
  assert.match(json, /Intelligent Analytics Newsletter/);
  const links = hrefs(site.pages);
  assert.ok(links.length >= 3, "the stories and the button have links");
  for (const h of links) assert.equal(h, "https://intelligentanalyticsdm.com");
  assert.equal(site.name, "Intelligent Analytics");
});

test("a missing Business Profile field is said in plain words, with where to add it", () => {
  assert.equal(missingNotice(IA), null);
  const said = missingNotice({ ...IA, missing: ["address", "logo_url"] });
  assert.match(said, /your mailing address and your logo/);
  assert.match(said, /Business Profile/);
});

/* ── D-NEWSLETTER-PAST-ISSUE-AND-TEMPLATE ────────────────────────────────── */

test("a past issue opens as the NEXT issue: number, masthead line and subject move on; the past one is untouched", () => {
  const past = newsletterStarter("Intelligent Analytics", 4, "Sep 24, 2026");
  const before = JSON.stringify(past);
  const next = asNextIssue(past, { issue: 5, dateLabel: "Oct 29, 2026", business: IA });
  assert.equal(JSON.stringify(past), before, "the past issue is a copy, never changed");
  const p = next.pages[0];
  assert.equal(p.email.issue, 5);
  assert.match(p.email.subject, /issue 5/);
  assert.equal(p.title, "Issue 5");
  assert.match(JSON.stringify(p.sections), /Issue #5 · Oct 29, 2026/);
  assert.doesNotMatch(JSON.stringify(p.sections), /Issue #4/);
});

/* ── D-NEWSLETTER-START-SCREEN ───────────────────────────────────────────── */

test("New issue opens the shared start screen, never a browser draft by itself", () => {
  // One Creative Studio (11 Nov 2026): NewsletterStart and its "Continue your
  // draft" choice are deleted; New issue opens Email Studio in its newsletter
  // config with nothing to open, so it shows the start screen every studio
  // opens on (a template, a past issue as the next one, or blank).
  const page = read("src/pages/spark/SparkNewsletterPage.tsx");
  assert.match(page, /if \(n === "new"\) \{ setStudio\(\{ issue: null, initial: null, stored: null, notice: null, post: null \}\); return; \}/);
  assert.match(page, /<EmailStudio\s+kind="newsletter"/);
  assert.match(page, /extraTemplates=\{pastIssueTemplates\}/, "a past issue is a start-screen template");
  assert.match(page, /prepare=\{\(d\) => asNextIssue\(d, \{ issue: nextIssue, dateLabel: todayLabel, business \}\)\}/, "and opens as the next issue");
  assert.doesNotMatch(page, /<NewsletterStart\b/);
  assert.ok(!fs.existsSync(path.join(ROOT, "src/design/ui/NewsletterStart.tsx")), "replace means delete");
  const studio = read("src/design/ui/EmailStudio.tsx");
  assert.doesNotMatch(studio, /restoreSaved/);
  assert.match(studio, /startTemplates: StudioTemplate\[\] \| null = initial \? null :/);
  // The rule (design/studioOpen.ts builderStart): a builder not on the account never opens what this browser holds.
  const held = newsletterStarter("Intelligent Analytics", 5, "");
  assert.equal(builderStart({ account: false, saved: held, initial: null }).site, null);
  assert.equal(builderStart({ account: false, saved: held, initial: null }).fromBrowser, false);
});

test("an issue opened and left untouched is not kept in the browser (so it is not offered again)", () => {
  const builder = read("src/design/ui/DesignBuilder.tsx");
  // (2 Nov 2026: a design on the account is kept in this browser only when the account does not answer.)
  assert.match(builder, /const keepInBrowser = ownCopy && !props\.account && \(!props\.onSaveDraft \|\| dirty\);/);
  assert.match(builder, /if \(!site \|\| !keepInBrowser\) return;/);
});

/* ── D-NEWSLETTER-EXIT-ASKS-TO-SAVE ──────────────────────────────────────── */

test("Back with unsaved changes asks: Save as draft / Exit without saving / Keep editing", () => {
  const builder = read("src/design/ui/DesignBuilder.tsx");
  assert.match(builder, /<Shell onClose=\{back\}/, "the Back button goes through the question");
  assert.match(builder, /if \(props\.onSaveDraft && dirty\) \{ setLeaving\(true\); return; \}/);
  for (const label of ["Save as draft", "Exit without saving", "Keep editing"]) assert.ok(builder.includes(`>${label}<`) || builder.includes(`"${label}"`), label);
  assert.match(builder, /const discard = \(\) => \{\s*try \{ localStorage\.removeItem\(props\.storageKey\);/, "Exit without saving drops the browser copy");
});

test("Save as draft stores the issue on the account as unfinished work, not only in the browser", () => {
  const page = read("src/pages/spark/SparkNewsletterPage.tsx");
  // 28 Oct 2026: Save draft keeps it a Draft, Publish approves it (the status rides with the save).
  assert.match(page, /content_source: status === "draft" \? DRAFT_SOURCE : "studio",\s*status,/);
  assert.match(page, /onSaveDraft=\{saveDraft\}/);
  assert.match(page, /onSaveTemplate=\{saveTemplate\}/);
  assert.match(page, /post\("\/api\/v1\/newsletters\/templates"/);
  assert.equal(DRAFT_SOURCE, "studio-draft", "the same word LUMEN refuses a send for");
});

/* ── D-NEWSLETTER-SVG-LOGO ───────────────────────────────────────────────── */

test("an SVG logo is recognised, and the email asks LUMEN (code) for its PNG", () => {
  assert.equal(isSvgLogo("https://x/logo.svg"), true);
  assert.equal(isSvgLogo("https://x/logo.svg?sv=2"), true);
  assert.equal(isSvgLogo("data:image/svg+xml;base64,AAA"), true);
  assert.equal(isSvgLogo("https://x/logo.png"), false);
  assert.equal(isSvgLogo(""), false);
  const studio = read("src/design/ui/EmailStudio.tsx");
  assert.match(studio, /lumen\.post<[^>]+>\("\/api\/v1\/email-studio\/logo-png"/);
  assert.match(studio, /kit=\{emailKit\}/);
});
