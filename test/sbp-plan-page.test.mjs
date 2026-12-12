// test/sbp-plan-page.test.mjs - THE STRATEGIC BUSINESS PLAN PAGE, BROKEN DOWN (22 Nov 2026), and TOP FIVE THEN THE FULL
// REPORT on the four strategy pages (A-OPS-STRATEGY-LAYOUT).
//
// Brandon, 22 Nov 2026: "there is too much on the business plan page, it needs broken down so that I can see the plan
// and it opens the document then I can see where we stand with our plan and what's going well and what needs
// improving." / "the actual business plan is just a document ... something the consultant would hand in a binder." /
// "it also started a digital brand chat instead of keeping it inside the business plan." 19 Nov: "only doing the top
// five doing well/needs you and opens to a full report."
// Scope SCOPE_STRATEGY_REPORT_LAYOUT_2026-11-19 (every Recommended answer) + mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT v6.
//
//   A  the summary is five things, in order, and nothing else
//   B  top five per column, in LUMEN's order; the short row's one line of change; empty-column words
//   C  the fixed headline numbers per strategy
//   D  GATE D: every feature of the old plan page has a home (the full report or the document); every part of the old
//      Report tab is on the summary or the full report. THE GUARD blocks the switch while a row is missing.
//   E  the plan is a binder document: eight sections, one at a time; Approve / Change something / Download PDF (a real PDF)
//   F  the interview lives inside the plan: Start opens it, sends nothing, makes no chat (D-SBP-PHONE-START-SENDS-
//      STARTER); the old interview chats leave every chat list and their conversation becomes the plan's thread
//   G  the easy-to-use check, as words that must not be on the owner's screen
//
// MUTATION CHECKS (22 Nov 2026, each made once, the named test RED, restored): topFive's cap 6 -> B; rankedColumns
// ignoring rank -> B; the summary drawing <StepsBox -> A; FindingsBox taken out of the full report -> D; openStrategyChat
// sending the starter -> F; listedChats keeping plan chats -> F; makePdf writing each object one byte off in its table -> E.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  HEADLINES, PLAN_HEADLINES, PLAN_PAGE_WORDS, REPORT_WORDS, changeLine, columnCount, findingAnchor, headlineCards, noteLine, planInside, planShowFrom, rankedColumns,
  reportViewFrom, standLines, strategyInside, topFive,
} from "../src/lib/reportLayout.ts";
import { HOME_WORDS, TAG_WORDS, documentBlocks, documentFileName, happeningRows, isPlanChat, planChatFor, planChatRef, planThreadId, planWorkRoute, sinceWords } from "../src/lib/planHome.ts";
import { layoutPages, makePdf, textWidth, winByte, wrapText } from "../src/lib/simplePdf.ts";
import { listedChats, chatsIn, newChat } from "../src/lib/askArgus.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const ASK = read("src/pages/argus/AskArgusPage.tsx");
const BINDER = read("src/components/ida/PlanBinder.tsx");
const WORK = read("src/components/ida/PlanWork.tsx");
const SUMMARY = read("src/components/ida/ReportSummary.tsx");
const PANE = read("src/components/ida/ChatPane.tsx");
const has = (s, ...xs) => xs.every((x) => s.includes(x));
/** The JSX of one branch of the plan page's body, from its opening test to the next branch. */
const between = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `not found: ${a}`); return s.slice(i, j); };

const F = (key, metric, value, previous, unit, verdict, rank, extra = {}) => ({ key, piece: key.split(".")[0], metric, value, previous, unit, verdict, rank, period: "Q4 2026", movement: previous === null ? null : value > previous ? "up" : value < previous ? "down" : "flat", downstreamNote: null, fromPieces: [], words: `${metric}.`, evidence: null, atStake: null, ...extra });
const RUN = [
  F("oliver.jobs_done", "Finished jobs", 28, 41, "count", "focus", 8),
  F("oliver.revenue_billed", "Billed for finished jobs", 11601, 21217, "usd", "focus", 1, { atStake: 9616 }),
  F("oliver.gross_profit", "Gross profit on finished jobs", 5382, 13905, "usd", "focus", 2, { atStake: 8523, downstreamNote: "After STELLA: Wages & Salaries (7100) spending: $2,896 (Q4 2026), up; part of this gap is that cost.", fromPieces: ["stella"] }),
  F("oliver.gross_margin", "Gross margin on finished jobs", 46.4, 65.5, "pct", "focus", 5, { atStake: 2216 }),
  F("oliver.gross_profit_vs_forecast", "Gross profit against the forecast", -6222, null, "usd", "focus", 3, { atStake: 6222 }),
  F("oliver.overdue_invoices", "Money past due", 8138, 4209, "usd", "focus", 4, { atStake: 3929 }),
  F("oliver.return_visits", "Return visits", 2, 0, "count", "focus", 6),
  F("oliver.jobs_no_hours", "Finished jobs with no crew hours logged", 5, 2, "count", "focus", 7),
  F("stella.expense_total", "All expenses in the books", 10266, 12815, "usd", "doing_well", 10, { atStake: 2549 }),
  F("stella.rent", "Rent & Lease (6200) spending", 1600, 1600, "usd", "watch", 9, { atStake: 0 }),
  F("stella.earnings_per_hour.mulch", "Mulch Installation: earnings per hour of all the work", -19.68, -4.89, "usd_per_hour", "watch", 9.5, { atStake: 3477 }),
];

