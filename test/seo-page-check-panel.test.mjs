// test/seo-page-check-panel.test.mjs — SEO -> Keywords -> "Check this page",
// the pure half (src/arion/pages/seo/seoPageCheck.ts) and how the page and the
// API client are wired to it.
//
// The report shape is the one arion-api's GET /arion/seo/keywords/page-check
// answers (arion-api lib/seoPageCheck.js buildPageCheck; its own test pins the
// server side). Pinned here: what the person may submit, the order of the
// checks, the words for each source (an absent source keeps its own line), our
// score labelled ours, the numbers' words, and the words on the panel.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PANEL_TITLE, PANEL_INTRO, BUTTON_WORDS, CHECKING_WORDS, STATUS_LOOK,
  defaultPageUrl, pageCheckInputError, rememberCheck, recallCheck, _forgetChecks, orderChecks, countsLine, scoreWords, sourceRows,
  secondsWords, realVisitorWords, positionWords, issueLook, pageFacts,
} from "../src/arion/pages/seo/seoPageCheck.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const FORBIDDEN = [/feed spend/i, /directory listing management/i, /se ?ranking/i, /rank ?math/i, /\btenant\b/i, /dataforseo/i, /lighthouse/i];

test("the page box starts on the site's home page", () => {
  assert.equal(defaultPageUrl("example.com"), "https://example.com/");
  assert.equal(defaultPageUrl("https://example.com/"), "https://example.com/");
  assert.equal(defaultPageUrl(null), "");
  assert.equal(defaultPageUrl("localhost:8084"), "http://localhost:8084/", "the dev stack's loopback site has no certificate");
  assert.equal(defaultPageUrl("localhost.example.com"), "https://localhost.example.com/", "only a real loopback name is plain http");
});

test("what was typed and the last report survive the page redrawing, per site", () => {
  _forgetChecks();
  assert.deepEqual(recallCheck("site-1", "example.com"), { url: "https://example.com/", keyword: "", report: null });
  const report = { url: "https://example.com/a/", keyword: "drains" };
  rememberCheck("site-1", { url: "/a", keyword: "drains", report });
  assert.deepEqual(recallCheck("site-1", "example.com"), { url: "/a", keyword: "drains", report });
  assert.deepEqual(recallCheck("site-2", "other.com"), { url: "https://other.com/", keyword: "", report: null }, "another site starts clean");
  rememberCheck(null, { url: "x", keyword: "y", report: null });
  assert.deepEqual(recallCheck(null, "example.com"), { url: "https://example.com/", keyword: "", report: null }, "no site, nothing kept");
  _forgetChecks();
});

test("what may be submitted: a page and a keyword of 2 to 120 characters", () => {
  assert.equal(pageCheckInputError("", "drains"), "Type the address of a page on this site.");
  assert.equal(pageCheckInputError("/services", " d "), "Type the keyword you want this page found for.");
  assert.equal(pageCheckInputError("/services", "a".repeat(121)), "Keep the keyword under 120 characters.");
  assert.equal(pageCheckInputError("/services", "  drain   cleaning "), null);
});

test("checks are drawn Fix first, then Improve, Good, Not checked, keeping the server's order inside each", () => {
  const checks = [
    { key: "a", status: "pass" }, { key: "b", status: "unknown" }, { key: "c", status: "fail" },
    { key: "d", status: "warn" }, { key: "e", status: "pass" }, { key: "f", status: "fail" },
  ];
  assert.deepEqual(orderChecks(checks).map((c) => c.key), ["c", "f", "d", "a", "e", "b"]);
  assert.deepEqual(orderChecks(null), []);
  assert.deepEqual(Object.fromEntries(Object.entries(STATUS_LOOK).map(([k, v]) => [k, v.word])), { fail: "Fix", warn: "Improve", pass: "Good", unknown: "Not checked" });
});

test("the counts line and our score, labelled ours", () => {
  assert.equal(countsLine({ fail: 2, warn: 3, pass: 8, unknown: 1 }), "2 to fix · 3 to improve · 8 good · 1 not checked");
  assert.equal(countsLine({ fail: 0, warn: 0, pass: 4, unknown: 0 }), "4 good");
  assert.equal(countsLine(null), "No checks ran.");
  assert.equal(scoreWords({ label: "Our score for this page", value: 77 }), "Our score for this page: 77 of 100");
  assert.equal(scoreWords({ label: "Our score for this page", value: null }), "Our score for this page: not enough could be checked to give one.");
});

test("every source keeps its own line; an absent source is shown as not read, never hidden", () => {
  const rows = sourceRows({
    website: { state: "ok", line: "Read from your website just now." },
    crawl: { state: "none", line: "Our crawler has not crawled this site yet, so the page as served was not checked." },
    speed: { state: "partial", line: "x" },
    searchConsole: { state: "missing", line: "Search Console is not connected for this site, so the searches this page shows up for were not read." },
  });
  assert.deepEqual(rows.map((r) => [r.label, r.read]), [["Your website", true], ["Our crawl", false], ["Speed test", true], ["Search Console", false]]);
  assert.match(rows[3].line, /not connected/);
  assert.deepEqual(sourceRows(null).map((r) => r.line), ["Not read.", "Not read.", "Not read.", "Not read."]);
});

