// test/sbp-17nov-answers.test.mjs - Brandon's answers of 17 Nov 2026 on the Wednesday approvals page, the Portal.
//
//   4  Financial Strategy: the page says the small-account rule in one plain line; the detailed report lists the
//      accounts under 5% of spending with their numbers and NO verdict, no praise, no recommendation.
//   5  Verdict words: On track / Keep an eye on / Needs attention (Watch and Focus are the focus setting only).
//   6  Choosing Focus while that manager is off shows the server's offer to switch it on; it asks, and only the
//      owner's click switches it (on Ask me first). No offer from the server (not a Business plan): nothing shows.
//   7  "What your jobs earn" leaves jobs with no service out of the ranking and of "Too few to judge"; the
//      "jobs with no service" line under it stays.
//   9  Skip in the plan chats: the How To says IDA keeps the list (the mechanism is LUMEN's).
//
// MUTATIONS (17 Nov 2026, each made once, this file red, restored): A1 VERDICT_WORDS.focus back to "Focus here";
// A2 rankingRows keeping the no-service row; A3 the small accounts table drawing a verdict pill; A4 the offer box
// drawn without an offer; A5 the offer's yes switching to Automatic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import {
  VERDICT_WORDS, STATUS_WORDS, FOCUS_WORDS, verdictPill, splitFindings, setPieceFocus, smallAccountRows, SMALL_WORDS, OFFER_WORDS, offerPatch,
} from "../src/lib/businessPlan.ts";
import { MANAGER_WORDS } from "../src/lib/managers.ts";
import { rankingRows, sureLine, worstType } from "../src/lib/profitPlan.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { FindingCard, StrategiesBox, SmallAccounts, ManagerOfferBox } from "./src/pages/ida/StrategicBusinessPlanPage.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const textOf = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

const F = (o) => ({ key: "k", piece: "stella", metric: "Rent spending", value: 9000, unit: "usd", period: "Q4 2026", movement: "flat", verdict: "watch", downstreamNote: null, fromPieces: [], words: "Rent spending: $9,000", evidence: null, ...o });

// -- item 5 ---------------------------------------------------------------------------------------------------
test("item 5 (A1): verdicts read On track / Keep an eye on / Needs attention; Watch and Focus stay the focus setting", () => {
  assert.deepEqual({ ...VERDICT_WORDS }, { doing_well: "On track", watch: "Keep an eye on", focus: "Needs attention" });
  assert.deepEqual({ ...STATUS_WORDS }, { on_track: "On track", watch: "Keep an eye on", focus: "Needs attention", not_started: "Not started" });
  assert.deepEqual({ ...FOCUS_WORDS }, { focus: "Focus", watch: "Watch", off: "Off" }, "the focus setting keeps its words");
  assert.equal(verdictPill(F({ verdict: "focus" })), "Needs attention");
  assert.equal(verdictPill(F({ verdict: "watch", downstreamNote: "x" })), "Keep an eye on, set by IDA");
  assert.equal(verdictPill(F({ verdict: "doing_well" })), "On track");
  // The product report's two columns, and Needs attention before Keep an eye on in the second.
  assert.equal(MANAGER_WORDS.doingWell, VERDICT_WORDS.doing_well);
  assert.equal(MANAGER_WORDS.focusHere, "Needs attention, or keep an eye on");
  const { well, focus } = splitFindings([F({ key: "a", verdict: "watch" }), F({ key: "b", verdict: "doing_well" }), F({ key: "c", verdict: "focus" })]);
  assert.deepEqual([well.map((f) => f.key), focus.map((f) => f.key)], [["b"], ["c", "a"]]);
  // Drawn: a finding's pill, a strategy's status pill beside its focus setting.
  assert.match(textOf(ui.render(ui.FindingCard, { f: F({ verdict: "focus" }) })), /Needs attention/);
  const card = textOf(ui.render(ui.StrategiesBox, { strategies: [{ piece: "arion", strategyName: "Digital Brand Strategy", managerName: "Digital Brand Manager", focus: "watch", status: "focus", goal: null, version: 1, quarter: "Q1 2027", path: "/app/services/x" }], findings: [] }));
  assert.match(card, /Needs attention/);
  assert.match(card, /Digital Brand Manager · Watch · Q1 2027/, "Watch here is the focus setting");
  // No screen, tour or How To of the plan and the strategy pages says a verdict the old way.
  for (const f of ["src/lib/businessPlan.ts", "src/lib/managers.ts", "src/pages/ida/StrategicBusinessPlanPage.tsx", "src/pages/insights/ManagerPlanPage.tsx", "src/help/howto/strategic-business-plan.ts", "src/help/howto/manager-howto.ts", "src/journeys/askIdaJourney.ts"]) {
    const src = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(src, /Focus here|Doing well, Watch|"Doing well"|On track, Watch/, f);
  }
  // 7 Dec 2026 (the plan as pills + seven tabs): the four strategy rows open the one plan screen; their stop for the
  // findings is Where you stand (journeys/content/planTabsContent.ts, one text for all four).
  for (const f of ["arionPages", "sparkPages", "oliverPages", "stellaPages"]) {
    // 8 Dec 2026: strategyRowContent is the plan screen's words while VITE_SBP_TABS is on (planTabsContent.ts).
    assert.match(read(`src/journeys/content/${f}.ts`), /_plan: strategyRowContent\("(arion|spark|oliver|stella)"\)/, `${f}: its strategy row uses the plan screen's words`);
  }
  const line = read("src/journeys/content/planTabsContent.ts").split("\n").find((l) => l.includes('title: "Where you stand"'));
  assert.match(line, /On track, Keep an eye on or Needs attention/, "the Where you stand tour stop");
});