test("A: the summary is five things, top to bottom, and nothing else", () => {
  const sum = between(SBP, 'else if (show === "summary") {', '} else if (show === "doc") {');
  const order = ["data-sbp-stands", "<HeadlineRow cards={headlineCards(PLAN_HEADLINES, page.findings)} />", "<TopFive findings={page.findings}", "<MoreBar inside={planInside("];
  let at = -1;
  for (const part of order) { const i = sum.indexOf(part); assert.ok(i > at, `${part} is on the summary, in order`); at = i; }
  // The header: the plan's name, its status, and the two doors.
  const head = between(SBP, "const shortHead = (", "const head = (");
  assert.ok(has(head, "{BP_WORDS.title(year)}", "PLAN_PAGE_WORDS.status(", "data-sbp-open-plan", "{PLAN_PAGE_WORDS.openPlan}", "data-sbp-work", "{PLAN_PAGE_WORDS.work}"));
  assert.deepEqual([PLAN_PAGE_WORDS.openPlan, PLAN_PAGE_WORDS.work, REPORT_WORDS.planWell, REPORT_WORDS.planFocus, REPORT_WORDS.openFull], ["Open the plan", "Work on it with IDA", "Going well", "Needs improving", "Open the full report"]);
  assert.equal(PLAN_PAGE_WORDS.status({ version: 2, status: "draft" }), "Draft, version 2 · waits for your approval");
  assert.equal(PLAN_PAGE_WORDS.status({ version: 3, status: "approved" }), "Approved, version 3");
  assert.equal(PLAN_PAGE_WORDS.status(null), "Not written yet");
  // NOTHING ELSE: none of the old page's boxes is drawn on the summary.
  for (const gone of ["<StartBox", "<StepsBox", "<UpdatesBox", "<FocusBox", "<StrategiesBox", "<FindingsBox", "<JobsEarn", "<PartsBox", "<SmallAccounts", "data-sbp-run-again", "data-sbp-approve-plan", "{chat}", "BP_TABS", "data-sbp-year"]) {
    assert.ok(!sum.includes(gone), `${gone} is not on the summary`);
  }
  assert.ok(!head.includes("BP_TABS"));
  // The view is in the address, and a step the browser's Back undoes.
  assert.deepEqual(["", "full", "doc", "work", "nope"].map(planShowFrom), ["summary", "full", "doc", "work", "summary"]);
  assert.ok(has(sum, 'go({ show: "full", f: key }, { push: true })', 'go({ show: "full", f: null }, { push: true })'));
  assert.ok(has(SBP, "setParams(p, { replace: !opts.push })", 'go({ show: "doc", sec: null, f: null }, { push: true })'));
});

test("A: Where we stand is the plan's own headline and its lines, shown as written", () => {
  const written = "Your business needs attention: no revenue came in this quarter, so the one focus is growth.\nWhat is wrong: 1 website lead in 90 days.\nThe one focus: winning paying customers; your Growth Strategy is on Focus.\nWhy: costs were $2,555 with no revenue in the books.\nA fifth line.";
  const s = standLines(written);
  assert.equal(s.headline, "Your business needs attention: no revenue came in this quarter, so the one focus is growth.");
  assert.deepEqual(s.lines, ["What is wrong: 1 website lead in 90 days.", "The one focus: winning paying customers; your Growth Strategy is on Focus.", "Why: costs were $2,555 with no revenue in the books."], "at most 3, word for word");
  const old = standLines("Revenue is the problem. Your books show costs of $2,555. A third sentence.");
  assert.deepEqual(old, { headline: "Revenue is the problem.", lines: ["Your books show costs of $2,555."] }, "an older one-paragraph summary: two sentences, a dollar figure never cut");
  assert.deepEqual(standLines(null), { headline: null, lines: [] });
  assert.ok(has(SBP, "data-sbp-stand-headline><b>{stand.headline}</b>", "stand.lines.map((l) =>", "data-sbp-stand-line>{l}</p>"));
});

