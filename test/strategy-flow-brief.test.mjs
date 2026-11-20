// test/strategy-flow-brief.test.mjs - D-SBP-BRIEF-SILENT-FALLBACK in the Portal (Brandon's own Digital Brand interview on
// Intelligent Analytics, 20 Nov 2026: the writing pass came back empty and his 12 answers, pasted in order, were shown
// as "Your brief"). Only IDA's own words are a brief; a pass that did not write one is SAID, with Write my brief.
// RED FIRST: every test fails on 34b10eed (no BriefBlock, no briefWritten), passes with the fix.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { FLOW_WORDS, briefCanWrite, briefWritten } from "../src/lib/strategyFlow.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";

const ROOT = process.cwd();
const FLOW = readFileSync(path.join(ROOT, "src/components/ida/StrategyFlow.tsx"), "utf8");
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: [
      'import { createElement } from "react";',
      'import { renderToStaticMarkup } from "react-dom/server.browser";',
      'import { MemoryRouter } from "react-router-dom";',
      'export { BriefBlock } from "./src/components/ida/StrategyFlow.tsx";',
      "export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));",
    ].join("\n"),
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const DUMP = "What do you want more of from your digital presence? More quote requests\nDescribe your best customer in one sentence. Small offices";

test("IDA's own words are shown as Your brief", () => {
  const html = ui.render(ui.BriefBlock, { view: { brief: { text: "You want more quote requests from your website.", source: "ida", written: true, canWrite: false, words: null } }, busy: false, onWrite: () => {} });
  assert.match(html, /<b>Your brief:<\/b>/);
  assert.match(html, /You want more quote requests from your website\./);
  assert.doesNotMatch(html, /data-action="write-brief"/);
  assert.doesNotMatch(html, /data-flow-brief-missing/);
});

test("a pass that did not write one is never shown as the brief: it says so, with Write my brief", () => {
  const html = ui.render(ui.BriefBlock, { view: { brief: { text: null, source: "code", written: false, canWrite: true, words: "IDA couldn't write your brief just now. Your answers are saved." } }, busy: false, onWrite: () => {} });
  assert.match(html, /data-flow-brief-missing/);
  assert.match(html, /IDA couldn&#x27;t write your brief just now\. Your answers are saved\./);
  assert.match(html, /data-action="write-brief"[^>]*>Write my brief</);
  assert.doesNotMatch(html, /Your brief:/);
});

test("the answers list an older server answer still sends (source code) is not drawn either (deploy order)", () => {
  const old = { text: DUMP, source: "code" };
  assert.equal(briefWritten(old), false);
  assert.equal(briefCanWrite(old), true);
  const html = ui.render(ui.BriefBlock, { view: { brief: old }, busy: false, onWrite: () => {} });
  assert.doesNotMatch(html, /Describe your best customer|More quote requests/, "his answers pasted in order are not a brief");
  assert.match(html, /Write my brief/);
  assert.equal(briefWritten({ text: "IDA wrote this.", source: "ida" }), true);
  // Every question skipped: nothing to write, no button.
  const none = ui.render(ui.BriefBlock, { view: { brief: { text: null, source: "none", written: false, canWrite: false, words: "You skipped every question, so there is no brief: the plan is built from your numbers only." } }, busy: false, onWrite: () => {} });
  assert.match(none, /You skipped every question/);
  assert.doesNotMatch(none, /write-brief/);
  assert.equal(ui.render(ui.BriefBlock, { view: { brief: null }, busy: false, onWrite: () => {} }), "");
});

test("the card wires the press to LUMEN's own pass, and the How To says what to do", () => {
  assert.ok(FLOW.includes("<BriefBlock view={view} busy={busy} onWrite={() => void act(() => writeBriefAgain(api, view.piece, view.year))} />"));
  assert.ok(!FLOW.includes("{view.brief.text}"), "the brief's text is drawn only through BriefBlock");
  assert.equal(FLOW_WORDS.writeBrief, "Write my brief");
  const sbp = JSON.stringify(HELP_TOPICS.find((t) => t.id === "strategic-business-plan"));
  assert.match(sbp, /Write my brief/);
  assert.match(sbp, /IDA couldn't write your brief just now/);
});
