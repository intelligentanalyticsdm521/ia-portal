// test/plan-interview-ops-fin.test.mjs - OPERATIONS AND FINANCIAL IN THE PLAN INTERVIEW CHAT (A-SBP-OPS-FIN-FLOW, 22 Nov
// 2026). The same approved chat (walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html) now runs all four strategies; the
// questions, goals and rules are LUMEN's (scope SCOPE_STRATEGY_CONSULTANT_FLOW_2026-11-20 sections 4.3 to 4.6).
//   O  all four interviews open in their own chat; the typed starters; a Front Desk business reads "comes next"
//   G  a goal in percent (Operations) and in dollars (Financial), worded as a goal
//   C  the check-in: "You said" beside "Your data shows", ONE change at a time, the owner's yes or no (rule 4.6.2)
//   B  books first: the plan is not written while invoices are missing from the books; Read my books again
//   D  Gate D: the Operations and Financial strategy PAGES keep their tabs (nothing dropped)
//   E  easy to use: one thing at a time, no system talk
// MUTATION CHECKS (22 Nov 2026, each made once, the named test RED, restored): CHAT_PIECES without stella -> "O";
// goalOffer ignoring entry.suffix -> "G"; stageOf skipping "check" -> "C"; stageOf ignoring writeBlock -> "B";
// FLOW_PIECES with oliver -> "D".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkOf, checkReplyWords, goalOffer, hintOf, progressNote, stageOf, targetFromReply, docsToCome } from "../src/lib/planInterview.ts";
import { PLAN_TABS } from "../src/lib/managers.ts";
import { CHAT_PIECES, FLOW_PIECES, FLOW_STARTER_FOR, findStrategyChat, strategyChatTitle, strategyStarterOf } from "../src/lib/strategyFlow.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DONE = { total: 8, answered: 8, withData: 3, done: true, currentKey: null, cards: [{ key: "ops_goal", seq: 1, question: "What's the one thing that would make next year run smoother?", why: "w", feeds: "", data: [], draft: null, examples: [], status: "changed", answer: "Getting paid faster", decidedBy: null, decidedAt: null }] };
const change = (status) => ({ was: "You said: December is crazy", now: "Plan for June and July as your busiest months", why: "Your finished jobs in the last 12 months peak in June and July. What you said stays in your answers.", status, decidedBy: null, decidedAt: null });
const row = (key, agree, status = "waiting") => ({ key, label: "Your busiest months", said: "December is crazy", data: "June and July had the most finished jobs (18 and 17)", source: { label: "Insights › Overview", path: "/app/services/oliver_ia_insights_health" }, agree, change: agree ? null : change(status) });
const flow = (over = {}) => ({
  enabled: true, piece: "oliver", year: 2027, name: "Operations Strategy", discover: DONE, brief: { text: "b", source: "ida", written: true }, documents: [], assess: { tiles: [], oneLine: "x" },
  goal: { status: "accepted", headline: "Your margin goal for 2027: keep 45% of what you bill after crew pay and job costs (today 35%)", needsTarget: false, target: { marginPct: 45, source: "you_said" }, entry: { value: 45, prefix: null, suffix: "%", min: 1 }, suggested: null, inputs: [], paths: [], supporting: [] },
  plan: { watchOnly: false, watchKept: false, cards: [], current: null, decided: 3, total: 3, done: true, removed: [], consultantNote: "", ownConsultant: false, skipReasons: [], watchWords: null },
  track: { set: true, day: 5, dayChoices: [1, 5, 10, 15], suggestedDay: 1, rows: [], monthsNote: "", rule: "", words: "", happened: { approved: [], skipped: [], asked: [] }, compare: [] },
  written: null, writeBlock: null, ...over,
});