test("B: top five per column, in LUMEN's order; the count line; the empty words", () => {
  const t = topFive(RUN);
  assert.deepEqual(t.focus.rows.map((f) => f.key), ["oliver.revenue_billed", "oliver.gross_profit", "oliver.gross_profit_vs_forecast", "oliver.overdue_invoices", "oliver.gross_margin"]);
  assert.equal(t.focus.total, 10);
  assert.deepEqual(t.well.rows.map((f) => f.key), ["stella.expense_total"]);
  assert.equal(columnCount(10), "5 of 10 · top five by money at stake");
  assert.equal(columnCount(3), "3 of 3");
  assert.equal(columnCount(0), "");
  assert.deepEqual([REPORT_WORDS.wellEmpty, REPORT_WORDS.focusEmpty], ["Nothing is on track in this run.", "Nothing needs attention in this run."]);
  // An older server sends no rank: Needs attention stays ahead of Keep an eye on, in the written order.
  const unranked = RUN.map(({ rank, ...f }) => f);
  const u = rankedColumns(unranked).focus;
  assert.equal(u[0].key, "oliver.jobs_done");
  assert.ok(u.findIndex((f) => f.verdict === "watch") > u.map((f) => f.verdict).lastIndexOf("focus"));
  // The full report holds every finding.
  const all = rankedColumns(RUN);
  assert.equal(all.well.length + all.focus.length, RUN.length);
  assert.ok(has(SUMMARY, "data-top-empty>{empty}</div>", "columnCount(t[key].total)", "onClick={() => onOpen(f.key)}", "title={REPORT_WORDS.rowTitle}"));
});

test("B: the short row's one line of change, from the finding's own numbers only", () => {
  const by = Object.fromEntries(RUN.map((f) => [f.key, f]));
  assert.equal(changeLine(by["oliver.revenue_billed"]), "down $9,616 from $21,217");
  assert.equal(changeLine(by["oliver.gross_margin"]), "down from 65.5%: about $2,216 less");
  assert.equal(changeLine(by["stella.earnings_per_hour.mulch"]), "down from -$4.89 an hour: about $3,477 less");
  assert.equal(changeLine(by["oliver.return_visits"]), "up from 0");
  assert.equal(changeLine(by["stella.rent"]), "level with $1,600");
  assert.equal(changeLine(by["oliver.gross_profit_vs_forecast"]), "$6,222 short of the forecast");
  assert.equal(changeLine(F("oliver.jobs_vs_forecast", "Finished jobs against the forecast", 3, null, "count", "doing_well", 1)), "3 over the forecast");
  assert.equal(changeLine(F("stella.budget_variance.x", "Rent: against the budget", -250, null, "usd", "focus", 1)), "$250 short of the budget");
  assert.equal(changeLine(F("spark.close_rate", "Deals won", 100, null, "pct", "watch", 1)), "Q4 2026; no earlier number to compare");
  assert.equal(noteLine(by["oliver.gross_profit"]), "IDA's note: Wages & Salaries (7100) spending: $2,896 (Q4 2026), up; part of this gap is that cost.");
  assert.equal(noteLine(by["oliver.jobs_done"]), null);
  assert.equal(findingAnchor("oliver.gross_profit_vs_forecast"), "f-oliver-gross-profit-vs-forecast");
});

test("C: a fixed set of headline numbers per strategy, and the plan's own five", () => {
  assert.deepEqual(HEADLINES.oliver.map((h) => h.label), ["Finished jobs", "Billed for finished jobs", "Gross profit on finished jobs", "Gross margin on finished jobs", "Money past due"]);
  assert.deepEqual(HEADLINES.spark.map((h) => h.label), ["New customers, all sources", "Paid by new customers", "Win rate", "Cost per new customer"]);
  assert.deepEqual(HEADLINES.arion.map((h) => h.label), ["Form leads from your website", "Leads from your Google profile", "Leads from social", "Google reviews", "Average stars"]);
  assert.deepEqual(HEADLINES.stella.map((h) => h.label), ["All revenue in the books", "All expenses in the books", "Net profit in the books", "All jobs: earnings per hour of all the work"]);
  const cards = headlineCards(HEADLINES.oliver, RUN);
  assert.deepEqual(cards.map((c) => [c.label, c.big, c.sub]), [
    ["Finished jobs", "28", "down from 41"], ["Billed for finished jobs", "$11,601", "down from $21,217"], ["Gross profit on finished jobs", "$5,382", "down from $13,905"],
    ["Gross margin on finished jobs", "46.4%", "down from 65.5%"], ["Money past due", "$8,138", "up from $4,209"],
  ], "always these five, in this order, whatever the engine wrote first");
  // A number the run does not have is left out; Cost per new customer says so in the mockup's words.
  const spark = headlineCards(HEADLINES.spark, [F("spark.new_customers_total", "New customers, all sources", 6, 3, "count", "doing_well", 1)]);
  assert.deepEqual(spark.map((c) => [c.label, c.big, c.sub]), [["New customers, all sources", "6", "up from 3"], ["Cost per new customer", "Not seen", "no ad spend we can see"]]);
  assert.equal(PLAN_HEADLINES.length, 5);
  assert.ok(has(SUMMARY, "min-[761px]:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]", "grid-cols-1"), "one row on a wide screen, one column on a narrow one");
});

