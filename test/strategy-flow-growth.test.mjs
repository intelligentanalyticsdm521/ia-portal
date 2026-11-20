// test/strategy-flow-growth.test.mjs - THE GROWTH STRATEGY on the strategy consultant flow, in the Portal
// (A-SBP-GROWTH-FLOW, 20 Nov 2026; scope SCOPE_STRATEGY_CONSULTANT_FLOW_2026-11-20 sections 4.2, 4.5, 4.6, Gate D row 15).
//   G1  Growth's interview is open: the page runs the five steps, Start sends the Growth words, the chat card offers
//       the next strategy once one is written (the business plan still starts with Digital Brand)
//   G2  each strategy's view carries ITS OWN goal words: Growth's goal is revenue in dollars, Digital Brand's is leads a
//       quarter; every owner-set number is a GOAL (rule 4.6.1: never "target", never "number")
//   G3  the check-in shows You said beside Your data shows, with a change card to approve or decline (rule 4.6.2)
//   G4  GATE D row 15, RENDERED: everything the Growth Strategy tab drew (goal tiles with sources, budget gap,
//       channels, 90-day lines, best customers, positioning and offer, Call scripts, Closing, version history, Approve the
//       plan / Change something / Not now) is drawn by its two new homes, Your goal and Who does what; the scorecard,
//       each line against its target and the monthly reviews by Track. This test blocks the switch.
//   G5  Gate B: the Tour, Self Guided and How To teach the six buttons of the Growth Strategy page
// MUTATIONS (20 Nov 2026, each made once, the named test RED, restored): the goal card's label hard-coded to leads a
// quarter -> G2; the change card's buttons removed -> G3; the channels table left out of the "plan" part -> G4; the
// scorecard not drawn on Track -> G4; spark taken out of FLOW_PIECES -> G1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { FLOW_PIECES, FLOW_STARTER_FOR, FLOW_WORDS, goalAsk, goalEntryValue, goalTargetRow } from "../src/lib/strategyFlow.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const FLOW = read("src/components/ida/StrategyFlow.tsx");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { GoalStep, CheckInCompare } from "./src/components/ida/StrategyFlow.tsx";
      export { GrowthPlanTab, GrowthResultsTab } from "./src/pages/insights/ManagerPlanPage.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
  loader: { ".png": "dataurl", ".svg": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".css": "empty", ".woff2": "dataurl", ".woff": "dataurl", ".ttf": "dataurl" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

const noop = { ready: true, get: async () => ({}), post: async () => ({}) };
const GROWTH_GOAL = {
  title: "Growth goal", metric: "Revenue", headline: "Your revenue goal for 2027: $250,000 (your invoices show $190,000 without anything new)",
  target: { goalCents: 25000000, source: "you_said" }, suggested: null, needsTarget: false,
  ask: "What's your revenue goal for 2027, in dollars?", entry: { value: 250000, prefix: "$", min: 1 }, targetRow: { label: "Your revenue goal, 2027", value: "$250,000", source: "you_said" },
  inputs: [{ label: "A customer is worth, a year", detail: null, value: "$2,500", source: "your_data" }],
  tiles: [
    { key: "new_revenue", label: "New revenue needed, 12 months", value: "$60,000", source: "you_said" }, { key: "customers", label: "New customers needed", value: "24", source: "your_data" },
    { key: "leads", label: "People who need to ask", value: "80", source: "your_data" }, { key: "budget", label: "Budget a month", value: "$300", source: "you_said", note: "The goal would need about $500 a month: a $200 gap, never spent." },
  ],
  rateLine: "New revenue needed: $60,000 = your $250,000 goal - $190,000 you already expect.", paths: [{ key: "more_leads", title: "A. More people asking, today's hire rate", math: "80 a year.", realistic: true, note: null, recommended: true }],
  supporting: [], realisticTimes: 3, cantPromise: "A goal is not a forecast.", adjustNote: "Adjust changes your goal only; the math redoes itself. Nothing else is rewritten.", notMeasured: null,
  status: "open", acceptedAt: null, acceptedBy: null,
};
const BRAND_GOAL = {
  ...GROWTH_GOAL, title: "Digital Brand goal", metric: "Website quote requests", headline: "Website quote requests: from 1 a quarter to 4 a quarter", target: { perQuarter: 4, source: "you_said" },
  ask: "What's your goal: how many website quote requests each quarter?", entry: { value: 4, prefix: null, min: 1 }, targetRow: { label: "Your goal, a quarter", value: "4 leads", source: "you_said" }, tiles: undefined,
};
const viewOf = (goal, piece) => ({ enabled: true, piece, year: 2027, name: piece === "spark" ? "Growth Strategy" : "Digital Brand Strategy", goal, usage: { goal: "None. The math is code." } });

test("G1: Growth's interview is open on the page and in the chat; the next strategy is offered when one is written", () => {
  assert.deepEqual([...FLOW_PIECES], ["arion", "spark"]);
  assert.equal(FLOW_STARTER_FOR(2027, { piece: "spark", name: "Growth Strategy" }), "Let's do my Growth Strategy for 2027");
  assert.equal(FLOW_STARTER_FOR(2027, { piece: "arion", name: "Digital Brand Strategy" }), "Let's do my 2027 business plan", "the plan still starts with Digital Brand");
  // The page: any open strategy, never one hard-coded piece; its "Do it in the chat" sends that strategy's own words.
  assert.match(MP, /<StrategyFlowStep piece=\{m\.kind as Piece\} year=\{flowYear\} step=\{flowTab as FlowStepKey\}/);
  assert.match(MP, /FLOW_STARTER_FOR\(flowYear, \{ piece: m\.kind as Piece, name: m\.plan \}\)/);
  // The chat card: once this strategy's plan is written it offers the next one, in the same chat.
  for (const sel of ['data-action="start-next-strategy"', "data-flow-next", "view.next"]) assert.ok(FLOW.includes(sel), sel);
  assert.equal(FLOW_WORDS.startNext({ name: "Growth Strategy", started: false }), "Start the Growth interview");
  assert.equal(FLOW_WORDS.startNext({ name: "Growth Strategy", started: true }), "Continue the Growth interview");
  // The Strategic Business Plan's Start box still opens each interview in the chat.
  assert.match(SBP, /onStart=\{\(r\) => ask\(FLOW_STARTER\(year, r\)\)\}/);
});

test("G2: each strategy's goal card carries its own words; Growth's goal is revenue, and it is always called a goal", () => {
  const g = text(ui.render(ui.GoalStep, { view: viewOf(GROWTH_GOAL, "spark"), busy: false, act: async () => true, api: noop }));
  assert.match(g, /Growth goal for 2027/);
  assert.match(g, /Your revenue goal, 2027 \$250,000 You said/);
  for (const t of ["New revenue needed, 12 months $60,000", "New customers needed 24", "People who need to ask 80", "Budget a month $300", "a $200 gap, never spent"]) assert.ok(g.includes(t), t);
  assert.match(g, /Accept this goal/);
  assert.doesNotMatch(g, /leads|quote requests|a quarter/i, "nothing of Digital Brand's goal is on Growth's card");
  assert.doesNotMatch(g, /\btarget\b|revenue number/i, "a goal, never a target or a number (rule 4.6.1)");
  // Setting it: the question, a dollar box and Set my goal.
  const open = ui.render(ui.GoalStep, { view: viewOf({ ...GROWTH_GOAL, target: null, targetRow: null, needsTarget: true, tiles: [], entry: { value: 228000, prefix: "$", min: 1 }, suggested: { value: 228000, words: "$228,000", why: "About a fifth above the $190,000 your paid invoices show." } }, "spark"), busy: false, act: async () => true, api: noop });
  assert.match(text(open), /What's your revenue goal for 2027, in dollars\? \$ Set my goal IDA suggests \$228,000: About a fifth above/);
  assert.match(open, /<input[^>]*value="228000"/);
  assert.match(text(open), /The goal is yours to set/);
  // Digital Brand keeps its own: leads a quarter.
  const b = text(ui.render(ui.GoalStep, { view: viewOf(BRAND_GOAL, "arion"), busy: false, act: async () => true, api: noop }));
  assert.match(b, /Your goal, a quarter 4 leads You said/);
  assert.doesNotMatch(b, /revenue goal/);
  // An older server answer without the new fields still draws Digital Brand's goal (deploy order: LUMEN first).
  const old = { ...BRAND_GOAL, ask: undefined, entry: undefined, targetRow: undefined };
  assert.equal(goalAsk(old), FLOW_WORDS.targetAsk);
  assert.equal(goalEntryValue(old), "4");
  assert.deepEqual(goalTargetRow(old), { label: "Your goal, a quarter", value: "4 leads", source: "you_said" });
  assert.equal(goalEntryValue(GROWTH_GOAL), "250000");
  assert.equal(FLOW_WORDS.setTarget, "Set my goal");
});

test("G3: the check-in shows You said beside Your data shows, and a change card where they disagree", () => {
  const SRC = { label: "Insights › Overview › Growth scorecard", path: "/app/services/spark_ia_insights_health" };
  const rows = [
    { key: "lead_sources", label: "The source you want more of", said: "Facebook", data: "Google Business Profile brought 4 of your 6 new customers in 90 days", source: SRC, agree: false,
      change: { was: "First effort on: Facebook", now: "First effort on Google Business Profile", why: "Google Business Profile brought 4 of your 6 new customers.", status: "waiting", decidedBy: null, decidedAt: null } },
    { key: "close_rate", label: "Hire you, of 10 who ask", said: "3 of 10", data: "3 of 10 (12 won of 40 decided)", source: SRC, agree: true, change: null },
  ];
  const html = ui.render(ui.CheckInCompare, { rows, words: "Where they disagree a change waits for your yes; IDA never changes your plan alone.", busy: false, onDecide: () => {} });
  const t = text(html);
  assert.match(t, /You said/);
  assert.match(t, /Your data shows/);
  assert.match(t, /Facebook/);
  assert.match(t, /Google Business Profile brought 4 of your 6 new customers in 90 days/);
  assert.match(t, /Was First effort on: Facebook Now First effort on Google Business Profile Why: Google Business Profile brought 4 of your 6/);
  assert.match(t, /IDA never changes your plan alone/);
  assert.match(html, /data-flow-change="lead_sources"[^>]*data-status="waiting"/);
  assert.match(html, /data-action="approve-check-in"[^>]*>Approve the change</);
  assert.match(html, /data-action="decline-check-in"[^>]*>Keep what I said</);
  assert.match(html, /href="\/app\/services\/spark_ia_insights_health"/, "the data names its screen");
  assert.match(t, /Hire you, of 10 who ask 3 of 10 3 of 10 \(12 won of 40 decided\).*They agree/);
  // Decided: the answer shows, with Undo; the buttons are gone.
  const done = ui.render(ui.CheckInCompare, { rows: [{ ...rows[0], change: { ...rows[0].change, status: "approved" } }], words: null, busy: false, onDecide: () => {} });
  assert.match(text(done), /Approved: your plan follows your data here/);
  assert.match(done, /data-action="reopen-check-in"/);
  assert.doesNotMatch(done, /data-action="approve-check-in"/);
  assert.equal(ui.render(ui.CheckInCompare, { rows: [], words: null, busy: false, onDecide: () => {} }), "", "nothing to compare, nothing drawn");
});

const PLAN = {
  when: "next", version: 3, runs: "Mon 4 Jan to Sun 28 Mar",
  goal: { newRevenueCents: 6000000, customersNeeded: 24, leadsNeeded: 80, inputs: { goalCents: { source: "you_said" }, valuePerCustomerCents: { source: "your_data" }, closeRate: { source: "playbook" } } },
  budget: { monthlyCents: { value: 30000, source: "you_said" }, neededMonthlyCents: { value: 50000 }, gapMonthlyCents: 20000 },
  channels: [{ channel: "google_search_ads", home: "arion", monthlyCents: 12000, kpi: "Cost per lead" }], refusedChannels: ["cold calls"],
  lines: [{ id: "l1", weeks: "1 to 4", title: "Referral ask to past customers", home: "spark", budgetCents: 9000, target: { target: "5 referrals", source: "playbook" }, job: "waiting_ok" }],
  bestCustomers: [{ customerName: "Example Customer One" }], positioning: "We show up on time.", offer: "A free first visit.",
  callScripts: "Thanks for calling.", closing: "Deposit, then the work.", notRead: [{ source: "adSpend", reason: "not on this account yet" }],
};
const DATA = {
  enabled: true,
  plan: { quarter: { label: "Q1 2027", when: "next" }, approved: null, draft: { ...PLAN, id: "d1" }, versions: [{ version: 2, status: "replaced" }, { version: 3, status: "draft" }], empty: false, jobWords: { waiting_ok: "Waits for your OK" } },
  results: {
    empty: false, scorecard: { enabled: true, label: "1 Oct to 20 Nov", rows: [{ channel: "Referral", customers: 3, plan_customers: 4, revenue: 3775, spend: null, cost_per_customer: null, plan_cost_per_customer: null }] },
    lines: [{ title: "Referral ask to past customers", target: { target: "5 referrals" }, soFar: null }], linesNote: "A line's own result is not read yet.", notRead: [],
    reviews: [{ label: "November review", approved: 1, declined: 0, waiting: 2 }],
  },
};

test("G4 GATE D row 15: nothing the Growth Strategy tab drew is dropped by its new homes (rendered, not typed)", () => {
  const props = { data: DATA, busy: false, act: () => {}, talk: () => {} };
  const old = ui.render(ui.GrowthPlanTab, props);
  const goal = ui.render(ui.GrowthPlanTab, { ...props, part: "goal" });
  const plan = ui.render(ui.GrowthPlanTab, { ...props, part: "plan" });
  // THE LIST IS GENERATED FROM THE OLD SCREEN: every hook and every piece of text it rendered.
  const hooks = (html) => [...new Set([...html.matchAll(/data-(?:tour|plan-heading|action|plan-line|source|version-history|not-now-note)(?:="[^"]*")?/g)].map((m) => m[0]))];
  const words = (html) => [...new Set(html.split(/<[^>]+>/).map((s) => s.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").trim()).filter((s) => s.length > 1))];
  assert.ok(hooks(old).length >= 12 && words(old).length >= 40, "the old screen's own list is not empty");
  const both = goal + plan;
  assert.deepEqual(hooks(old).filter((h) => !both.includes(h)), [], "every hook of the Strategy tab is under Your goal or Who does what");
  assert.deepEqual(words(old).filter((w) => !both.includes(w.replace(/&/g, "&amp;").replace(/'/g, "&#x27;"))), [], "every word and number of the Strategy tab is under Your goal or Who does what");
  // Row 15's homes: the goal math and the draft's buttons under Your goal; channels, lines, scripts and closing under Who does what.
  for (const need of ['data-tour="growth-plan-goal"', 'data-action="approve-plan"', 'data-action="change-plan"', 'data-action="not-now"']) assert.ok(goal.includes(need), `Your goal: ${need}`);
  for (const need of ["New revenue needed, 12 months", "$60,000", "New customers needed", "Leads needed", "Budget a month", "a $200 gap, never spent", "You said", "Your data", "Playbook"]) assert.ok(text(goal).includes(need), `Your goal: ${need}`);
  for (const need of ['data-tour="growth-plan-channels"', 'data-tour="growth-plan-calendar"', 'data-plan-heading="call-scripts"', 'data-plan-heading="closing"', "data-version-history"]) assert.ok(plan.includes(need), `Who does what: ${need}`);
  for (const need of ["google search ads", "Left out because you said no: cold calls.", "Referral ask to past customers", "Waits for your OK", "Best customers", "Example Customer One", "Positioning and offer", "We show up on time.", "Thanks for calling.", "Deposit, then the work.", "Version history: version 2 (replaced), version 3 (draft)."]) assert.ok(text(plan).includes(need), `Who does what: ${need}`);
  assert.ok(!plan.includes('data-tour="growth-plan-goal"') && !goal.includes('data-tour="growth-plan-channels"'), "each block has ONE home");
  // Track: the scorecard, each line against its target, and the monthly reviews.
  const track = ui.render(ui.GrowthResultsTab, { data: DATA, go: () => {} });
  for (const need of ['data-tour="growth-results-scorecard"', 'data-tour="growth-results-lines"', 'data-tour="growth-results-reviews"']) assert.ok(track.includes(need), `Track: ${need}`);
  assert.match(text(track), /Referral 3 4 \$3,775 not seen n\/a n\/a/);
  assert.match(text(track), /November review: 1 approved, 0 declined, 2 waiting/);
  // The page wires them: this is what blocks the switch.
  for (const pin of [
    'm.kind === "spark" && flowTab === "goal" && <GrowthPlanTab data={data} busy={busy} act={act} talk={talk} part="goal" />',
    'm.kind === "spark" && flowTab === "plan" && <GrowthPlanTab data={data} busy={busy} act={act} talk={talk} part="plan" />',
    'flowTab === "track" && data.results && (m.kind === "spark" ? <GrowthResultsTab data={data} go={go} /> : <PlaybookResultsTab data={data} />)',
    'tab === "adjustments" && <AdjustmentsTab', 'tab === "report" && (!flow || flowTab === "assess") && <ReportTab', 'tab === "needs-you" && <NeedsYouTab',
  ]) assert.ok(MP.includes(pin), pin);
});

test("G5 Gate B: the Tour, Self Guided and How To teach the Growth Strategy's six buttons and its interview", () => {
  const page = SPARK_PAGES.spark_ia_insights_growth_plan;
  const all = JSON.stringify(page);
  for (const w of ["Discover", "Where you are", "Your goal", "Who does what", "Track", "Needs you", "11 questions", "revenue goal", "You said", "Your data shows", "Let's do my Growth Strategy for 2027"]) assert.ok(all.includes(w), `the tour says ${w}`);
  for (const id of ["manager-plan-tabs", "strategy-step-discover", "strategy-card-decide", "strategy-step-assess", "strategy-goal-accept", "strategy-plan-columns", "strategy-track", "growth-plan-goal", "growth-results-scorecard"]) assert.ok(all.includes(`data-tour=\\"${id}\\"`), `a tour stop on ${id}`);
  assert.deepEqual(page.doIt.map((s) => s.targetSelector), ['[data-plan-tab="discover"]', '[data-plan-tab="assess"]', '[data-plan-tab="goal"]', '[data-plan-tab="plan"]', '[data-plan-tab="track"]', '[data-plan-tab="needs-you"]']);
  assert.ok(!/Four buttons/.test(all), "the old four buttons are no longer taught for Growth");
  const howto = HELP_TOPICS.find((t) => t.id === "manage-growth");
  const h = JSON.stringify(howto);
  for (const w of ["six buttons", "Discover (it opens first)", "11 questions", "revenue goal", "You said beside Your data shows", "Growth scorecard", "Let's do my Growth Strategy for 2027"]) assert.ok(h.includes(w), `the How To says ${w}`);
  assert.equal(howto.updated, "2026-11-20");
  const sbp = JSON.stringify(HELP_TOPICS.find((t) => t.id === "strategic-business-plan"));
  assert.match(sbp, /Growth Strategy/);
  assert.match(sbp, /Start the Growth interview/);
  assert.doesNotMatch(sbp, /Growth, Operations and Financial (say|still say|show) Comes next/);
});
