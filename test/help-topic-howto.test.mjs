// test/help-topic-howto.test.mjs - D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN (logged 17 Nov 2026, the walk rewrite
// agent; fixed on fix/mockup-parity-1117). Every Help topic carries its own How To (help/howto/<id>.ts
// `sections`), but Read it and Every How To opened the generated page of the section the topic sits in, so
// "When you reach a plan limit" opened Invoicing & Administration > Team and its words were shown nowhere
// (MOCKUP_PLAN_LIMITS_2026-11-16: "a How To 'When you reach a plan limit'"; also buy-add-ons, manager-howto).
//
//   1. Read it on every topic opens /app/help/<topic id>, never a generated /app/help/docs page
//   2. that address draws the topic's own How To: the title, the answer, every heading, paragraph and step
//   3. Every How To (/app/help, HowToIndex) and each section's guide list every topic's How To
//   4. a folded old id still opens its section's guide; an unknown id opens Help
//
// MUTATIONS (17 Nov 2026, each made once, this file red, restored):
//   M1 helpDocs.ts readRouteForTopic back to `docRouteForTopic(buildHelpTree(), topicId) || DOCS_ROUTE`: 3 red
//   M2 TopicHowTo.tsx drops `{s.steps.map(...)}`: 1 red (section 2)
//   M3 HowToIndex.tsx drops the topic list: 1 red (section 3)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { HELP_TOPICS, MERGED_TOPICS, howToRoute, topicAnswer } from "../src/help/topics.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";
import { DOC_BASE, DOCS_ROUTE, docRouteForTopic, readRouteForTopic, topicWalk } from "../src/help/helpDocs.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const TREE = buildHelpTree();

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { TopicHowTo } from "./src/pages/help/TopicHowTo.tsx";
      export { HowToIndex } from "./src/pages/help/HowToIndex.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const noop = () => {};

describe("1. Read it opens the topic's own How To, for every topic", () => {
  test(`every one of the ${HELP_TOPICS.length} topics: /app/help/<id>, never a generated section page`, () => {
    const bad = [];
    for (const t of HELP_TOPICS) {
      const to = readRouteForTopic(t.id);
      if (to !== howToRoute(t.id) || to.startsWith(DOC_BASE)) bad.push(`${t.id} -> ${to}`);
    }
    assert.deepEqual(bad, []);
  });
  test("the three the register names: plan limits, add-ons, the managers", () => {
    assert.equal(readRouteForTopic("plan-limits"), "/app/help/plan-limits");
    assert.equal(readRouteForTopic("buy-add-ons"), "/app/help/buy-add-ons");
    // The managers' How Tos (help/howto/manager-howto.ts): one per manager.
    for (const id of ["manage-growth", "manage-office", "manage-digital-presence"]) assert.equal(readRouteForTopic(id), `/app/help/${id}`, id);
    // Before the fix: plan limits opened Invoicing & Administration > Team's generated page.
    assert.notEqual(readRouteForTopic("plan-limits"), docRouteForTopic(TREE, "plan-limits"));
  });
  test("a folded old id reads its new topic; an unknown id opens Help", () => {
    for (const [old, to] of Object.entries(MERGED_TOPICS)) assert.equal(readRouteForTopic(old), howToRoute(to.topic), old);
    assert.equal(readRouteForTopic("no-such-topic"), DOCS_ROUTE);
  });
  test("Ask IDA's Read it is that link", () => {
    assert.match(read("src/components/argus/HelpAnswerParts.tsx"), /to=\{readRouteForTopic\(topic\.id\)\}/);
  });
});

describe("2. /app/help/<id> draws the topic's own How To", () => {
  test(`every topic: title, answer, every heading, paragraph and step (${HELP_TOPICS.length} topics)`, () => {
    const bad = [];
    for (const t of HELP_TOPICS) {
      const w = topicWalk(TREE, t.id);
      const html = ui.render(ui.TopicHowTo, { topic: t, walk: w ? { groupLabel: w.group.label, sectionLabel: w.section.label, route: w.route } : null, onTopic: noop });
      const want = [t.title, topicAnswer(t), ...t.sections.flatMap((s) => [s.heading, ...(s.text || []), ...(s.steps || [])])];
      for (const words of want) if (!html.includes(esc(words))) bad.push(`${t.id}: "${words.slice(0, 60)}"`);
      if (!html.includes(`data-howto-topic="${t.id}"`)) bad.push(`${t.id}: no page`);
      if (w && !html.includes(`href="${w.route}"`)) bad.push(`${t.id}: no link to its walkthrough section`);
    }
    assert.deepEqual(bad, []);
  });
  test("plan limits: the How To the mockup asked for, with its six parts", () => {
    const t = HELP_TOPICS.find((x) => x.id === "plan-limits");
    const html = ui.render(ui.TopicHowTo, { topic: t, walk: null, onTopic: noop });
    assert.match(html, /<h1[^>]*>When you reach a plan limit<\/h1>/);
    for (const h of ["Two messages, the same on every limit", "Social networks (ARION)", "Social posts a month (ARION Free)", "Storage (ARION)", "Users (OLIVER)", "Contacts and emails (SPARK)"]) assert.ok(html.includes(`data-howto-section="${esc(h)}"`), h);
  });
  test("the page keeps Tour and Self Guided (the topic's own launches) and Open <page>", () => {
    const t = HELP_TOPICS.find((x) => x.id === "plan-limits");
    const calls = [];
    const html = ui.render(ui.TopicHowTo, { topic: t, walk: null, onTopic: (id, mode) => calls.push([id, mode]) });
    assert.ok(html.includes("data-howto-tour") && html.includes("data-howto-self"));
    assert.ok(html.includes(`href="${t.open.route}"`));
  });
  test("HowToPage: a real topic draws TopicHowTo; a folded id keeps its section; else Help", () => {
    const page = read("src/pages/help/HowToPage.tsx");
    assert.match(page, /MERGED_TOPICS\[topicId\]\) return <Navigate to=\{docRouteForTopic\(tree, topicId\) \|\| DOCS_ROUTE\} replace \/>/);
    assert.match(page, /<TopicHowTo topic=\{topic\}/);
    assert.match(page, /if \(!topic\) return <Navigate to=\{DOCS_ROUTE\} replace \/>/);
  });
});

describe("3. Every How To lists every topic's How To", () => {
  test("the Help page's list (HowToIndex) links every topic once", () => {
    const html = ui.render(ui.HowToIndex, { tree: TREE });
    const bad = HELP_TOPICS.filter((t) => (html.match(new RegExp(`href="${howToRoute(t.id)}"`, "g")) || []).length !== 1).map((t) => t.id);
    assert.deepEqual(bad, []);
  });
  test("each section's guide lists its topics' How Tos", () => {
    const doc = read("src/pages/help/DocumentationPage.tsx");
    assert.match(doc, /doc\.section\.howTos\.map\(\(t\) => \(\s*<Link key=\{t\.id\} to=\{howToRoute\(t\.id\)\}/);
  });
});