// [row, the old screen's feature (from its code), where it lives now, check]
const FULL = between(SBP, "  } else {\n    body = (\n      <>", "  const full = show ===");
const PLAN_ROWS = [
  [1, "Breadcrumb Ask IDA > Strategic Business Plan; the title", "summary header and full report header", () => has(SBP, "data-sbp-crumb", "data-sbp-title") && SBP.split("data-sbp-crumb").length === 3],
  [2, "Tabs The plan | How it's counted | History", "full report", () => has(SBP, "BP_TABS.map((t) =>", 'data-sbp-tab={t.key}', "<CountedTab page={page}", "<HistoryTab page={page} />", 'show: "full" })')],
  [3, "Year", "full report", () => has(FULL, "data-sbp-year={y}")],
  [4, "Your focus summary + Change", "full report", () => has(FULL, "data-sbp-focus-summary", "{BP_WORDS.focusChange}")],
  [5, "The plan's stamp (status, version, written, period)", "summary (under the headline numbers) and full report", () => has(FULL, "data-sbp-stamp") && has(SBP, "data-sbp-period>{PLAN_PERIOD_WORDS}{planStamp(page)")],
  [6, "Approve the plan", "the document's Summary, and the full report", () => has(FULL, "data-sbp-approve-plan") && has(BINDER, "data-binder-approve", "{HOME_WORDS.approve}") && has(SBP, "approveBusinessPlan(lumen, home.document.planId as string)")],
  [7, "Change something", "the document's Summary (starts your words in the interview's box), and the full report", () => has(FULL, "data-sbp-change-plan") && has(BINDER, "data-binder-change") && has(SBP, "onChange={() => work(null, `${BP_WORDS.change} in my ${BP_WORDS.title(year)}: `)}")],
  [8, "Not now (+ the note and Decide now)", "full report", () => has(FULL, "data-sbp-not-now", "data-sbp-not-now-note", "data-sbp-decide-now")],
  [9, "The four strategies to start, with their interview buttons", "Work on it with IDA (the four strategies with their status); kept in the full report", () => has(FULL, "<StartBox year={year}") && has(WORK, "data-plan-strategy={s.piece}", "{s.words}")],
  [10, "Write it from my data only", "full report", () => has(SBP, "data-sbp-data-only") && has(FULL, "onDataOnly={")],
  [11, "Where the business stands: the summary, the privacy line, how sure", "summary (the headline and its lines); the document; full report (with privacy and how sure)", () => has(FULL, "<Stands page={page} profit={profit} />") && has(SBP, "data-sbp-stand-headline", "page.howCounted?.privacy") && has(BINDER, "data-binder-stand")],
  [12, "The four number cards (revenue, profit, per hour, hours)", "full report", () => has(SBP, 'label="Revenue, 12 months"', 'label="Hours of work, all in"', "data-sbp-cards")],
  [13, "Each strategy's part of the plan", "the document's strategy sections; full report", () => has(FULL, "<PartsBox parts={page.parts || null}") && has(BINDER, "function Strategy(", "IDA, in your products", "Gaps it closes", "What you told IDA")],
  [14, "What each kind of job really earns; a row opens One job type; Back", "full report", () => has(FULL, "<JobsEarn profit={profit}") && has(SBP, "<OneType d={profit} typeKey={typeKey}", "data-sbp-back")],
  [15, "Your actionable plan: Approve / Skip with a reason / Change / Undo / Mark it done; last month's steps", "full report", () => has(FULL, "<StepsBox steps={page.steps}") && has(SBP, "data-sbp-step-approve", "data-sbp-step-done", "data-sbp-last-month")],
  // 8 Dec 2026: its strategy links keep ?old=1 while the old page is walked beside the tabs (lib/planTabs withOld).
  [16, "The four strategies box", "full report", () => has(FULL, "<StrategiesBox strategies={page.strategies.map((s) => ({ ...s, path: withOld(s.path, params.get(\"old\") === \"1\") }))}")],
  [17, "What IDA found, one verdict each, with her notes", "summary (top five each) and full report (all)", () => has(FULL, "<FindingsBox findings={page.findings} />") && has(SBP, "id={findingAnchor(f.key)}", "data-downstream-note", "data-movement")],
  [18, "The small-account rule line", "full report", () => has(FULL, "<SmallAccounts small={page.smallAccounts ?? null} ruleOnly />")],
  [19, "Updates to the platforms: Approve / Change something / note / Decline", "full report", () => has(FULL, "<UpdatesBox updates={page.updates}")],
  [20, "Your focus: Focus / Watch / Off per strategy; the manager offer", "full report", () => has(FULL, "<FocusBox strategies={page.strategies}", "<ManagerOfferBox offer={offer}")],
  [21, "Not read this run", "full report", () => has(FULL, "data-sbp-not-read")],
  [22, "Run again", "full report", () => has(FULL, "data-sbp-run-again")],
  [23, "The Business Manager's chat beside the report", "full report (beside it); Work on it with IDA is the chat", () => has(FULL, "{chat}") && has(ASK, "<StrategicBusinessPlanPage chat={planChat}")],
  [24, "Locked (IDA Ultra), error and loading words", "every view", () => has(SBP, "<LockedBox words={page.gate?.lockedWords || null}", "data-sbp-error", "Loading your {BP_WORDS.crumb}...")],
  [25, "History: every written version, your decisions", "full report > History; the document's Check-ins shows your decisions", () => has(SBP, "function HistoryTab(") && has(BINDER, "Your decisions")],
];
const REPORT_SUM = between(MP, 'if (view === "summary") {', "  return (\n    <div className=\"flex flex-col gap-2.5\" data-manager-report={m.kind} data-report-view=\"full\"");
const REPORT_FULL = between(MP, 'data-report-view="full"', "/**\n * STELLA's Financial Strategy Report");
const REPORT_ROWS = [
  [1, "Stamp: Same run as your Strategic Business Plan; Open the plan; Run again runs all five", "summary, and the top of the full report", () => has(REPORT_SUM, "{stampRow}") && has(REPORT_FULL, "{stampRow}") && has(MP, "data-same-run", "data-open-plan", 'data-action="run-again"')],
  [2, "Number cards", "summary: the headline numbers row", () => has(REPORT_SUM, "<HeadlineRow cards={headlineCards(HEADLINES[m.kind], findings)} />")],
  [3, "On track / Needs attention columns, every finding as a full card", "summary: top five short rows; full report: every finding, full cards", () => has(REPORT_SUM, "<TopFive findings={findings}") && has(REPORT_FULL, 'data-findings="doing-well"', 'data-findings="focus-here"', "well.map((f) => <FindingCard key={f.key} f={f} />)", "focus.map((f) => <FindingCard key={f.key} f={f} />)")],
  [4, "IDA's downstream note box and the Movement line", "summary: one line; full report: unchanged", () => has(SUMMARY, "data-top-note>{note}") && has(SBP, "data-downstream-note", "data-movement")],
  [5, "Empty: No findings for this quarter yet", "summary (and the full report)", () => has(REPORT_SUM, "data-report-empty>{MANAGER_WORDS.reportEmpty}")],
  [6, "Financial: the 5% rule line and the Detailed report of small accounts", "full report", () => has(REPORT_FULL, '<SmallAccounts small={report?.smallAccounts ?? null} />') && !REPORT_SUM.includes("<SmallAccounts")],
  [7, "Not read this run", "full report, this product's own lines", () => has(REPORT_FULL, "data-report-not-read", "notReadWords(report!.notRead)", "REPORT_WORDS.allRead") && !REPORT_SUM.includes("notReadWords")],
  [8, "Financial: What your jobs earn, One job type, Back to the report", "full report (One job type opens the full report)", () => has(REPORT_FULL, "<StellaEarnings typeKey={typeKey} go={go} />") && has(MP, 'const view = typeKey ? "full" : reportViewFrom(params.get("view"));', "data-back-to-report")],
  [9, "Growth: scorecard, each line against its target, monthly reviews", "full report", () => has(REPORT_FULL, "<GrowthResultsTab data={data} go={go} />") && !REPORT_SUM.includes("<GrowthResultsTab")],
  [10, "Operations, Digital Brand: Weeks of the quarter", "full report", () => has(REPORT_FULL, "<PlaybookResultsTab data={data} />") && !REPORT_SUM.includes("<PlaybookResultsTab")],
  [11, "(new) Open the full report / Back to the summary; the address remembers it", "both", () => has(REPORT_SUM, "<MoreBar inside={strategyInside(m.kind,", 'show({ view: "full", f: null })') && has(REPORT_FULL, "<BackToSummary onBack={() => show({ view: null, f: null, type: null })} />") && reportViewFrom("full") === "full" && reportViewFrom(null) === "summary"],
];

