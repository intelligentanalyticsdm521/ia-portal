// test/arion-seo-check.test.mjs — the in-house SEO checker (piece 6;
// src/arion/sites/seoCheck.ts, PlatformPages.tsx): the facts from a compiled
// page and from a post, the score and its plain-word checks, the home page,
// the focus search, and the builder's effects speed cost on the Pages list.
import test from "node:test";
import assert from "node:assert/strict";
import { factsFromHtml, factsFromPost, scoreSeo } from "../src/arion/sites/seoCheck.ts";
import { checkPages } from "../src/arion/sites/pageChecks.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");

test("a compiled page: title, description, one main heading, words, pictures, links", () => {
  const html = `<html><head><title>Lawn care in Ankeny, Iowa | Summit Lawn</title><meta name="description" content="${"d".repeat(120)}"></head><body><main><h1>Lawn care</h1><h2>Mowing</h2><p>${words(320)}</p><img src="/a.png" alt="A lawn"><img src="/b.png" alt=""><img src="/c.png"><a href="/contact/">Contact</a><a href="https://x.example">x</a></main></body></html>`;
  const f = factsFromHtml(html, "/lawn-care/");
  assert.equal(f.title, "Lawn care in Ankeny, Iowa | Summit Lawn");
  assert.equal(f.h1, 1);
  assert.equal(f.subheadings, 1);
  assert.ok(f.words >= 320);
  assert.deepEqual([f.images, f.imagesWithoutAlt, f.internalLinks], [3, 1, 1]);
  assert.equal(f.slug, "lawn-care");
  const s = scoreSeo(f);
  assert.equal(s.checks[0].id, "alt", "the worst check first");
  assert.match(s.checks[0].words, /1 of 3 pictures have no alt text at all/);
  assert.ok(s.score >= 80 && s.score < 100);
});

test("the score falls with what is missing, in plain words; the home page is not marked down for its address", () => {
  const bare = scoreSeo(factsFromHtml("<html><head></head><body><p>Hi</p></body></html>", "/x/"));
  assert.equal(bare.grade, "poor");
  for (const id of ["title", "description", "h1", "words", "links"]) assert.equal(bare.checks.find((c) => c.id === id).ok, false, id);
  assert.match(bare.checks.find((c) => c.id === "h1").words, /one main heading/);
  const home = scoreSeo(factsFromHtml("<html><head><title>T</title></head><body><h1>H</h1></body></html>", "/"));
  assert.equal(home.checks.find((c) => c.id === "address").ok, true);
  const noindex = factsFromHtml('<html><head><meta name="robots" content="noindex"></head><body></body></html>', "/a/");
  assert.equal(scoreSeo(noindex).noindex, true);
});

test("a post: the focus search in the title, description, start and address; none chosen is a check of its own", () => {
  const post = { title: "Fall lawn care checklist for Iowa yards", seoDescription: `Our fall lawn care checklist: ${"x".repeat(60)}`, bodyHtml: `<p>Fall lawn care starts with leaves. ${words(310)}</p><h2>Rake</h2><a href="/contact/">Call</a>`, slug: "fall-lawn-care", focusKeyword: "Fall lawn care" };
  const s = scoreSeo(factsFromPost(post));
  for (const id of ["keyword-title", "keyword-description", "keyword-lead", "keyword-address"]) assert.equal(s.checks.find((c) => c.id === id).ok, true, id);
  assert.equal(s.score, 100);
  const none = scoreSeo(factsFromPost({ ...post, focusKeyword: "" }));
  assert.match(none.checks[0].words, /Choose the search this post should be found for/);
  const wrong = scoreSeo(factsFromPost({ ...post, focusKeyword: "snow removal" }));
  assert.equal(wrong.checks.find((c) => c.id === "keyword-title").ok, false);
  assert.equal(scoreSeo(factsFromPost({ ...post, bodyHtml: "<p>Short</p>" })).checks.find((c) => c.id === "words").words, "It has 1 words; IDA's guideline is 300 or more so the page can answer the question (Google has no preferred word count).");
});

test("the Pages list: every page of the design checked; an entrance effect on the first screen is a speed warning", () => {
  const site = iaSampleSite();
  const rows = checkPages(site, "https://example.org");
  assert.equal(rows.length, site.pages.length);
  assert.ok(rows.every((r) => r.seo.score >= 0 && r.seo.score <= 100));
  const slow = iaSampleSite();
  slow.pages[0].sections[0].style = { ...(slow.pages[0].sections[0].style || {}), animation: { name: "fade", duration: 900, delay: 300, trigger: "load" } };
  const r = checkPages(slow)[0];
  assert.equal(r.lcpMs, 1200);
  assert.ok(r.advice.some((a) => /hold the main content back 1200 ms/.test(a)));
});

test("alt: an empty alt (decorative picture) passes; only a missing alt attribute fails", () => {
  const f = (imgs) => factsFromHtml(`<html><head><title>t</title></head><body><main><h1>x</h1>${imgs}</main></body></html>`, "/x/");
  assert.equal(f('<img src="/a.png" alt="">').imagesWithoutAlt, 0, "empty alt is decorative, correct");
  assert.equal(f("<img src='/a.png' alt=''>").imagesWithoutAlt, 0, "single quotes");
  assert.equal(f('<img src="/a.png" alt="A lawn">').imagesWithoutAlt, 0);
  assert.equal(f('<img src="/a.png">').imagesWithoutAlt, 1, "missing alt fails");
  assert.equal(f('<img src="/a.png" data-alt="x">').imagesWithoutAlt, 1, "data-alt is not alt");
  const s = scoreSeo(f('<img src="/a.png" alt="">'));
  assert.equal(s.checks.find((c) => c.id === "alt").ok, true);
});
