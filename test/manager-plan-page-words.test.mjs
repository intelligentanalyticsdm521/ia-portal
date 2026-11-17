// test/manager-plan-page-words.test.mjs - D-MANAGER-PAGE-WORDS (logged 17 Nov 2026, fixed on fix/mockup-parity-1117).
// The Growth plan page (src/pages/insights/ManagerPlanPage.tsx) against MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16
// section 3b:
//   1. "Not now" on a draft had no action. Now it puts the draft's buttons away for this visit with one line
//      (the draft waits for your OK here and on Needs you; nothing changed) and Decide now brings them back.
//      Nothing is sent: LUMEN has no "not now" route and the draft is unchanged.
//   2. "The same list is in Ask IDA > Needs you" named a list that does not show a manager's week yet. REMOVED
//      (not built): the line names only Home ("IDA, this morning", ManagerMorningLines, built).
//   3. Every draft was titled "Next quarter's plan", also a first draft for this quarter: now by its quarter.
//
// MUTATIONS (17 Nov 2026, each made once, this file red, restored):
//   M1 planCardTitle back to "Next quarter's plan" for every draft: 1 red
//   M2 Not now without its onClick: 1 red
//   M3 the Ask IDA words back on the page: 1 red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { planCardTitle, MANAGER_WORDS } from "../src/lib/managers.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const PAGE = read("src/pages/insights/ManagerPlanPage.tsx");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { GrowthPlanTab } from "./src/pages/insights/ManagerPlanPage.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const draft = (when) => ({ quarter: { label: when === "next" ? "Q1 2027" : "Q4 2026", when }, approved: null, versions: [], jobWords: {}, draft: { id: "d1", version: 1, status: "draft", when, runs: "Mon 4 Jan to Sun 4 Apr", lines: [] } });

test("a draft is titled by its quarter", () => {
  assert.equal(planCardTitle({ when: "next" }), "Next quarter's plan");
  assert.equal(planCardTitle({ when: "this" }), "This quarter's plan");
  assert.equal(planCardTitle({ when: "last" }), "Last quarter's plan");
  assert.equal(planCardTitle({ when: "other", quarterLabel: "Q2 2027" }), "The plan for Q2 2027");
  const next = ui.render(ui.GrowthPlanTab, { data: { plan: draft("next") }, busy: false, act: () => {}, talk: () => {} });
  assert.match(next, /Next quarter&#x27;s plan/);
  const now = ui.render(ui.GrowthPlanTab, { data: { plan: draft("this") }, busy: false, act: () => {}, talk: () => {} });
  assert.match(now, /This quarter&#x27;s plan/);
  assert.doesNotMatch(now, /Next quarter&#x27;s plan/, "a draft for this quarter is not next quarter's");
});

test("Not now does something: the draft waits, nothing is sent, Decide now brings the buttons back", () => {
  const html = ui.render(ui.GrowthPlanTab, { data: { plan: draft("next") }, busy: false, act: () => {}, talk: () => {} });
  assert.match(html, /data-action="not-now"/);
  assert.match(PAGE, /<Btn data="not-now" onClick=\{\(\) => setNotNowId\(p\.draft\.id\)\}>\{MANAGER_WORDS\.notNow\}<\/Btn>/);
  assert.match(PAGE, /actions=\{notNowId === p\.draft\.id\s*\? <div[^>]*data-not-now-note>\s*<span[^>]*>\{MANAGER_WORDS\.notNowNote\}<\/span>\s*<Btn data="decide-now" onClick=\{\(\) => setNotNowId\(null\)\}>/);
  assert.equal(MANAGER_WORDS.notNowNote, "Not now: the draft stays as it is and waits for your OK here and on Needs you. Nothing was changed.");
  assert.doesNotMatch(MANAGER_WORDS.notNowNote, /[–—]/);
});

test("the page no longer says the list is in Ask IDA > Needs you; it names Home", () => {
  assert.doesNotMatch(PAGE, /Ask IDA &gt; Needs you|Ask IDA > Needs you/);
  assert.match(PAGE, /\{MANAGER_WORDS\.alsoOnHome\} <Link to="\/app"/);
  const howto = read("src/help/howto/manager-howto.ts");
  assert.doesNotMatch(howto, /in Ask IDA's Needs you list/);
  assert.match(howto, /Not now leaves the draft as it is/);
});