test("D: GUARD every feature of the old plan page and of the old Report tab has a home (Gate D: blocks the switch while a row is missing)", () => {
  const missing = [...PLAN_ROWS.map((r) => ["plan", ...r]), ...REPORT_ROWS.map((r) => ["report", ...r])].filter((r) => { try { return !r[4](); } catch { return true; } }).map((r) => `${r[0]} row ${r[1]}: ${r[2]} -> ${r[3]}`);
  assert.deepEqual(missing, []);
  assert.equal(PLAN_ROWS.length, 25);
  assert.equal(REPORT_ROWS.length, 11);
});

test("D: the summary says what is inside the full report", () => {
  assert.equal(strategyInside("stella", { findings: 23, smallAccounts: 10 }), "In the full report: all 23 findings, 10 small accounts, What your jobs earn, and what IDA could not read.");
  assert.equal(strategyInside("oliver", { findings: 10, weeksLabel: "Weeks of Q4 2026" }), "In the full report: all 10 findings, Weeks of Q4 2026, and what IDA could not read.");
  assert.equal(strategyInside("spark", { findings: 5 }), "In the full report: all 5 findings, the Growth scorecard, Each line against its target, Monthly reviews, and what IDA could not read.");
  assert.equal(strategyInside("arion", { findings: 1, hasResults: false }), "In the full report: all 1 finding, and what IDA could not read.");
  assert.equal(planInside({ findings: 31, steps: 5, updates: 2 }), "In the full report: all 31 findings, your 5 plan steps, 2 updates waiting for your yes, the four strategies and your focus, what your jobs earn, how it's counted, and the history.");
});

