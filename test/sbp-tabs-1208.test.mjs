// test/sbp-tabs-1208.test.mjs - the Strategic Business Plan as plan pills + seven tabs (mockup "Strategy Plan Tabs",
// approved by Brandon 8 Dec 2026: "Approved, build it"; its six decisions d1-d6 answered A on 7 Dec; already decided:
// plan tasks are production changes only, and charts are borrowed from the matching Insights view and name their
// source). The screen is pages/ida/PlanTabsPage.tsx + components/ida/planTabs/*. This file checks:
//   1. the switch: Portal build setting VITE_SBP_TABS (ON in dev and the review host, OFF in .env.production), the old
//      screens shown whole while it is off, and kept one click away (More) while it is on;
//   2. the mockup's screen and its six decisions, on the built screen;
//   3. the initiative's What, Why and time/usage (mockup Strategy tab), from the card the owner approved;
//   4. Gate B: the Tour, Self Guided and How To follow the switch (the plan screen's while on, the old page's while off).
// Gate D (the 42 rows) is test/sbp-tabs-parity-1208.test.mjs.
//
// MUTATIONS (8 Dec 2026, each made once, red, restored): strategyRowContent ignoring the switch -> "switch OFF" RED;
// planTasks dropping closes/effort -> "an initiative shows What, Why" RED; VITE_SBP_TABS=on in .env.production ->
// "the switch" RED.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/sbp-tabs-1208.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { sbpTabsFlag, SBP_TABS } from "../src/config/featureFlags.ts";
import { SEVEN_TABS, PLAN_SHORT, PT_WORDS, idaChips, planPills, planTasks, withOld, planTabsRoute, OLD_PLAN_ROUTE, oldStrategyRoute } from "../src/lib/planTabs.ts";
import { DOC_SECTIONS } from "../src/lib/planDocument.ts";
import { planTabsPageContent, strategyRowContent } from "../src/journeys/content/planTabsContent.ts";
import { SBP_PAGE_PLAN, SBP_PAGE_STRATEGY, SBP_PAGE_STRATEGY_ROWS, SBP_PAGE_FLOW_START } from "../src/journeys/content/sbpPageTutorials.ts";
import { ASK_IDA_STEPS } from "../src/journeys/askIdaJourney.ts";
import { TOPIC } from "../src/help/howto/strategic-business-plan.ts";
import { PAGE_TOPIC } from "../src/help/howto/strategic-business-plan-page.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const PAGE = read("src/pages/ida/PlanTabsPage.tsx");
const A = read("src/components/ida/planTabs/TabsA.tsx");
const B = read("src/components/ida/planTabs/TabsB.tsx");
const CH = read("src/components/ida/planTabs/PlanCharts.tsx");
const DOC = read("src/lib/planDocument.ts");
const ASK = read("src/pages/argus/AskArgusPage.tsx");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const JOURNEY = read("src/journeys/askIdaJourney.ts");
const HOWTO = read("src/help/howto/strategic-business-plan.ts");
const ENV = read(".env.production");
const NEW = [PAGE, A, B, CH, read("src/components/ida/planTabs/parts.tsx")].join("\n");
// Every screen file, to find what a Tour points at.
const ALL_TSX = readdirSync(path.join(ROOT, "src"), { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => read(path.join("src", f))).join("\n");

/* ── 1. the switch ─────────────────────────────────────────────────────── */

test("the switch: ON in dev and the test runner, OFF on a production build unless set; .env.production says off", () => {
  assert.equal(sbpTabsFlag({}), true, "the vite dev server (the review host) shows the tabs");
  assert.equal(sbpTabsFlag({ PROD: true }), false, "a production build without the setting keeps the old page");
  assert.equal(sbpTabsFlag({ PROD: true, VITE_SBP_TABS: "on" }), true);
  assert.equal(sbpTabsFlag({ PROD: false, VITE_SBP_TABS: "off" }), false);
  assert.equal(sbpTabsFlag(null), true);
  assert.equal(SBP_TABS, true, "the node runner has no import.meta.env: the tests read the new screen");
  assert.match(ENV, /^VITE_SBP_TABS=off\r?$/m, "production stays on the old screens until Brandon has walked both");
});

test("switch OFF: Ask IDA > Strategic Business Plan and the four Insights > Strategy rows open the old screens, as they were", () => {
  assert.ok(ASK.includes('import { IDA_MANAGERS_ENABLED, SBP_TABS } from "../../config/featureFlags";'));
  assert.ok(ASK.includes('const oldPlan = !SBP_TABS || params.get("old") === "1";'), "off = the old page");
  assert.ok(ASK.includes('{oldPlan\n                ? <StrategicBusinessPlanPage chat={planChat} onAsk={askInPlan} onInterview={openInterview} onWork={openWork} />\n                : <PlanTabsPage chat={interviewPanel ? planInterview : planChat} onAsk={askInPlan} />}'));
  assert.ok(ASK.includes("const interviewPanel = planViewOn && !workView && !oldPlan &&"), "the interview panel is the new screen's only");
  // An interview's old chat opens the plan the way the switch says (the interview inside the old page while off).
  assert.ok(ASK.includes('navigate(SBP_TABS ? planTabsRoute(ref.piece, "strategy", { panel: "interview", year: ref.year ? String(ref.year) : null }) : planWorkRoute(chatViewRoute("plan"), ref.piece, ref.year), { replace: true });'));
  assert.ok(MP.includes('if (IDA_MANAGERS_ENABLED && SBP_TABS && params.get("old") !== "1") {'), "off = each strategy row opens its old page");
});

test("switch ON: the old screens stay one click away (More), and walking them never bounces into the tabs", () => {
  assert.equal(OLD_PLAN_ROUTE, "/app/services/argus_chat?view=plan&old=1");
  assert.equal(oldStrategyRoute("arion"), "/app/services/arion_ia_insights_presence_plan?old=1");
  assert.ok(PAGE.includes("to={piece ? oldStrategyRoute(piece) : OLD_PLAN_ROUTE}") && PAGE.includes("{piece ? PT_WORDS.oldStrategy : PT_WORDS.oldPage}"));
  assert.equal(PT_WORDS.oldPage, "Open the old plan page");
  assert.equal(PT_WORDS.oldStrategy, "Open the old strategy page");
  // withOld: PURE.
  assert.equal(withOld("/app/services/argus_chat?view=plan", true), "/app/services/argus_chat?view=plan&old=1");
  assert.equal(withOld("/app/services/spark_ia_insights_growth_plan", true), "/app/services/spark_ia_insights_growth_plan?old=1");
  assert.equal(withOld("/app/services/argus_chat?view=plan&old=1", true), "/app/services/argus_chat?view=plan&old=1");
  assert.equal(withOld("/app/services/argus_chat?view=plan", false), "/app/services/argus_chat?view=plan");
  // The old plan page's links to the strategies, its Work on it with IDA and Back to the plan, and the old strategy
  // page's Open the plan keep ?old=1 while it was opened with it.
  assert.ok(SBP.includes('withOld(s.path, params.get("old") === "1")'));
  assert.ok(ASK.includes('const planHere = withOld(chatViewRoute("plan"), SBP_TABS && params.get("old") === "1");'));
  assert.ok(ASK.includes("planWorkRoute(planHere, piece,") && ASK.includes("onClick={() => navigate(planHere)}>{HOME_WORDS.backToPlan}"));
  assert.ok(MP.includes('<Link to={withOld(BUSINESS_PLAN_ROUTE, params.get("old") === "1")}'));
});

/* ── 2. the mockup's screen and its six decisions ─────────────────────── */

test("two levels: five plan pills (Focus first, Watch dimmed) and the same seven tabs on every plan, in the document's order", () => {
  assert.deepEqual(SEVEN_TABS.map((t) => t.label), ["Summary", "Where you stand", "Strategy", "90 days", "Forecast", "Budget", "Monthly review"]);
  assert.deepEqual(Object.values(PLAN_SHORT), ["Whole business", "Digital Brand", "Growth", "Operations", "Financial"]);
  const pills = planPills([{ piece: "arion", focus: "focus" }, { piece: "spark", focus: "focus" }, { piece: "oliver", focus: "watch" }, { piece: "stella", focus: "watch" }]);
  assert.deepEqual(pills.map((p) => p.label), ["Whole business", "Digital Brand", "Growth", "Operations", "Financial"]);
  assert.ok(PAGE.includes('p.focus && p.focus !== "focus" ? "opacity-70" : ""'), "a Watch plan's pill is dimmed");
  assert.ok(PAGE.includes("{SEVEN_TABS.map((t) => {") && !/SEVEN_TABS\.filter/.test(PAGE), "every plan draws all seven tabs");
  for (const t of ["summary", "stand", "strategy", "days", "forecast", "budget", "review"]) assert.ok(PAGE.includes(`{tab === "${t}" && <`), `${t} is drawn`);
});

test("d1 + d6: the PDF prints the same seven tabs, with the agency's logo; PDF sits in the header", () => {
  assert.deepEqual([...DOC_SECTIONS], SEVEN_TABS.map((t) => t.label));
  assert.ok(PAGE.includes("logo: brand?.logoHorizontalOnDark || BRAND.logoHorizontalOnDark || null"), "the agency's logo (white label) on the document");
  assert.ok(PAGE.includes('data={{ "data-plan-pdf": "", "data-tour": "pt-pdf" }}>{PT_WORDS.pdf}</Btn>'));
  assert.equal(PT_WORDS.pdfTitle, "Downloads the client document: the same seven tabs");
});

test("d2: Needs you is a header button with a count, a side panel from any tab; each item says where it came from and opens there", () => {
  assert.ok(PAGE.includes('onClick={() => go({ panel: panel === "needs" ? null : "needs" })}'), "the panel is an address word, so it opens over any tab");
  assert.ok(PAGE.includes("{needsN > 0 && <span") && PAGE.includes("data-plan-needs-count"));
  assert.ok(PAGE.includes("data-need-from>From {n.from}</span>") && PAGE.includes("{PT_WORDS.openWhere}</Btn>") && PAGE.includes("{PT_WORDS.notNow}</Btn>"));
  assert.equal(PT_WORDS.needsSub, "Every plan, every tab, one list");
  assert.ok(!SEVEN_TABS.some((t) => /needs/i.test(t.label)), "never an eighth tab");
});

test("d3: one screen for every plan; each product's Insights > Strategy row opens it with that plan picked", () => {
  assert.equal(planTabsRoute("spark"), "/app/services/argus_chat?view=plan&plan=spark");
  assert.ok(MP.includes("return <Navigate replace to={planTabsRoute(m.kind, to.tab, { sub: to.sub, panel: to.panel })} />;"));
});

test("d4: Ask IDA sits beside the plan on a wide screen and is a button on a phone; it knows the plan and tab you are on", () => {
  assert.ok(PAGE.includes('min-[1180px]:grid-cols-[minmax(0,1fr)_330px]'), "beside the content");
  assert.ok(PAGE.includes("data-plan-ida-fab>{PT_WORDS.ida}</button>"), "a button on a phone");
  assert.ok(PAGE.includes("PT_WORDS.idaReading(PLAN_SHORT[plan], tabLabel)"));
  assert.equal(PT_WORDS.idaReading("Digital Brand", "Strategy"), "Reading: Digital Brand › Strategy");
  const chips = idaChips("arion", "days", 2027);
  assert.ok(chips.length >= 2 && chips.every((q) => q.startsWith("On my Digital Brand Strategy, 90 days:")), "the starter questions carry the plan and the tab");
  assert.ok(PAGE.includes('{PT_WORDS.ida}</Btn>') && PAGE.includes('"data-plan-ida": ""'), "Ask IDA in the header, one click from any tab");
});

test("d5 + already decided: a task's status comes from its own record (never a Done no record proves), with a Do it link; tasks are only the strategy's approved changes", () => {
  const part = { you: [{ title: "Ask your first 5 customers for a Google review", product: null, change: null, knowBy: "Reviews on the profile" }], ida: [{ title: "Apply the 184 title and description fixes", product: "ARION SEO", change: null, knowBy: "Fixes waiting" }] };
  const none = planTasks("arion", part, null);
  assert.deepEqual(none.map((t) => t.status), ["scheduled", "scheduled"], "no record: Scheduled");
  assert.deepEqual(none.map((t) => t.who), ["You", "IDA, in ARION SEO"]);
  assert.equal(none[0].doIt.path, "Digital Presence › Business Profile › Reviews");
  assert.equal(none[1].doIt.path, "Digital Presence › SEO › Overview");
  const rec = planTasks("arion", part, { items: [{ state: "waiting", words: "Ask your first 5 customers for a Google review" }, { state: "running", words: "Apply the 184 title and description fixes" }], after: null, running: 1 });
  assert.deepEqual(rec.map((t) => t.status), ["waiting", "live"]);
  assert.equal(planTasks("arion", null, null).length, 0, "no plan part, no tasks: nothing is made up");
  assert.ok(B.includes("{PT_WORDS.doIt}: {t.doIt.path} ›</Link>"));
});

test("already decided: every chart is borrowed from Insights and names its source, with a link that opens it", () => {
  assert.ok(CH.includes("{PT_WORDS.from(chart.from)} · <Link to={pageRoute(chart.page)}"));
  assert.equal(PT_WORDS.from("Digital Presence › Insights › Trends"), "From Digital Presence › Insights › Trends");
  assert.equal(PT_WORDS.openIn("Digital Presence › Insights › Trends"), "Open in Insights › Trends");
  assert.ok(NEW.includes("<SourceLine chart={chart} />"));
});

/* ── 3. the initiative: What, Why, Who, Expected, and the time it takes ── */

test("an initiative shows What, Why (the gap it closes) and the time or AI usage, from the card the owner approved", () => {
  const part = { you: [{ title: "Pick 5 recent clients to ask for a Google review", product: null, change: null, knowBy: "Reviews on the profile", detail: "IDA writes the ask in your voice; you choose who gets it.", closes: "0 Google reviews", effort: "About 15 minutes" }], ida: [] };
  const [t] = planTasks("arion", part, null);
  assert.equal(t.text, "IDA writes the ask in your voice; you choose who gets it.");
  assert.equal(t.why, "It closes: 0 Google reviews");
  assert.equal(t.effort, "About 15 minutes");
  // A plan written before 8 Dec 2026 has none of them: the lines are left out, never made up.
  const [old] = planTasks("arion", { you: [{ title: "Old card", product: null, change: null, knowBy: null }], ida: [] }, null);
  assert.equal(old.why, null);
  assert.equal(old.effort, null);
  assert.ok(A.includes("{t.why && <><dt") && A.includes("data-pt-initiative-why>{t.why}</dd>"), "Why under What");
  assert.ok(A.includes("{t.effort && <span") && A.includes("data-pt-initiative-effort>{t.effort}</span>"), "the time or usage on the initiative's row, beside its status");
  assert.ok(DOC.includes('${i.why ? `<span class="muted">Why</span> ${esc(i.why)}<br>` : ""}') && PAGE.includes("why: t.why, who: t.who"), "the PDF prints Why too");
});

/* ── 4. Gate B: Tour, Self Guided and How To follow the switch ─────────── */

/** A Tour selector points at something a screen draws: any one of its comma-separated choices. */
function drawn(selector) {
  return selector.split(",").map((s) => s.trim()).some((s) => {
    const tour = /\[data-tour="([^"]+)"\]/.exec(s);
    if (tour) return ALL_TSX.includes(`"${tour[1]}"`);
    const attr = /\[(data-[a-z0-9-]+)(?:="([^"]+)")?\]/.exec(s);
    if (!attr) return true;
    return ALL_TSX.includes(attr[1]) && (!attr[2] || ALL_TSX.includes(attr[2]));
  });
}
const targets = (c) => [c.explain?.targetSelector, c.target, ...(c.onPage || []).map((s) => s.targetSelector), ...(c.doIt || []).map((s) => s.targetSelector)].filter(Boolean);

