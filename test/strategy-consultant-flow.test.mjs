// test/strategy-consultant-flow.test.mjs - THE STRATEGY CONSULTANT FLOW in the Portal (A-SBP-CONSULTANT-FLOW; approved
// by Brandon 20 Nov 2026: walks/MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20, all 10 decisions as recommended, chat first).
//   A  the chat reads the strategy_flow part and draws the interview as a conversation (components/ida/PlanInterview.tsx,
//      the approved MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20; test/plan-interview-in-chat): the WHOLE job in the chat
//   B  the card: Approve / Change / Skip on one question at a time, why IDA asks, what IDA has with its screen
//   C  Where you are: What's working / Gaps, the verdict pill kept, public sources only, Not measured yet drawn as such
//   D  Your goal (Accept / Adjust), Who does what (three columns, Ask IA about this), Track, Write my plan
//   E  the Strategic Business Plan starts with the four strategies (no Run it now before the interview); the small link
//      "Write it from my data only"; a plan written before the interview is labeled and kept as a version
//   F  the strategy page's tabs are the five steps plus Needs you (decision 1 A); old links open their new home
// MUTATION (20 Nov 2026): AssessBlock printing an unmeasured tile as a number turns C RED; the Start box wired to
// runBusinessPlan instead of the chat turns E RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { readPart } from "../src/lib/argusDo.ts";
import { normalizeAnswer } from "../src/lib/askArgus.ts";
import { FLOW_PIECES, FLOW_STARTER, FLOW_STARTER_FOR, FLOW_TABS, FLOW_WORDS, cardStatusWords, flowTabFrom, strategyFlowOf } from "../src/lib/strategyFlow.ts";
import { START_WORDS, planStamp, versionLineOf } from "../src/lib/businessPlan.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const FLOW = read("src/components/ida/StrategyFlow.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const PARTS = read("src/components/argus/do/ArgusDoParts.tsx");
const ASK = read("src/pages/argus/AskArgusPage.tsx");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { AssessBlock } from "./src/components/ida/StrategyFlow.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

const SRC = { label: "SEO › AI Search", path: "/app/services/arion_seo_ai_search" };
const ASSESS = {
  stamp: "Visits, clicks and engagement: last 3 months vs the 3 before, a month on average.",
  tiles: [
    { key: "visits", label: "Visits a month", value: "310", sub: "▲ 4.1%", move: "up", measured: true },
    { key: "reviews", label: "Google reviews", value: "Not measured yet", sub: null, move: null, measured: false },
  ],
  oneLine: "About 82% of your 310 visits a month come from Direct.",
  working: { total: 1, top: [{ key: "top_keyword", title: "People find you by name", verdict: "doing_well", verdictWords: "On track", detail: "Position 2.6.", sources: [SRC] }], all: [] },
  gaps: { total: 7, top: [{ key: "ai_silent", title: "AI assistants don't name you", verdict: "focus", verdictWords: "Needs attention", detail: "0 mentions for the 5 questions IDA tracks.", sources: [SRC] }], all: [] },
  compared: { rows: [{ site: "You", you: true, avgPosition: "37.9", onPageOne: "1 of 26", from: "Your keywords" }, { site: "rival.example", you: false, avgPosition: "14.3", onPageOne: "0 of 5", from: "Search ranking data" }], privacy: "Only your business's numbers and public sources. Never another IDA customer's." },
  cantControl: ["Reviews come only from your clients; IDA can ask, never write one."],
  report: { measured: 1, total: 2, rows: [
    { check: "AI answers", found: "0 of 5 questions, 5 engines", source: SRC, measured: true, flag: null },
    { check: "Social followers", found: "Not measured yet", source: null, measured: false, flag: "Stored, not read for the strategy yet (new reader)." },
  ] },
};

