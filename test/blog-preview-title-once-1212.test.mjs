// D-IDA-BLOG-PREVIEW-TITLE-TWICE (12 Dec 2026, production re-click as IA): Ask IDA > Documents > a blog first draft showed
// "Why a monthly numbers review helps ..." and then "Why a Monthly Numbers Review Helps ..." (the draft's own "# " heading,
// drawn as <h2>).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { articleDocument, oneHeadline, opensWithHeadline, blogBodyHtml, blogReadHtml } from "../src/lib/draftPreview.ts";

const heads = (s) => (s.match(/<h[12][\s>][\s\S]*?<\/h[12]>/g) || []);
const TOPIC = "Why a monthly numbers review helps a small service business plan ahead";
const MD = "# Why a Monthly Numbers Review Helps a Small Service Business Plan Ahead\n\nMost owners look at their numbers twice a year.\n\n## What a Monthly Review Catches\n\nA trend while it is small.";

test("the IA draft: the title and the draft's own headline are one headline, the draft's words kept", () => {
  const doc = articleDocument({ title: TOPIC, html: blogBodyHtml({ bodyHtml: null, body: MD }) });
  const h = heads(doc);
  assert.equal(h.length, 2, "one headline and the section heading");
  assert.match(h[0], /^<h1>Why a Monthly Numbers Review Helps a Small Service Business Plan Ahead<\/h1>$/);
  assert.match(h[1], /What a Monthly Review Catches/);
  assert.match(doc, /<\/h1><p>Most owners look/);
});

test("a subtitle counts as the same headline; a different opening section heading does not", () => {
  assert.equal(oneHeadline("Spaced practice", "<h2>Spaced Practice: What the Evidence Actually Shows</h2><p>x</p>").title, "Spaced Practice: What the Evidence Actually Shows");
  const other = oneHeadline("Spaced practice", "<h2>The short version</h2><p>x</p>");
  assert.equal(other.title, "Spaced practice");
  assert.match(other.html, /^<h2>The short version<\/h2>/);
  assert.equal(oneHeadline("Why now", "<h2>Why Now: Costs Change</h2><p>x</p>").title, "Why Now: Costs Change", "a short title with a subtitle is one headline (Gate E)");
  assert.equal(oneHeadline("Tips", "<h2>Tips and tricks</h2>").title, "Tips", "a longer heading that only starts with the title is a different heading (Gate E)");
  assert.equal(oneHeadline("Monthly review: what it catches", "<h2>Monthly Review</h2><p>x</p>").title, "Monthly Review", "the title's own subtitle counts too");
});

test("a draft's own <h1> leads alone; no headline of its own gets the row title, escaped", () => {
  assert.equal(opensWithHeadline("<p></p>\n<h1 class=\"t\">Head</h1>"), true);
  assert.equal(heads(articleDocument({ title: "Row title", html: "<h1>Own</h1><p>x</p>" })).length, 1);
  assert.match(articleDocument({ title: "A <b> & c", html: "<p>Words.</p>" }), /<h1>A &lt;b&gt; &amp; c<\/h1><p>Words\.<\/p>/);
  assert.equal(heads(articleDocument({ title: "T", html: "<p>Intro</p><h1>Late</h1>" })).length, 2, "a later h1 is not the headline");
});

test("production re-click: a plan topic over a draft that wrote its own different headline shows the draft's headline once", () => {
  const md = "# Weekly Invoice Checks, Steady Cash\n\nFriday morning. A pile of invoices sits in a folder.\n\n## Why Open Invoices Pile Up\n\nIt happens.";
  const doc = articleDocument({ title: "How a short weekly look at open invoices keeps cash steady for a small service business", html: blogReadHtml({ bodyHtml: null, body: md }) });
  const h = heads(doc);
  assert.equal(h.length, 2, "one headline and the section heading");
  assert.equal(h[0], "<h1>Weekly Invoice Checks, Steady Cash</h1>");
  assert.match(h[1], /^<h2>Why Open Invoices Pile Up<\/h2>$/);
  assert.doesNotMatch(doc, /How a short weekly look/);
});

test("only a leading level-1 markdown line is a headline; the editor's body is never changed", () => {
  assert.match(blogReadHtml({ bodyHtml: null, body: "## Section\n\nx" }), /^<h2>Section<\/h2>/, "## is a section");
  assert.match(blogReadHtml({ bodyHtml: null, body: "Intro.\n\n# Late\n\nx" }), /^<p>Intro\.<\/p>\n<h2>Late<\/h2>/, "a later # is not the headline");
  assert.doesNotMatch(blogReadHtml({ bodyHtml: null, body: "    # code\n\n## Section\n\nx" }), /<h1>/, "an indented # is code, never a headline (Codex)");
  assert.match(blogReadHtml({ bodyHtml: null, body: "\n\n# Head\n\nx" }), /^<h1>Head<\/h1>/, "blank lines before the headline");
  assert.equal(blogReadHtml({ bodyHtml: "<h2>Saved</h2><p>x</p>", body: "# Other" }), "<h2>Saved</h2><p>x</p>", "a saved HTML body is read as it is");
  assert.match(blogBodyHtml({ bodyHtml: null, body: "# Head\n\nx" }), /^<h2>Head<\/h2>/, "blogBodyHtml (the editor's) is unchanged");
});

test("both blog previews read through blogReadHtml; the editor still seeds from blogBodyHtml", () => {
  const reader = readFileSync(new URL("../src/components/argus/knowledge/DraftReader.tsx", import.meta.url), "utf8");
  assert.match(reader, /articleDocument\(\{ title: view\.title \|\| item\.topic, html: blogReadHtml\(view\)/);
  const preview = readFileSync(new URL("../src/components/argus/team/DraftPreview.tsx", import.meta.url), "utf8");
  assert.match(preview, /articleDocument\(\{ title: view\.title, html: blogReadHtml\(view\)/);
  const editor = readFileSync(new URL("../src/components/argus/team/DraftEditor.tsx", import.meta.url), "utf8");
  assert.match(editor, /useState\(\(\) => blogBodyHtml\(view\)\)/);
});