test("O: all four interviews open in their own chat; a typed starter opens the right one", () => {
  assert.deepEqual([...CHAT_PIECES], ["arion", "spark", "oliver", "stella"]);
  assert.equal(FLOW_STARTER_FOR(2027, { piece: "oliver", name: "Operations Strategy" }), "Let's do my Operations Strategy for 2027");
  assert.deepEqual(strategyStarterOf("Let's do my Operations Strategy for 2027"), { piece: "oliver", year: 2027 });
  assert.deepEqual(strategyStarterOf("let's do my financial strategy for 2027"), { piece: "stella", year: 2027 });
  assert.equal(strategyChatTitle(2027, "Operations Strategy"), "2027 plan: Operations");
  assert.equal(strategyChatTitle(2027, "Financial Strategy"), "2027 plan: Financial");
  const chats = [{ id: "o", title: "2027 plan: Operations", strategy: { piece: "oliver", year: 2027 } }, { id: "f", title: "Let's do my Financial Strategy for 2027" }];
  assert.equal(findStrategyChat(chats, { piece: "stella", year: 2027 }, "Financial Strategy").id, "f");
  assert.equal(findStrategyChat(chats, { piece: "oliver", year: 2027 }, "Operations Strategy").id, "o");
  // A Front Desk business: LUMEN answers soon with its own words, and the chat says them (nothing else is drawn).
  const soon = { enabled: true, soon: true, piece: "oliver", year: 2027, name: "Operations Strategy", message: "The Operations interview for an OLIVER Front Desk business comes next: its questions are being written for shops, salons and spas. Your other strategies are open now." };
  assert.equal(stageOf(soon), "off");
  assert.match(read("src/components/ida/PlanInterview.tsx"), /v\.lockedWords \|\| v\.message \|\|/, "the chat shows the server's words for a strategy that comes next");
  assert.deepEqual(docsToCome(flow({ piece: "stella", name: "Financial Strategy", discover: { ...DONE, done: false, total: 9 } })), ["Your brief shows here after question 9.", "Your 2027 Financial plan shows here once the plan cards are decided."]);
});

test("G: the goal is worded as a goal, in percent for Operations and in dollars for Financial", () => {
  const open = flow({ goal: { status: "open", headline: "Your margin goal for 2027: set your goal", needsTarget: true, target: null, ask: "What's your goal for 2027: of every $100 you bill, how many dollars should be left after crew pay and job costs?", entry: { value: 40, prefix: null, suffix: "%", min: 1 }, suggested: { value: 40, words: "40%", why: "About 5 points above the 35% your finished jobs left in the last 12 months." }, inputs: [], paths: [], supporting: [] } });
  assert.deepEqual(goalOffer(open), { value: 40, label: "Use 40%", words: "40%", why: "About 5 points above the 35% your finished jobs left in the last 12 months.", set: false });
  assert.deepEqual(goalOffer(flow()), { value: 45, label: "Use 45%", words: "Your margin goal for 2027: keep 45% of what you bill after crew pay and job costs (today 35%)", why: null, set: true });
  assert.equal(targetFromReply("45%"), 45);
  const fin = flow({ piece: "stella", name: "Financial Strategy", goal: { status: "open", headline: "Your profit goal for 2027: $20,000 after paying yourself $60,000", needsTarget: false, target: { goalCents: 2000000, source: "you_said" }, entry: { value: 20000, prefix: "$", min: 1 }, suggested: null, inputs: [], paths: [], supporting: [] } });
  assert.deepEqual(goalOffer(fin), { value: 20000, label: "Use $20,000", words: "Your profit goal for 2027: $20,000 after paying yourself $60,000", why: null, set: true });
  assert.equal(targetFromReply("$30,000"), 30000);
  for (const g of [goalOffer(open), goalOffer(flow()), goalOffer(fin)]) assert.doesNotMatch(`${g.label} ${g.words}`, /\btarget\b|your number/i);
});