test("numbers in words", () => {
  assert.equal(secondsWords(1830), "1.8 s");
  assert.equal(secondsWords(null), "—");
  assert.equal(realVisitorWords("FAST"), "Fast");
  assert.equal(realVisitorWords(null), "Not enough visitors to tell");
  assert.equal(positionWords(6.7), "6.7");
  assert.equal(positionWords(null), "—");
  assert.equal(issueLook("error").word, "Fix");
  assert.equal(issueLook("warning").word, "Improve");
  assert.equal(issueLook("notice").word, "Note");
});

test("the page facts show only what the website gave", () => {
  assert.deepEqual(pageFacts(null), []);
  const facts = pageFacts({ title: "Drains", description: null, focusKeywords: [], h1: 1, h2: 3, h3: 0, words: 1234 });
  assert.deepEqual(facts, [["Title", "Drains"], ["Focus keyword", "(none set)"], ["Headings", "1 main · 3 sub · 0 minor"], ["Words", "1,234"]]);
  assert.deepEqual(pageFacts({ title: null, description: "", focusKeywords: ["a", "b"], h1: null, h2: null, h3: null, words: null }),
    [["Title", "(none)"], ["Description", "(none)"], ["Focus keyword", "a, b"]]);
  // the title Google is served, when it differs, and alone when the website could not be read
  const page = { title: "Drains", description: null, focusKeywords: [], h1: null, h2: null, h3: null, words: null };
  assert.deepEqual(pageFacts(page, { title: "Drains | Example Co" })[1], ["Title as served", "Drains | Example Co"]);
  assert.equal(pageFacts(page, { title: "Drains" }).length, 2, "the same title is not shown twice");
  assert.deepEqual(pageFacts(null, { title: "Drains | Example Co" }), [["Title as served", "Drains | Example Co"]]);
  assert.deepEqual(pageFacts(null, null), []);
});

test("wiring: the Keywords page draws the panel (with and without tracked keywords) and the client asks the gated route with a long wait", () => {
  const page = read("src/arion/pages/seo/SeoKeywords.tsx");
  assert.match(page, /import \{ SeoPageCheckPanel \} from '\.\/SeoPageCheckPanel';/);
  assert.equal((page.match(/\{pageCheckPanel\}/g) || []).length, 2, "drawn on the page and on its no-tracking-yet card");
  assert.match(page, /arionApi\.getSeoPageCheck\(siteId, url, keyword\)/);
  const api = read("src/lib/arionApi.ts");
  assert.match(api, /path: `\/arion\/seo\/keywords\/page-check\?\$\{q\.toString\(\)\}`, timeoutMs: 90_000/);
  const ctx = read("src/arion/useArionContext.ts");
  assert.match(ctx, /async getSeoPageCheck\(siteId: string, url: string, keyword: string\)/);
});

test("the words on the panel: plain, no vendor names, no forbidden phrases", () => {
  // What a person can read: the files without their code comments.
  const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const panel = noComments(read("src/arion/pages/seo/SeoPageCheckPanel.tsx"));
  const pure = noComments(read("src/arion/pages/seo/seoPageCheck.ts"));
  for (const text of [panel, pure, PANEL_TITLE, PANEL_INTRO, BUTTON_WORDS, CHECKING_WORDS]) {
    for (const re of FORBIDDEN) assert.doesNotMatch(text, re);
  }
  assert.equal(PANEL_TITLE, "Check this page");
});

// Skeptic pass (16 Oct 2026). The Keywords page the panel sits on named the
// old rank vendor on four screens (the upsell, the not-set-up card, the
// research card and the tracked list); a person reads none of them now.
test("the Keywords page the panel sits on names no vendor on screen", () => {
  const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  const page = noComments(read("src/arion/pages/seo/SeoKeywords.tsx"));
  for (const re of FORBIDDEN) assert.doesNotMatch(page, re);
  assert.match(page, /Keyword tracking is not set up for this site yet\./);
});

// An answer that comes back after another site was picked is not drawn under it.
test("a check answer is drawn only for the site it was asked for", async () => {
  const { answerIsForShownSite } = await import("../src/arion/pages/seo/seoPageCheck.ts");
  assert.equal(answerIsForShownSite("site-1", "site-1"), true);
  assert.equal(answerIsForShownSite("site-1", "site-2"), false);
  assert.equal(answerIsForShownSite(null, null), false);
  const panel = read("src/arion/pages/seo/SeoPageCheckPanel.tsx");
  assert.equal((panel.match(/answerIsForShownSite\(forSite, shownSite\.current\)/g) || []).length, 2, "both the answer and the error are checked");
  assert.match(panel, /rememberCheck\(forSite, \{ url: askedUrl, keyword: askedKeyword, report: res\?\.data \|\| null \}\);\n\s*return;/);
});
