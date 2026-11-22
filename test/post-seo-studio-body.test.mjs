// D-POST-SEO-IGNORES-STUDIO-BODY (readiness audit, 22 Nov 2026, Summit on the review copy):
// Digital Presence > Website > Posts > + New post > "Getting your yard ready for winter" > Article
// template > typed 25 words in Website Studio > Save > Back > Details. The SEO check said "It has 0
// words", and the list's SEO badge scored 50: a post built in Website Studio keeps its words in
// arion.site_post.design_json and body_html stays empty, and the check read only body_html. Every
// Studio post (the default way to write one since 6 Nov) was scored on an empty body: words,
// subheadings, pictures without a description and links to the site's own pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postSeoFacts } from "../src/arion/sites/postSeo.ts";

const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const design = {
  sections: [{ id: "s1", width: "narrow", columns: [{ id: "s1-c1", widgets: [
    { id: "h", type: "heading", content: { text: "Why feed the lawn now" }, options: { tag: "h2" } },
    { id: "t", type: "text", content: { body: `<p>${words(320)} <a href="/services/">our services</a></p>` } },
    { id: "i", type: "image", content: { image: { src: "/media/a.jpg" } } },
  ] }] }],
};
const base = { title: "Getting your yard ready for winter", bodyHtml: "", slug: "getting-your-yard-ready-for-winter" };

test("a Website Studio post is checked on the words it was built with", () => {
  const f = postSeoFacts({ ...base, design });
  assert.ok(f.words >= 320, `words counted: ${f.words}`);
  assert.equal(f.subheadings, 1);
  assert.equal(f.images, 1);
  assert.equal(f.internalLinks, 1);
});

test("a words-editor post (no design) is checked as before", () => {
  const f = postSeoFacts({ ...base, bodyHtml: "<p>Five words in this body.</p>", design: null });
  assert.equal(f.words, 5);
});

test("a broken design never breaks the Posts page", () => {
  const f = postSeoFacts({ ...base, design: { sections: [{ nonsense: true }] } });
  assert.equal(typeof f.words, "number");
});

test("the Posts list badge and the post's Details both use it", () => {
  const s = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
  assert.ok(!/factsFromPost\(/.test(s), "PostsHub still scores the empty body_html");
  assert.match(s, /<SeoBadge seo=\{scoreSeo\(postSeoFacts\(p\)\)\} \/>/);
  assert.match(s, /scoreSeo\(postSeoFacts\(\{ \.\.\.f, slug: address, design: full\?\.design \?\? post\?\.design \?\? null \}\)\)/);
});