test("C: the check-in puts You said beside Your data shows, one change at a time; nothing changes without the owner's yes", () => {
  assert.equal(checkOf(flow()), null);
  assert.equal(stageOf(flow()), "write");
  const two = flow({ track: { ...flow().track, compare: [row("services_pricing", true), row("planned_time", false, "approved"), row("seasons", false), row("other", false)] } });
  assert.equal(stageOf(two), "check", "a change waits: it is asked before the plan is written");
  assert.equal(checkOf(two).key, "seasons", "ONE at a time, in order; a decided one is not asked again");
  assert.equal(progressNote(two, "check"), "your check-in");
  assert.equal(hintOf("check"), "Reply to IDA…");
  assert.equal(stageOf(flow({ track: { ...flow().track, set: false, compare: [row("seasons", false)] } })), "track", "the day is picked first");
  assert.equal(stageOf(flow({ track: { ...flow().track, compare: [row("seasons", false, "declined")] } })), "write");
  assert.equal(stageOf(flow({ written: { planId: "p", version: 1, year: 2027, at: null, label: "", path: "" }, track: { ...flow().track, compare: [row("seasons", false)] } })), "check", "a new disagreement after the plan is written is still asked");
  assert.equal(checkReplyWords("approved"), "Yes, change it");
  assert.equal(checkReplyWords("declined"), "Keep what I said");
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /You said:/);
  assert.match(ui, /Your data shows:/);
  assert.match(ui, /data-action="check-approve"/);
  assert.match(ui, /data-action="check-decline"/);
  assert.match(read("src/lib/strategyFlow.ts"), /\/track\/changes\/\$\{encodeURIComponent\(key\)\}/, "the decision goes to LUMEN's check-in route");
});

test("B: books first: the plan is not written while the books miss invoices; Read my books again reads fresh", () => {
  const block = { key: "books_incomplete", words: "I can't write your Financial plan yet. From 1 Jul to 22 Nov 2026 you billed $164.98 in OLIVER and your books show $0.00 of revenue: 3 invoices are not in your books yet. A plan from incomplete books is wrong. Post them in your books, then press Read my books again.", action: "Read my books again", source: { label: "Ledger › Transactions", path: "/app/services/stella_ledger_transactions" } };
  const v = flow({ piece: "stella", name: "Financial Strategy", writeBlock: block });
  assert.equal(stageOf(v), "blocked");
  assert.equal(progressNote(v, "blocked"), "your books first");
  assert.equal(stageOf({ ...v, writeBlock: null }), "write");
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /s\.stage === "blocked"/);
  assert.match(ui, /getFlow\(a, piece, year, true\)/, "Read my books again asks LUMEN for a fresh read");
  assert.match(ui, /data-action="read-again"/);
  const blocked = ui.slice(ui.indexOf('s.stage === "blocked"'), ui.indexOf('s.stage === "write"'));
  assert.doesNotMatch(blocked, /writePlanFromFlow/, "no Write button while blocked");
});

test("D: Gate D: the Operations and Financial strategy pages keep their own tabs; only Digital Brand's page runs the five steps", () => {
  assert.deepEqual([...FLOW_PIECES], ["arion"]);
  const page = read("src/pages/insights/ManagerPlanPage.tsx");
  assert.match(page, /const flow = FLOW_PIECES\.includes\(m\.kind as \(typeof FLOW_PIECES\)\[number\]\);/);
  // The four tabs every strategy page has had since 17 Nov (Report, Strategy, Adjustments, Needs you) are still drawn.
  assert.deepEqual(PLAN_TABS.map((t) => t.label), ["Report", "Strategy", "Adjustments", "Needs you"]);
  assert.match(page, /\(flow \? FLOW_TABS : PLAN_TABS\)\.map/);
  assert.match(page, /planTabFrom\(params\.get\("tab"\)\)/);
  // Every part those tabs hold is still drawn, with Financial's own report parts (Gate D row 16).
  for (const part of ["<ReportTab ", "<AdjustmentsTab ", "<SmallAccounts ", "What your jobs earn"]) assert.ok(page.includes(part), part);
  const ui = read("src/components/ida/PlanInterview.tsx");
  assert.match(ui, /v\.path && FLOW_PIECES\.includes\(piece\) &&/, "Open the full view only where the page has the five steps");
});

test("E: easy to use: one thing at a time and no system talk in the new parts", () => {
  const ui = read("src/components/ida/PlanInterview.tsx");
  const part = ui.slice(ui.indexOf('s.stage === "check"'), ui.indexOf('s.stage === "done"'));
  assert.ok(part.length > 200);
  assert.doesNotMatch(part.replace(/data-[a-z-]+="[^"]*"|className=\{?[^\s>]+\}?/g, ""), /\b(tenant|facts_json|writeBlock\.key|409|LUMEN|oliver-api|model|credit|token)\b/);
  assert.doesNotMatch(part, /\.map\(\(r\)/, "one change on screen, never a list of them");
});