test("switch ON (this runner): the Tour and Self Guided teach the tabs", () => {
  const plan = ASK_IDA_STEPS.find((s) => s.id === "askida.plan");
  const strat = ASK_IDA_STEPS.find((s) => s.id === "askida.strategy");
  assert.equal(plan.explain.title, "Strategic Business Plan: every plan on one screen");
  assert.ok(plan.doIt.some((s) => s.targetSelector === '[data-plan-pill="arion"]'));
  assert.equal(strat.doIt[0].targetSelector, '[data-seven-tab="strategy"]');
  for (const k of ["arion", "spark", "oliver", "stella"]) assert.deepEqual(strategyRowContent(k), planTabsPageContent(k));
  for (const sel of [...targets(plan), ...targets(strat)]) assert.ok(drawn(sel), `askida tour target is drawn: ${sel}`);
  for (const k of ["arion", "spark", "oliver", "stella"]) for (const sel of targets(planTabsPageContent(k))) assert.ok(drawn(sel), `${k} row target is drawn: ${sel}`);
});

test("switch OFF: the Tour and Self Guided are the old page's, word for word, and point at what the old screens draw", () => {
  // The wiring in the journey (askida.plan and askida.strategy pick their side by the switch).
  assert.ok(JOURNEY.includes("...(SBP_TABS ? {") && JOURNEY.includes("} : SBP_PAGE_PLAN),"));
  assert.ok(JOURNEY.includes("explain: SBP_TABS ? {") && JOURNEY.includes("} : SBP_PAGE_STRATEGY.explain,"));
  assert.ok(JOURNEY.includes(': SBP_PAGE_STRATEGY.firstSteps),') && JOURNEY.includes("const FLOW_START = !SBP_TABS ? SBP_PAGE_FLOW_START :"));
  for (const k of ["arion", "spark", "oliver", "stella"]) {
    assert.ok(read(`src/journeys/content/${k}Pages.ts`).includes(`strategyRowContent("${k}"),`), `${k}'s Strategy row follows the switch`);
    assert.deepEqual(strategyRowContent(k, false), SBP_PAGE_STRATEGY_ROWS[k]);
    for (const sel of targets(SBP_PAGE_STRATEGY_ROWS[k])) assert.ok(drawn(sel), `${k} old row target is drawn: ${sel}`);
    assert.ok(!targets(SBP_PAGE_STRATEGY_ROWS[k]).some((s) => /pt-|data-seven-tab|data-plan-pill/.test(s)), `${k}'s old Tour never points at the tabs`);
  }
  assert.equal(SBP_PAGE_PLAN.explain.title, "Strategic Business Plan: the IDA Business Manager's report");
  assert.deepEqual(SBP_PAGE_PLAN.doIt.map((s) => s.title), ["Open your plan", "Where we stand", "Open one finding", "Back to the summary", "Open the plan", "Where you stand", "Month by month", "Back to the summary", "The full report", "How it's counted", "History"]);
  assert.deepEqual(SBP_PAGE_STRATEGY.firstSteps.map((s) => s.targetSelector), ["[data-sbp-work]", '[data-tour="sbp-work-head"]']);
  assert.match(SBP_PAGE_FLOW_START, /Work on it with IDA/);
  for (const sel of [...targets(SBP_PAGE_PLAN), SBP_PAGE_STRATEGY.explain.targetSelector, ...SBP_PAGE_STRATEGY.firstSteps.map((s) => s.targetSelector)]) assert.ok(drawn(sel), `old askida target is drawn: ${sel}`);
  assert.ok(!targets(SBP_PAGE_PLAN).some((s) => /pt-|data-seven-tab|data-plan-pill/.test(s)), "the old Tour never points at the tabs");
});

test("How To: the tabs' text while on, the old page's text while off; one topic either way, no dollar figures", () => {
  assert.ok(HOWTO.includes("export const TOPIC: HelpTopic = SBP_TABS ? TABS_TOPIC : PAGE_TOPIC;"));
  assert.equal(TOPIC.id, "strategic-business-plan");
  assert.equal(PAGE_TOPIC.id, TOPIC.id, "the same topic id, so Help and IDA Basic land on it either way");
  assert.deepEqual(PAGE_TOPIC.tour, TOPIC.tour);
  assert.match(TOPIC.answer, /seven tabs: Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review/);
  assert.doesNotMatch(PAGE_TOPIC.answer, /seven tabs/, "the old page's How To teaches the old page");
  assert.equal(TOPIC.updated, "2026-12-08");
  const steps = JSON.stringify(TOPIC.sections);
  assert.match(steps, /each initiative \(what, why, who and what is expected; the line on its row says the time or AI usage it takes\)/);
  for (const t of [TOPIC, PAGE_TOPIC]) assert.doesNotMatch(JSON.stringify(t), /\$\s?\d/, `${t === TOPIC ? "tabs" : "old page"} How To has no dollar figures`);
});