// -- item 4 ---------------------------------------------------------------------------------------------------
const SMALL = {
  rule: "IDA comments on an expense account only when it is 5% or more of your spending for the quarter. Smaller accounts are listed below with their numbers and no comment.",
  sharePct: 5, period: "Q4 2026", before: "Q3 2026",
  accounts: [{ key: "6300", code: "6300", name: "Software", amount: 0, before: 300, budget: 300 }, { key: "6400", code: "6400", name: "Bank fees", amount: 440.4, before: 100, budget: null }],
};

test("item 4 (A3): the rule in one line, and the small accounts as plain numbers: no verdict, no praise, no advice", () => {
  assert.deepEqual(smallAccountRows(SMALL), [
    { key: "6300", name: "Software (6300)", amount: "$0", before: "$300", budget: "$300" },
    { key: "6400", name: "Bank fees (6400)", amount: "$440", before: "$100", budget: "No budget" },
  ]);
  assert.deepEqual(smallAccountRows(null), []);
  const html = ui.render(ui.SmallAccounts, { small: SMALL });
  const t = textOf(html);
  assert.match(html, /data-small-rule/);
  assert.ok(t.includes(SMALL.rule), "the server's rule, word for word");
  assert.match(html, /<details[^>]*data-small-accounts/);
  assert.match(t, new RegExp(SMALL_WORDS.open(2)));
  assert.match(t, /Account Q4 2026 Q3 2026 Budget for the quarter/);
  assert.match(t, /Software \(6300\) \$0 \$300 \$300/);
  assert.match(t, /Bank fees \(6400\) \$440 \$100 No budget/);
  assert.doesNotMatch(html, /data-verdict|data-verdict-pill/, "never a verdict on a small account");
  assert.doesNotMatch(t, /On track|Keep an eye on|Needs attention|Doing well|great|good job|well done|should|recommend|up \d|down \d|↑|↓/i, "nothing is said about them");
  // No small accounts: the rule alone (the page is still transparent about it); no rule at all: nothing.
  const none = ui.render(ui.SmallAccounts, { small: { ...SMALL, accounts: [] } });
  assert.match(none, /data-small-rule/);
  assert.doesNotMatch(none, /<details/);
  assert.equal(ui.render(ui.SmallAccounts, { small: null }), "");
  // The plan page: the rule's first sentence and where the list is (never 'listed below' with no list below).
  const onPlan = textOf(ui.render(ui.SmallAccounts, { small: SMALL, ruleOnly: true }));
  assert.equal(onPlan, "IDA comments on an expense account only when it is 5% or more of your spending for the quarter. Smaller accounts are listed with their numbers and no comment on your Financial Strategy's Report.");
  // Where it is drawn: the Financial Strategy's Report (from the run's own report), and the plan under its findings.
  const report = read("src/pages/insights/ManagerPlanPage.tsx");
  // (22 Nov 2026: on the Report's FULL view, A-OPS-STRATEGY-LAYOUT decision 6 A; the summary names it.)
  assert.match(report, /m\.kind === "stella" && <div id="report-small" className="scroll-mt-4"><SmallAccounts small=\{report\?\.smallAccounts \?\? null\} \/><\/div>/);
  assert.match(read("src/pages/ida/StrategicBusinessPlanPage.tsx"), /<SmallAccounts small=\{page\.smallAccounts \?\? null\} ruleOnly/);
});

// -- item 6 ---------------------------------------------------------------------------------------------------
const OFFER = {
  piece: "arion", role: "arion.manager", managerName: "Digital Brand Manager", strategyName: "Digital Brand Strategy",
  words: "Focus includes the Digital Brand Manager's weekly work, and the Digital Brand Manager is switched off. Switch it on? It starts on Ask me first, so nothing goes out without your yes.",
  yes: "Switch the Digital Brand Manager on", no: "Not now",
};