const DOC = {
  title: "2027 Strategic Business Plan", business: "Example Co", year: 2027, status: "Draft, version 2 · waits for your approval", planId: "p1", version: 2, planStatus: "draft", canApprove: true,
  sections: [
    { key: "summary", label: "Summary", kind: "summary", stand: ["Your business needs attention: revenue is the problem.", "Why: costs were $2,555."], standEmpty: null, goals: [{ piece: "spark", big: "$60,000", label: "revenue", headline: "Your revenue goal for 2027: $60,000" }], goalsEmpty: null, priorities: [{ piece: "spark", name: "Growth", words: "win 3 retainer clients", section: "spark" }], prioritiesEmpty: null },
    { key: "stand", label: "Where you stand", kind: "stand", meta: "From your own numbers", summary: null, needs: [{ key: "a", piece: "oliver", title: "Billed for finished jobs: $11,601", words: "Down.", verdict: "focus", verdictWords: "Needs attention" }], well: [], counts: { needs: 9, well: 0 }, empty: null },
    { key: "arion", label: "Digital Brand", kind: "strategy", piece: "arion", state: "not_started", stateWords: "not started", line: "Not started.", started: false, meta: "Not started yet", goal: null, how: null, told: null, working: [], gaps: [], you: [], ida: [], consultant: [], watchOnly: false, stepsDone: 0, stepsApproved: 0, empty: "Work on this strategy with IDA and its section fills in here." },
    { key: "spark", label: "Growth", kind: "strategy", piece: "spark", state: "done", stateWords: "done", line: "", started: true, meta: "Written from your interview", goal: "Your revenue goal for 2027: $60,000", how: "Win 3 retainer clients.", told: null, working: [], gaps: ["No follow-up"], you: [{ title: "Ask 5 past clients", change: null, text: null }], ida: [{ title: "Follow up every quote", product: "SPARK", change: null, text: null }], consultant: [], watchOnly: false, stepsDone: 0, stepsApproved: 2, empty: null },
    { key: "oliver", label: "Operations", kind: "strategy", piece: "oliver", state: "soon", stateWords: "comes next", line: "Comes next.", started: false, meta: "Comes next", goal: null, how: null, told: null, working: [], gaps: [], you: [], ida: [], consultant: [], watchOnly: false, stepsDone: 0, stepsApproved: 0, empty: "Comes next." },
    { key: "stella", label: "Financial", kind: "strategy", piece: "stella", state: "not_started", stateWords: "not started", line: "", started: false, meta: "Not started yet", goal: null, how: null, told: null, working: [], gaps: [], you: [], ida: [], consultant: [], watchOnly: false, stepsDone: 0, stepsApproved: 0, empty: "Work on this strategy with IDA and its section fills in here." },
    { key: "months", label: "Month by month", kind: "months", months: [{ month: "January 2027", lines: ["Day 5: check-in for Growth."] }], empty: null },
    { key: "checkins", label: "Check-ins", kind: "checkins", rule: "Each month IDA puts what you said beside what your data shows.", empty: null, decisions: [], tracks: [{ piece: "spark", short: "Growth", day: 5, words: "", rows: [{ label: "Revenue", start: "$0", goal: "$60,000" }], changes: [], waiting: 0 }] },
  ],
};

test("E: the plan is a binder: eight sections, one at a time; Approve, Change something, Download PDF", () => {
  assert.ok(has(BINDER, 'role="tablist"', "data-binder-tab={s.key}", 'role="tabpanel"', "data-binder-page={cur.key}", "<Page doc={doc} s={cur}"), "one section on screen at a time");
  assert.ok(has(BINDER, "data-binder-approve", "data-binder-change", "data-binder-download", "savePdf(makePdf(documentBlocks(doc)"));
  assert.ok(has(BINDER, "{doc.canApprove && <button"), "Approve only when there is a draft to approve");
  assert.deepEqual([HOME_WORDS.approve, HOME_WORDS.change, HOME_WORDS.download], ["Approve the plan", "Change something", "Download PDF"]);
  assert.ok(has(BINDER, "overflow-x-auto", "min-[641px]:flex-col"), "the section tabs are a row on a phone, a column beside the page on a computer");
  assert.ok(has(BINDER, "{s.state !== \"soon\" && <div"), "a strategy that comes next offers nothing to start");
  // The document opens as its own view, with the way back top left.
  const doc = between(SBP, '} else if (show === "doc") {', '  else if (tab === "counted")');
  assert.ok(has(doc, "<BackToSummary onBack={() => go({ show: null, sec: null })} />", "<PlanBinder doc={home.document}"));
  assert.ok(!doc.includes("<StepsBox") && !doc.includes("<FindingsBox"), "not stacked on the page");
  const blocks = documentBlocks(DOC);
  assert.deepEqual(blocks.filter((b) => b.kind === "heading").map((b) => b.text), ["Summary", "Where you stand", "Digital Brand", "Growth", "Operations", "Financial", "Month by month", "Check-ins"]);
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "$60,000 revenue"));
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "1. Growth: win 3 retainer clients"));
  assert.ok(blocks.some((b) => b.kind === "bullet" && b.text === "SPARK: Follow up every quote"));
  assert.equal(documentFileName(DOC), "2027-strategic-business-plan-example-co.pdf");
});