test("A: the chat reads the strategy_flow part and draws the interview card in the chat; anything else is left out", () => {
  assert.deepEqual(readPart({ type: "strategy_flow", piece: "arion", year: 2027 }), { type: "strategy_flow", piece: "arion", year: 2027 });
  assert.equal(readPart({ type: "strategy_flow", piece: "argus", year: 2027 }), null);
  assert.equal(readPart({ type: "strategy_flow", piece: "arion", year: 1999 }), null);
  assert.match(PARTS, /case "strategy_flow":\s*\/\/[^\n]*\n\s*return <PlanInterviewInline piece=\{p\.piece\} year=\{p\.year\} \/>;/);
  assert.match(PARTS, /\|\| p\.type === "strategy_flow" \|\|/, "drawn as a card of its own");
  // The older Research chats: the answer's strategy_flow rides to the message and draws the same card.
  const a = normalizeAnswer({ ok: true, answer: "Your 2027 plan is built from four strategies, and we start with Digital Brand.", strategy_flow: { piece: "arion", year: 2027 } });
  assert.deepEqual(a.strategyFlow, { piece: "arion", year: 2027 });
  assert.equal(normalizeAnswer({ ok: true, answer: "Hello." }).strategyFlow, null);
  assert.match(ASK, /strategyFlow: answer\.strategyFlow \|\| undefined/);
  assert.match(ASK, /m\.strategyFlow && <div className="mt-2"><PlanInterviewInline piece=\{m\.strategyFlow\.piece\} year=\{m\.strategyFlow\.year\} \/>/);
  assert.deepEqual(strategyFlowOf({ piece: "spark", year: 2027 }), { piece: "spark", year: 2027 });
  assert.equal(strategyFlowOf({ piece: "x", year: 2027 }), null);
  assert.equal(FLOW_STARTER(2027), "Let's do my 2027 business plan");
});

test("B: one question at a time with why IDA asks, what IDA has and Approve / Change / Skip; an answer can be changed", () => {
  for (const sel of ['data-action="approve-card"', 'data-action="change-card"', 'data-action="save-card"', 'data-action="skip-card"', 'data-action="reopen-card"', "data-flow-question", "data-flow-card-data", "data-flow-draft"]) assert.ok(FLOW.includes(sel), sel);
  assert.match(FLOW, /Question \{card\.seq\} of \{total\}/);
  assert.equal(FLOW_WORDS.why, "Why IDA asks");
  assert.equal(FLOW_WORDS.has, "What IDA already has");
  assert.equal(FLOW_WORDS.skipNote, "Skip means it is never asked again this year.");
  // Approve is only offered when IDA has a draft; with none the box is empty and the owner types.
  assert.ok(FLOW.includes('{card.draft && !typing && <button type="button" className={BTN} disabled={busy} onClick={() => onDecide("approve")} data-action="approve-card">'));
  assert.match(FLOW, /useState\(!card\.draft\)/);
  assert.equal(cardStatusWords("approved"), "Approved");
  assert.equal(cardStatusWords("skipped"), "Skipped");
  // 20 Nov 2026 (approved MOCKUP_PLAN_INTERVIEW_IN_CHAT): the chat runs every step in order as a CONVERSATION with no
  // other screen (the cards above are the strategy page's tabs, the optional full view); the full view is offered.
  const CHAT = read("src/components/ida/PlanInterview.tsx");
  for (const stage of ['s.stage === "question"', 's.stage === "brief"', 's.stage === "goal"', 's.stage === "watch"', 's.stage === "card"', 's.stage === "track"', 's.stage === "write"', 's.stage === "done"']) assert.ok(CHAT.includes(stage), `${stage} is in the chat`);
  assert.match(CHAT, /data-action="open-full-view">\{W\.openFull\}<\/Link>/);
  assert.doesNotMatch(FLOW, /export function StrategyFlowChatCard/, "the card version of the chat is gone");
});