test("item 6 (A4, A5): the offer is the server's; it asks with two buttons; yes switches the manager on at Ask me first", async () => {
  const api = { put: async (p, b) => ({ focus: { arion: b.focus }, managerOffer: OFFER }) };
  const out = await setPieceFocus(api, "arion", "focus");
  assert.deepEqual(out.managerOffer, OFFER, "the answer's offer reaches the page");
  const html = ui.render(ui.ManagerOfferBox, { offer: OFFER, busy: false, refusal: null, onYes() {}, onNo() {} });
  const t = textOf(html);
  assert.ok(t.includes(OFFER.words));
  assert.match(html, /data-manager-offer="arion"/);
  assert.match(html, /<button[^>]*data-offer-yes[^>]*>Switch the Digital Brand Manager on<\/button>/);
  assert.match(html, /<button[^>]*data-offer-no[^>]*>Not now<\/button>/);
  assert.equal(ui.render(ui.ManagerOfferBox, { offer: null, busy: false, refusal: null, onYes() {}, onNo() {} }), "", "no offer from the server (not a Business plan, or already on): nothing is drawn");
  // A refusal from the switch is shown as it is, with the way to the manager's own page.
  const refused = textOf(ui.render(ui.ManagerOfferBox, { offer: OFFER, busy: false, refusal: "Needs the Business plan", onYes() {}, onNo() {} }));
  assert.match(refused, /Needs the Business plan/);
  assert.match(refused, new RegExp(OFFER_WORDS.openAgents(OFFER.managerName)));
  // Yes is the role's own write, on Ask me first (review), never Automatic.
  assert.deepEqual(offerPatch(), { enabled: true, mode: "review" });
  const page = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
  assert.match(page, /writer\.write\(\{ job_key: offer\.role, display_name: offer\.managerName, enabled: false, mode: "review" \}, offerPatch\(\)\)/);
  assert.match(page, /setOffer\(f === "focus" \? r\.managerOffer \?\? null : null\)/, "only the server's offer, only for Focus");
  assert.doesNotMatch(page, /plan_tier|isBusinessPlan/, "the Portal never decides the plan itself");
});

// -- item 7 ---------------------------------------------------------------------------------------------------
const T = (o) => ({ key: "svc:1", name: "Mowing", jobs: 20, ranked: true, rank: 1, tooFew: false, profitPerHour: 30, ...o });

test("item 7 (A2): jobs with no service are in neither the ranking nor Too few to judge; the line under it stays", () => {
  const types = [T({}), T({ key: "svc:2", name: "Mulch", profitPerHour: -5, rank: 2 }), T({ key: "none", name: "Not set", jobs: 17, ranked: false, rank: null, tooFew: false, noService: true }), T({ key: "svc:3", name: "Snow", jobs: 2, ranked: false, rank: null, tooFew: true })];
  const r = rankingRows(types);
  assert.deepEqual(r.ranked.map((t) => t.name), ["Mowing", "Mulch"]);
  assert.deepEqual(r.tooFew.map((t) => t.name), ["Snow"]);
  // An older server that still ranks the row (key "none"): left out all the same.
  const old = rankingRows([T({}), T({ key: "none", name: "Not set", jobs: 17, ranked: true, rank: 1, profitPerHour: 99 })]);
  assert.deepEqual(old.ranked.map((t) => t.name), ["Mowing"]);
  assert.equal(worstType([T({}), T({ key: "none", name: "Not set", ranked: true, profitPerHour: -99 })]).name, "Mowing", "never the headline's 'Show the math for Not set'");
  const sure = sureLine({ hoursLogged: { n: 5, of: 10 }, driveRecorded: { n: 2, of: 10 }, driveMode: "estimate", notSet: { n: 17 } });
  assert.equal(sure.notSet, "17 jobs have no service set, so they are left out of the ranking:");
  assert.equal(sureLine({ hoursLogged: { n: 5, of: 10 }, driveRecorded: { n: 2, of: 10 }, driveMode: "estimate", notSet: { n: 1 } }).notSet, "1 job has no service set, so it is left out of the ranking:");
  assert.equal(sureLine({ hoursLogged: { n: 5, of: 10 }, driveRecorded: { n: 2, of: 10 }, driveMode: "estimate", notSet: { n: 0 } }).notSet, null);
});

// -- Gate B: the words that changed ---------------------------------------------------------------------------
test("Gate B: the How To, Tour and Self Guided say the new words", () => {
  const sbp = read("src/help/howto/strategic-business-plan.ts");
  assert.match(sbp, /On track, Keep an eye on or Needs attention/);
  assert.match(sbp, /5% or more of your spending/);
  assert.match(sbp, /offers to switch (it|that manager) on/);
  const mgr = read("src/help/howto/manager-howto.ts");
  assert.match(mgr, /On track, Keep an eye on or Needs attention/);
  assert.match(mgr, /keeps the list of the questions she asked/, "Skip: IDA keeps the list");
  const stella = read("src/journeys/content/stellaPages.ts") + read("src/journeys/content/planTabsContent.ts");
  assert.match(stella, /5% or more of your spending/);
  assert.match(stella, /no service/);
  const pp = read("src/help/howto/profit-plan.ts");
  assert.match(pp, /left out of the ranking/);
  assert.match(read("src/journeys/askIdaJourney.ts"), /On track, Keep an eye on or Needs attention/);
});