test("E: Download PDF makes a real PDF file, in the browser, from the words on screen", () => {
  const bytes = makePdf(documentBlocks(DOC), { title: DOC.title, footer: "2027 Strategic Business Plan · Example Co" });
  const text = Buffer.from(bytes).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4\n") && text.trimEnd().endsWith("%%EOF"));
  const xref = Number(/startxref\n(\d+)\n/.exec(text)[1]);
  assert.equal(text.slice(xref, xref + 4), "xref", "the cross-reference table is where the file says it is");
  const n = Number(/xref\n0 (\d+)\n/.exec(text)[1]);
  const offsets = [...text.slice(xref).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  assert.equal(offsets.length, n - 1);
  offsets.forEach((o, i) => assert.equal(text.slice(o, o + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`, `object ${i + 1} is at its offset`));
  for (const m of text.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) assert.equal(m[2].length, Number(m[1]), "each page's length is its real length");
  assert.ok(text.includes("(2027 Strategic Business Plan) Tj") && text.includes("/BaseFont /Helvetica-Bold"));
  const pages = (text.match(/\/Type \/Page /g) || []).length;
  assert.equal(pages, 8, "each section starts its own page");
  assert.ok(text.includes(`Page 8 of ${pages}`));
  // Words wrap inside the page; quotes, dashes and money survive; a character the font lacks is a "?".
  assert.ok(wrapText("word ".repeat(60), 10.5, false, 484).every((l) => textWidth(l, 10.5, false) <= 484));
  assert.deepEqual([winByte("A"), winByte("’"), winByte("é"), winByte("中")], [65, 0x92, 0xe9, 63]);
  assert.equal(layoutPages([{ kind: "para", text: "(a) \\ b" }])[0].includes("(\\(a\\) \\\\ b) Tj"), true, "brackets and backslashes are escaped");
  assert.equal(layoutPages(Array.from({ length: 40 }, (_, i) => ({ kind: "para", text: `Line ${i}` }))).length, 2, "a long section runs onto the next page");
});

test("F: the interview lives inside the plan: Start opens it, sends nothing and makes no chat (D-SBP-PHONE-START-SENDS-STARTER)", () => {
  const open = between(ASK, "const openStrategyChat = (ref: StrategyFlowRef) => {", "const openInterview =");
  // 7 Dec 2026 (the plan as pills + seven tabs): on the new screen the interview opens in the Ask IDA panel
  // (?panel=interview); the old page (?old=1) and the old work view keep the address they had.
  // 8 Dec 2026: planHere is the plan's address, with ?old=1 kept while the old page is walked beside the tabs.
  assert.ok(has(open, 'navigate(oldPlan || workView ? planWorkRoute(planHere, ref.piece, ref.year) : planTabsRoute(ref.piece, "strategy", { panel: "interview", year: ref.year ? String(ref.year) : null }));'));
  for (const never of ["askInPlan", "send(", "newChat(", "claimDraft", "FLOW_STARTER", "doOn", "width", "markStrategyChat"]) assert.ok(!open.includes(never), `opening a strategy never touches ${never}`);
  assert.equal(planWorkRoute("/app/services/argus_chat?view=plan", "spark", 2027), "/app/services/argus_chat?view=plan&show=work&piece=spark&year=2027");
  assert.equal(planWorkRoute("/app/services/argus_chat?view=plan", null), "/app/services/argus_chat?view=plan&show=work");
  // The interview is drawn under the plan's header, on the plan's own thread, with or without the doing chat.
  const work = between(ASK, "{workView ? (", ") : planView ? (");
  assert.ok(has(work, "<PlanWorkHead home={home} piece={workPiece}", "chat={threadRef}", "strategy={workStrategy}", "onStrategy={openStrategyChat}", "onInterviewView={loadHome}", "<PlanInterviewInline key={threadRef.id} piece={workPiece} year={planYear} />"));
  assert.ok(!work.includes("autoAsk") && !work.includes("onAsked"), "nothing is asked for the owner, and no chat is made when they type");
  assert.equal(planThreadId(2027, "arion"), "plan-2027-arion");
  assert.ok(has(ASK, "const workOn = workView || interviewPanel;", "const activeRef = workOn ? threadRef : doChatRef;", "adoptPlanThread(planApi, planYear, workPiece, { conversationId: cid })"));
  // The plan's header: the four strategies with their status, the five steps, one line; the right pane's tab.
  assert.ok(has(WORK, "data-plan-strategy={s.piece}", "data-plan-step={st.state}", "data-plan-now>{cur.line}", "<PlanMode mode=\"work\""));
  assert.ok(has(PANE, '{happening && tabBtn("prog", PANE_WORDS.prog)}', "data-pane-happening"));
  assert.ok(has(ASK, "happening={workView && home && !home.locked && home.happening ? <PlanHappening"));
  assert.deepEqual(TAG_WORDS, { waiting: "Waiting on you", running: "Running", done: "Done", held: "Not started yet" });
  assert.equal(sinceWords("2026-11-21T10:00:00.000Z"), "since Nov 21");
  const rows = happeningRows({ items: [{ state: "done", words: "a" }, { state: "running", words: "b" }, { state: "waiting", words: "c" }, ...Array.from({ length: 6 }, (_, i) => ({ state: "done", words: `d${i}` }))], after: null, running: 1 });
  assert.deepEqual(rows.rows.map((r) => r.state).slice(0, 2), ["waiting", "running"], "what waits on you is first");
  assert.equal(rows.rows.length + rows.more, 9); assert.equal(rows.rows.length, 6, "the pane never becomes a long list");
});

test("F: the old interview chats leave every chat list; their conversation becomes the plan's thread", () => {
  const now = "2026-11-22T10:00:00.000Z";
  let s = { chats: [], projects: [] };
  s = newChat(s, { id: "c1", now, doer: true, title: "December blog posts" });
  s = newChat(s, { id: "c2", now, doer: true, title: "2027 plan: Digital Brand", strategy: { piece: "arion", year: 2027 } });
  s = newChat(s, { id: "c3", now, doer: true, title: "2027 plan: Growth" }); // an older chat, found by its name
  s = newChat(s, { id: "c4", now, doer: true, title: "2027 plan: Financial" }); // a dead chat: never reached the server
  s = { ...s, chats: s.chats.map((c) => (c.id === "c2" ? { ...c, do_conversation_id: "11111111-1111-4111-8111-111111111111" } : c.id === "c3" ? { ...c, do_conversation_id: "22222222-2222-4222-8222-222222222222", project_id: "p1" } : c)) };
  assert.deepEqual(listedChats(s).map((c) => c.id), ["c1"], "only the real chat is listed");
  assert.deepEqual(chatsIn(s, "p1"), [], "not under a project either");
  assert.equal(s.chats.length, 4, "nothing is deleted: the chats stay in the document");
  assert.deepEqual(planChatRef(s.chats.find((c) => c.id === "c3")), { piece: "spark", year: 2027 });
  assert.equal(isPlanChat({ title: "Plan my 2027 budget", strategy: null }), false);
  assert.equal(isPlanChat({ title: "2027 plan: Digital Brand ideas", strategy: null }), false, "only the interview's own name");
  assert.equal(planChatFor(s.chats, "arion", 2027).do_conversation_id, "11111111-1111-4111-8111-111111111111");
  assert.equal(planChatFor(s.chats, "spark", 2027).id, "c3");
  assert.equal(planChatFor(s.chats, "stella", 2027).id, "c4");
  assert.equal(planChatFor(s.chats, "oliver", 2027), null);
  assert.equal(planChatFor(s.chats, "arion", 2026), null);
  assert.ok(has(ASK, "adoptPlanThread(planApi, planYear, workPiece, { conversationId: oldPlanChat.do_conversation_id ?? null, chatId: oldPlanChat.id, title: oldPlanChat.title })"));
  // A saved place that still points at an interview's old chat opens the plan.
  // 8 Dec 2026: with the tabs switched off (VITE_SBP_TABS) it opens the interview inside the old page, as it did.
  assert.ok(has(ASK, "const ref = planChatRef(chat);", "navigate(SBP_TABS ? planTabsRoute(ref.piece, \"strategy\", { panel: \"interview\", year: ref.year ? String(ref.year) : null }) : planWorkRoute(chatViewRoute(\"plan\"), ref.piece, ref.year), { replace: true });"));
});

test("G: the easy-to-use check: no system talk on the owner's screens", () => {
  const screens = [BINDER, WORK, SUMMARY].join("\n").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const words = [...Object.values(HOME_WORDS), ...Object.values(TAG_WORDS), ...Object.values(REPORT_WORDS), PLAN_PAGE_WORDS.openPlan, PLAN_PAGE_WORDS.work, PLAN_PAGE_WORDS.standEmpty, PLAN_PAGE_WORDS.noRun].join(" | ");
  for (const bad of [/\btenant\b/i, /\bthread\b/i, /\bLUMEN\b/, /\bendpoint\b/i, /\bpayload\b/i, /\bflow view\b/i, /\bconversation id\b/i, /—/]) {
    assert.ok(!bad.test(words), `${bad} is not in the words`);
    assert.ok(!bad.test(screens.replace(/import[^;]+;/g, "")), `${bad} is not on the screens`);
  }
});