// D-SBP-QUESTIONS-TOO-ABSTRACT (Brandon's own walk, 20 Nov 2026): "The stats are nice but like what am I supposed to put here."
test("B2: a card shows For example chips under the question; a tap fills the answer box and saves nothing", () => {
  assert.equal(FLOW_WORDS.forExample, "For example");
  assert.ok(FLOW.includes("data-flow-examples"));
  // The tap only fills the box and opens it for editing: the save is still Save my answer.
  assert.ok(FLOW.includes('onClick={() => { setText(e); setTyping(true); }} data-action="use-example"'));
  const chips = FLOW.split("data-flow-examples")[1].split("<CardData")[0];
  assert.ok(!chips.includes("onDecide("), "a chip never decides the card");
  // The chips sit between the question and what IDA already has.
  assert.ok(FLOW.indexOf("data-flow-question") < FLOW.indexOf("data-flow-examples") && FLOW.indexOf("data-flow-examples") < FLOW.indexOf("<CardData card={card} />"));
  // An answer to a question that is no longer asked stays in the list under its own question.
  assert.ok(FLOW.includes("data-flow-retired={r.key}"));
  assert.ok(FLOW.includes("<AnsweredList cards={d.cards} retired={d.retired}"));
  assert.match(FLOW_WORDS.retiredTitle, /Your answer is kept/);
});

test("C: Where you are draws the verdict pills, every source as a link, public sources only, and Not measured yet as such", () => {
  const html = ui.render(ui.AssessBlock, { a: ASSESS });
  assert.match(html, /What&#x27;s working/);
  assert.match(html, />Gaps </);
  assert.match(html, /data-verdict="doing_well"[^>]*>On track</);
  assert.match(html, /data-verdict="focus"[^>]*>Needs attention</);
  assert.match(html, /Source: <span><a[^>]*href="\/app\/services\/arion_seo_ai_search"[^>]*>SEO › AI Search<\/a>/);
  assert.match(html, /Compared with others <span[^>]*>public sources only</);
  assert.match(html, /Never another IDA customer&#x27;s\./);
  assert.match(html, /What we can&#x27;t control/);
  // A number nobody has is drawn as "Not measured yet", never as a number (mutation check).
  assert.match(html, /data-flow-tile="reviews" data-measured="no"/);
  const tile = html.split('data-flow-tile="reviews"')[1].split("</div></div>")[0];
  assert.doesNotMatch(tile.replace(/^[^>]*>/, "").replace(/<[^>]*>/g, " "), /\d/, "no number in an unmeasured tile");
  assert.match(html, /<tr[^>]*data-measured="no"><td[^>]*>Social followers<\/td><td[^>]*><span><span[^>]*>Not measured yet<\/span> Stored, not read/);
  assert.match(html, /Open the full report: all 2 checks, every source, and what IDA could not measure/);
});

test("D: the goal (Accept / Adjust), Who does what (three columns, Ask IA about this), the check-in and writing the plan", () => {
  for (const sel of ['data-action="accept-goal"', 'data-action="adjust-goal"', 'data-action="set-target"', "data-flow-goal-paths", 'data-action="approve-plan-card"', 'data-action="change-plan-card"', 'data-action="skip-plan-card"',
    'data-action="ask-consultant"', 'data-action="make-focus"', 'data-action="keep-watch"', 'data-action="set-check-in"', 'data-action="write-plan"', "data-flow-consultant-note"]) assert.ok(FLOW.includes(sel), sel);
  assert.equal(FLOW_WORDS.askConsultant("IDA"), "Ask IDA about this");
  assert.match(FLOW_WORDS.asked("IDA"), /nothing is billed until you approve/);
  // A consultant card is asked or skipped, never approved into work.
  assert.match(FLOW, /c\.column === "consultant"\s*\?\s*\(plan\.ownConsultant/);
  assert.equal(FLOW_WORDS.write(2027), "Write my 2027 plan from my answers");
  assert.match(FLOW_WORDS.writeNote, /kept as its own version/);
  // The written card says "your earlier plan is still there" only when there is one (production click 20 Nov 2026).
  assert.ok(FLOW.includes('{view.written.keptEarlier ? `${W.keptEarlier} ` : ""}{W.waitsApproval}'));
  // Every AI line is said on the card.
  assert.match(FLOW, /<b>AI usage:<\/b>/);
});

test("E: the Strategic Business Plan starts with the four strategies; no plan is written before the interview", () => {
  assert.match(SBP, /<StartBox year=\{year\} rows=\{page\.start \|\| \[\]\}/);
  // Start opens the interview in the chat (never the run).
  // (22 Nov 2026: the interview opens INSIDE the plan, never a separate chat: D-SBP-LOST-IN-SEPARATE-CHATS.)
  assert.match(SBP, /onStart=\{\(r\) => \(onInterview \? onInterview\(r, year\) : onWork \? onWork\(r\.piece\) : ask\(FLOW_STARTER\(year, r\)\)\)\}/, "the button opens the strategy's interview inside the plan");
  assert.equal(FLOW_STARTER_FOR(2027, { piece: "arion", name: "Digital Brand Strategy" }), "Let's do my 2027 business plan");
  assert.ok(!SBP.includes("function NoPlan"), "the Run it now box is gone (replace means delete)");
  assert.ok(!SBP.includes("BP_WORDS.runFirst"), "no primary Run it now before the interview");
  // The run stays only as the small link, labeled.
  assert.match(SBP, /data-sbp-data-only>\{busy \? "Writing\.\.\." : START_WORDS\.dataOnly\}/);
  assert.equal(START_WORDS.dataOnly, "Write it from my data only");
  assert.equal(START_WORDS.title(2027), "Your 2027 plan is built from four strategies");
  // 20 Nov 2026 (the easy-to-use rule: no system talk in the owner's view): the "AI usage: This page calls no AI" line is gone.
  assert.equal(START_WORDS.usage, undefined);
  assert.match(START_WORDS.intro, /right here inside your plan/);
  // A plan written before the interview says so, and every version is kept.
  assert.match(planStamp({ plan: { id: "p", year: 2027, version: 1, status: "draft", summary: "x", runId: "r", runAt: "2026-11-20T14:25:00Z", label: "Written from your data only, before your interview" }, howCounted: null }), /Draft · version 1 · written .* · Written from your data only, before your interview$/);
  assert.match(versionLineOf({ version: 1, status: "replaced", label: "Written from your data only, before your interview", createdAt: null }), /^Version 1 · Kept, not the current plan · Written from your data only, before your interview$/);
  assert.match(SBP, /data-sbp-plan-version=\{v\.version\}/);
  assert.match(SBP, /<PartsBox parts=\{page\.parts \|\| null\}/);
});

test("F: the strategy page's tabs are the five steps plus Needs you; old links open their new home", () => {
  assert.equal(FLOW_TABS.map((t) => t.label).join(" | "), "Discover | Where you are | Your goal | Who does what | Track | Needs you");
  assert.deepEqual([...FLOW_PIECES], ["arion"], "phase 1: the Digital Brand Strategy");
  assert.equal(flowTabFrom("report"), "assess");
  assert.equal(flowTabFrom("strategy"), "plan");
  assert.equal(flowTabFrom("adjustments"), "track");
  assert.equal(flowTabFrom("needs-you"), "needs-you");
  assert.equal(flowTabFrom(null), "discover");
  assert.match(MP, /\(flow \? FLOW_TABS : PLAN_TABS\)\.map/);
  assert.match(MP, /<StrategyFlowStep piece=\{m\.kind as "arion"\} year=\{flowYear\} step=\{flowTab as FlowStepKey\}/);
  for (const id of ["strategy-step-discover", "strategy-card-decide", "strategy-step-assess", "strategy-goal-accept", "strategy-plan-columns", "strategy-consultant-ask", "strategy-track"]) assert.ok(FLOW.includes(`data-tour="${id}"`), `the tour's ${id}`);
});
