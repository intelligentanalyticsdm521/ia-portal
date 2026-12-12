// test/profit-plan.test.mjs - IDA Ultra's Profit Analyst, the Portal (approved by Brandon 17 Nov 2026:
// walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, every question on its Recommended answer; scope
// SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17 sections 6 to 9).
//
//   Ledger & Reporting > Insights > Profit plan (key stella_ia_insights_books_plan), four tabs as drawn,
//   the one line on Margins and Service profitability (the link for Ultra only), Home's Needs you lines,
//   the Trends Unit Economics section, the locked card (the server's words, never a price).
//
// MUTATION CHECKS (broken on purpose, seen red, restored):
//   P1 profitState stops reading `locked`                              -> "the answers in the contract's order" RED
//   P2 rankingRows stops sorting by profit per hour                    -> "the ranking" RED
//   P3 madeOf says "estimated" whatever the drive setting              -> "what the numbers are made of" RED
//   P4 ProfitPlanNeedsYou reads without the managers switch            -> "Home: Needs you" RED
//   P5 the ranking table loses its "Calls and emails per job won" column -> "What your jobs earn: as drawn" RED
//   P6 (D-PROFIT-ANALYST-NO-HOURS-ZERO-CREW, 18 Nov) sureLine ignores sure.crewHours -> "How sure IDA is: where the crew hours came from" RED
//   P7 the ranking drops the "estimated" mark                          -> render "a row marked estimated" RED
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  PROFIT_TABS, PROFIT_PLAN_KEY, PROFIT_PLAN_ROUTE, ULTRA_UPGRADE_ROUTE, PP_WORDS, MINUTE_FIELDS, DEFAULT_SKIP_REASONS,
  profitTabFrom, profitState, isUltraOpen, subLine, rankingRows, worstType, tooFewWords, barWidth, money, hrs,
  waterfallRows, hourRows, oldMarginLine, lostQuotesLine, touchesLine, madeOf, sureLine, crewHoursLine, crewMadeOf, planBoxTitle, approvedCountWords,
  approvedPill, skippedPill, changeStarter, lastMonthDone, headlineLinks, needsYouLine, trendReport, TREND_SECTION,
} from "../src/lib/profitPlan.ts";
import { STELLA_DASHBOARDS } from "../src/analytics/stellaDashboards.ts";
import { stellaData } from "../src/analytics/insightsData.ts";
import { areaVisuals, withReportDataPoints } from "../src/analytics/insightsBI.ts";
import { categoryOf } from "../src/analytics/reportCategories.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const T = (o) => ({
  key: "x", name: "X", jobs: 10, ranked: true, rank: 1, tooFew: false, revenue: 1000, avgPrice: 100, crewPay: 300, costs: 100, mileage: 20, cardFees: 30, leadSpend: 40, overhead: 60, returnCost: 0, profit: 450,
  profitPerHour: 20, profitPerJob: 45, margin: 45, effortHours: 22.5, effortPerJob: 2.25, crewHours: 15, crewPerJob: 1.5, driveHours: 3, sellHours: 3, officeHours: 1, returnHours: 0.5,
  calls: 12, emails: 20, visits: 0, touchesPerWin: 3.2, quotes: 14, quotesWon: 10, quotesLost: 4, winPct: 71, daysToPaid: 9,
  hoursLogged: { n: 9, of: 10 }, driveRecorded: { n: 6, of: 10 }, driveEstimated: 4, oldMarginPct: 78, ...o,
});

test("four tabs in the mockup's order; What your jobs earn opens first", () => {
  assert.deepEqual(PROFIT_TABS.map((t) => t.label), ["What your jobs earn", "One job type", "Your plan", "How it's counted"]);
  assert.equal(profitTabFrom(null), "earn");
  assert.equal(profitTabFrom("counted"), "counted");
  assert.equal(profitTabFrom("results"), "earn");
  assert.equal(PROFIT_PLAN_KEY, "stella_ia_insights_books_plan", "the catalog key is kept, never a new one");
  assert.equal(PROFIT_PLAN_ROUTE, "/app/services/stella_ia_insights_books_plan");
});

test("the answers in the contract's order: off, locked, undecided, no jobs, ready (P1)", () => {
  assert.equal(profitState(null), "off");
  assert.equal(profitState({ enabled: false, message: "x" }), "off");
  assert.equal(profitState({ enabled: true, locked: true, words: {} }), "locked");
  assert.equal(profitState({ enabled: true, locked: true, noJobs: true }), "locked", "locked before no jobs");
  assert.equal(profitState({ enabled: true, undecided: true }), "undecided");
  assert.equal(profitState({ enabled: true, locked: false, noJobs: true }), "nojobs");
  assert.equal(profitState({ enabled: true, locked: false }), "ready");
  assert.equal(isUltraOpen({ enabled: true, locked: false }), true);
  assert.equal(isUltraOpen({ enabled: true, locked: true }), false);
  assert.equal(isUltraOpen({ enabled: false }), false);
  assert.equal(isUltraOpen({ enabled: true }), false, "locked must be said false, not left out");
});

test("the line under the title (Checked ... left out when null)", () => {
  assert.equal(subLine({ period: { label: "Dec 2025 to Nov 2026" }, checked: { on: "2026-11-01", next: "2026-12-01" } }),
    "Your Finance Manager, part of IDA Ultra. Last 12 months, Dec 2025 to Nov 2026. Checked 1 Nov; next check 1 Dec.");
  assert.equal(subLine({ period: { label: "Dec 2025 to Nov 2026" }, checked: { on: null, next: "2026-12-01" } }),
    "Your Finance Manager, part of IDA Ultra. Last 12 months, Dec 2025 to Nov 2026.");
});

test("the ranking: ranked rows by profit per hour, then Too few to judge; the worst type names the headline link (P2)", () => {
  const types = [T({ key: "a", name: "A", profitPerHour: 5 }), T({ key: "b", name: "B", profitPerHour: 30 }), T({ key: "c", name: "C", ranked: false, tooFew: true, rank: null, jobs: 3 }), T({ key: "d", name: "D", profitPerHour: -0.63 })];
  const r = rankingRows(types);
  assert.deepEqual(r.ranked.map((t) => t.key), ["b", "a", "d"]);
  assert.deepEqual(r.tooFew.map((t) => t.key), ["c"]);
  assert.equal(worstType(types).key, "d");
  assert.equal(tooFewWords({ jobs: 3 }, 8), "Too few to judge (3 jobs; needs 8)");
  assert.deepEqual(headlineLinks(types, 5), { math: "Show the math for D", mathKey: "d", plan: "See the plan (5 steps)" });
  assert.equal(headlineLinks([], null).math, null);
  assert.equal(barWidth(30, 30), 80);
  assert.equal(barWidth(-0.63, 30) >= 2, true);
  assert.equal(money(-0.63, true), "-$0.63");
  assert.equal(money(30250), "$30,250");
  assert.equal(hrs(29.44), "29.4 h");
});

test("One job type: the money rows and the hours rows in the mockup's order, the lines (P3)", () => {
  const t = T({});
  assert.deepEqual(waterfallRows(t).map((r) => r.label), ["Crew pay (incl. drive time)", "Materials and job costs", "Mileage", "Card fees", "Lead spend", "Share of overhead"]);
  assert.deepEqual(hourRows(t).map((r) => r.label), ["Crew on the job", "Driving", "Selling (calls, emails, quote visits)", "Office (reminders, scheduling)", "Return visits"]);
  assert.equal(oldMarginLine(t), "What Operations > Insights > Service profitability says today for this service: 78% margin (it counts crew pay at the hourly rate only).");
  assert.equal(oldMarginLine({ oldMarginPct: null }), null);
  assert.equal(lostQuotesLine(t, { call: 10, email: 5, visit: 45, reminder: 5, schedule: 4 }), "Selling time counts 4 lost quotes too: the work to win a job includes the ones you did not win. Your minutes: a call 10, an email 5, a quote visit 45");
  assert.equal(touchesLine(t), "12 calls, 20 emails");
  assert.equal(touchesLine({ calls: 1, emails: 2, visits: 3 }), "1 calls, 2 emails, 3 quote visits");
  const est = madeOf(t, { drive: "estimate", overhead: "hours" });
  assert.deepEqual(est.map((r) => r.k), ["Money", "Crew", "Driving", "Costs", "Selling", "Leads", "Overhead"]);
  assert.match(est[2].v, /the rest estimated from the distance between that day's jobs/);
  assert.match(madeOf(t, { drive: "leave", overhead: "revenue" })[2].v, /the rest left out\./);
  assert.equal(madeOf(t, { drive: "leave", overhead: "revenue" })[6].v, "Shared by money collected (as Allocations does today)");
  assert.equal(est[1].v, "Hours on the Job Board x each worker's pay (hourly, per job, or salary). Hours logged on 9 of 10 jobs.");
});

test("How sure IDA is", () => {
  const s = sureLine({ hoursLogged: { n: 648, of: 688 }, driveRecorded: { n: 444, of: 688 }, driveMode: "estimate", notSet: { n: 12 } });
  assert.equal(s.text, "Hours logged on 648 of 688 finished jobs (94%). Drive time recorded on 444 of 688 (65%); the rest estimated from the distance between the day's jobs.");
  assert.equal(s.notSet, "12 jobs have no service set, so they are left out of the ranking:"); // 17 Nov 2026, item 7
  assert.equal(sureLine({ hoursLogged: { n: 1, of: 1 }, driveRecorded: { n: 0, of: 1 }, driveMode: "leave", notSet: { n: 0 } }).notSet, null);
});

test("Your plan: the box, the pills, Change's starter, last month", () => {
  assert.equal(planBoxTitle("December"), "Your plan for December");
  assert.equal(approvedCountWords(2, 5), "2 of 5 approved");
  assert.equal(approvedPill({ planName: "Office plan", checklist: false }), "Approved: on the Office plan");
  assert.equal(approvedPill({ planName: "Office plan", checklist: true }), "Approved: on your checklist");
  assert.equal(skippedPill({ skipReason: "Not now, ask me next month" }), "Skipped: Not now, ask me next month");
  assert.equal(changeStarter({ rank: 1, title: "Raise the one-time mow price" }), "Change step 1 of my Financial Strategy: Raise the one-time mow price");
  assert.deepEqual([...DEFAULT_SKIP_REASONS], ["Not for us", "Not now, ask me next month", "The numbers look wrong", "Something else"]);
  assert.equal(lastMonthDone({ status: "done", skipReason: null }), "Done");
  assert.equal(lastMonthDone({ status: "skipped", skipReason: "Not now" }), "Skipped: Not now");
  assert.equal(needsYouLine({ who: "Office Manager", title: "Answer install quotes" }), "Office Manager: Answer install quotes");
  assert.deepEqual(MINUTE_FIELDS.map((f) => f.label), ["A sales call", "A sales email", "A quote visit", "A payment reminder", "Scheduling one job"]);
});

test("What your jobs earn: as drawn (headings, cards, columns, words) (P5)", () => {
  const page = read("src/pages/stella/ProfitPlanPage.tsx");
  const heads = [...page.slice(page.indexOf("<thead>"), page.indexOf("</thead>")).matchAll(/<th style=\{thN?\}[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["#", "Kind of job", "Profit per hour of work", "", "Jobs", "Profit per job", "Work per job", "Calls and emails per job won", "Margin after everything"]);
  for (const c of ["Money collected", "Profit after everything", "Hours of work, all in", "Profit per hour of work", "Jobs, average price", "Work per job, all in", "Quotes won", "Calls and emails per job won", "First contact to paid"]) {
    assert.ok(page.includes(`label="${c}"`), `card ${c}`);
  }
  for (const w of ["paid invoices, 12 months", "% of what you collected", "crew, drive, selling, office, return visits", "across all jobs", "crew alone: ", "middle job", " a job`"]) assert.ok(page.includes(w), w);
  for (const k of ["rankingTitle", "rankingSub", "headlineEyebrow", "formula", "howCounted", "sureTitle", "pickOne", "moneyTitle", "hoursTitle", "madeOfTitle", "minutesTitle", "overheadTitle", "driveTitle", "tooFewTitle", "whoseTitle", "lastMonth", "asksOnceMore", "whySkip", "skipIt", "cancel", "approve", "skip", "change", "undo"]) {
    assert.ok(page.includes(`PP_WORDS.${k}`), `the page says ${k}`);
  }
  assert.equal(PP_WORDS.rankingTitle, "Which jobs pay best for the work they take");
  assert.equal(PP_WORDS.overheadTitle, "Sharing overhead (truck, insurance, phone, software, your time)");
  assert.equal(PP_WORDS.driveTitle, "Drive time when the crew did not tap On my way");
  assert.match(page, /openAskArgus\(\{ newChat: true, message: changeStarter\(s\) \}\)/, "Change opens the plan chat on that step");
  assert.match(page, /navigate\(ULTRA_UPGRADE_ROUTE\)/, "See IDA Ultra opens Plan & Pricing");
  assert.equal(ULTRA_UPGRADE_ROUTE, "/app/settings/plan-pricing#addons");
  assert.match(page, /await put\("\/profit-plan\/settings", patch\); say\(words\); load\(\);/, "saving re-reads the numbers");
  for (const p of ["/profit-plan/steps/${s.id}/${path}", "/profit-plan/jobs-without-service", "/profit-plan/jobs/${jobId}/service", "\"/profit-plan/plan\""]) assert.ok(page.includes(p), p);
});

test("no price, no other business's numbers, plain words", () => {
  const files = ["src/pages/stella/ProfitPlanPage.tsx", "src/lib/profitPlan.ts", "src/components/argus/do/ProfitPlanNeedsYou.tsx", "src/components/insights/ProfitPlanLine.tsx"].map(read).join("\n")
    .split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n"); // what a person reads, not the comments
  assert.doesNotMatch(files, /\$149|per month|\/mo\b/i, "no price typed");
  assert.doesNotMatch(files, /businesses like you|peer|benchmark|industry average|tenant|—|–/i);
  assert.doesNotMatch(files, /Anthropic|Claude|OpenAI|GPT/);
});

test("the menu: Ledger & Reporting > Insights > Profit plan, between Trends and Reports, on the planned key", () => {
  const nav = read("src/components/SubNav.tsx");
  const i = nav.indexOf(`id: "stella_insights_trends_view", label: "Trends"`);
  // review/1125 (18 Nov 2026): the row's label is the one table's (src/lib/managerNames.ts), never a typed copy.
  const j = nav.indexOf(`{ key: "stella_ia_insights_books_plan", label: MANAGER_NAMES.stella.plan, route: "/app/services/stella_ia_insights_books_plan" }`);
  const k = nav.indexOf(`{ key: "stella_ledger_reports", label: "Reports"`);
  assert.ok(i > 0 && j > i && k > j, "Overview, Trends, Financial Strategy, Reports");
  // The Strategic Business Plan (approved 17 Nov 2026, question 5 A): the key is the Financial Strategy, the managers' page,
  // whose Report holds What your jobs earn and One job type; Your plan and How it's counted moved to Ask IDA.
  assert.match(read("src/pages/ServiceRouter.tsx"), /case 'stella_ia_insights_books_plan': stellaPage = <ManagerPlanPage m=\{managerOfPage\(serviceKey\)!\} \/>;/);
  assert.match(read("src/config/serviceCatalog.ts"), /key: 'stella_ia_insights_books_plan', displayName: MANAGER_NAMES\.stella\.plan/);
});

test("Margins and Service profitability: one line each; the link only for Ultra (asked once, behind the managers switch)", () => {
  const ue = read("src/pages/stella/StellaUnitEconomicsPages.tsx");
  assert.match(ue, /<ProfitPlanLine where="margins" line=\{PP_WORDS\.marginsLine\}/);
  assert.ok(ue.indexOf("<ProfitPlanLine") < ue.indexOf("Totals KPI tiles"), "above the tiles");
  assert.ok(ue.indexOf(`data-tour="stella-margins-period"`) < ue.indexOf("<ProfitPlanLine"), "under the period picker");
  const ol = read("src/pages/oliver/OliverInsightsPage.tsx");
  assert.match(ol, /<ProfitPlanLine where="service-profitability" line=\{PP_WORDS\.serviceLine\}/);
  assert.equal(PP_WORDS.marginsLine, "Counts costs marked for a job and overhead. Crew pay counts only when payroll is marked for the job.");
  assert.equal(PP_WORDS.serviceLine, "Counts crew pay at the hourly rate only.");
  // Scope row 21 (the Strategic Business Plan, approved 17 Nov 2026): the link's target is the whole business's plan.
  assert.equal(PP_WORDS.fullPicture, "See the full picture in your Strategic Business Plan");
  const line = read("src/components/insights/ProfitPlanLine.tsx");
  assert.match(line, /\{ultra && <> <Link to=\{BUSINESS_PLAN_ROUTE\}/);
  const hook = read("src/hooks/useProfitPlanOpen.ts");
  assert.match(hook, /if \(!IDA_MANAGERS_ENABLED \|\| !ready\) return;/);
  assert.match(hook, /setOpen\(isUltraOpen\(r\)\)/);
});

test("Home: Needs you lines beside the managers' lines, behind the managers switch (P4)", () => {
  const sum = read("src/components/argus/do/ArgusDailySummary.tsx");
  assert.match(sum, /<ManagerMorningLines \/>[\s\S]*<ProfitPlanNeedsYou \/>/);
  const ny = read("src/components/argus/do/ProfitPlanNeedsYou.tsx");
  assert.match(ny, /if \(!IDA_MANAGERS_ENABLED \|\| !ready\) return;/);
  // Walk 18 Nov 2026: Home read oliver-api's old Profit plan list and said "Nothing approved yet" beside an approved
  // plan step; it reads the Strategic Business Plan's own steps now (approved, not done), Ultra only.
  assert.doesNotMatch(ny, /"\/profit-plan\/needs-you"/);
  assert.match(ny, /getBusinessPlan\(\{ get \}\)/);
  assert.match(ny, /if \(!read \|\| !page \|\| !page\.gate\?\.ultra\) return null;/);
  assert.match(ny, /<b>\{whoName\(s\.who\)\}:<\/b> \{s\.title\}/);
  // The plan's steps moved to Ask IDA > Strategic Business Plan (question 5 A).
  assert.equal(PP_WORDS.needsYouEmpty, "Nothing approved yet. Approve a step on Ask IDA > Strategic Business Plan > Your actionable plan and it shows here.");
});

test("Trends: Unit Economics' first section is profit per hour of work by kind of job, Ultra only", () => {
  const ue = STELLA_DASHBOARDS.find((d) => d.key === "unit_economics");
  assert.equal(ue.question, "What does each job really earn?");
  assert.deepEqual(ue.sections.map((s) => [s.key, s.label, s.metrics.length]), [["job_types", "Profit per hour of work by kind of job", 0]]);
  assert.equal(trendReport({ enabled: true, locked: true, rows: [{ name: "A", profitPerHour: 1, ranked: true }] }), null, "locked: no section");
  assert.equal(trendReport({ enabled: false }), null);
  const rep = trendReport({ enabled: true, locked: false, rows: [{ name: "Few", profitPerHour: 50, ranked: false }, { name: "Low", profitPerHour: 5, ranked: true }, { name: "High", profitPerHour: 30, ranked: true }] });
  assert.equal(rep.section, TREND_SECTION);
  assert.deepEqual(rep.items.map((i) => [i.name, i.extra.profit_per_hour]), [["High", 30], ["Low", 5], ["Few", 50]]);
  assert.equal(categoryOf("stella", rep), "Job profit");
  const model = withReportDataPoints(stellaData({ [rep.id]: rep }).model);
  const area = model.trends.find((a) => a.key === "unit_economics");
  assert.equal(area.sections[0].reports[0].id, "stella_profit_per_hour", "the area holds the report");
  const v = areaVisuals(area, undefined, model, { product: "stella", view: "area", group: "trends", area: "unit_economics", range: 3, compare: "prev" });
  assert.ok(v.visuals.some((x) => x.kind === "toplist" && x.report.id === "stella_profit_per_hour"), "the area draws it");
  const pages = read("src/pages/insights/ProductInsightsPages.tsx");
  assert.match(pages, /if \(!IDA_MANAGERS_ENABLED \|\| !ready\) return;\n\s*let gone = false;\n\s*get<TrendPayload>\("\/profit-plan\/trend"\)/);
});

// -- Gate B: the Tour, the Self Guided and the How To, in the same change (scope section 9) --------------------------
//   B1 the profitplan concept taken out of IDA Basic's vocabulary   -> "IDA Basic answers the three questions" RED
//   B2 the Profit plan stop loses its Self Guided practice          -> "Gate B: the Tour and the Self Guided" RED
//   B3 a How To heading renamed                                     -> "Gate B: the How To sections" RED
import { HELP_TOPICS } from "../src/help/topics.ts";
import { resolveSteps, topicTour, topicSelfGuided } from "../src/journeys/helpTopics.ts";
import { grade } from "../scripts/ida-basic-eval.mjs";

test("Gate B: the How To sections, each with the real path and the page's words (B3)", () => {
  const t = HELP_TOPICS.find((x) => x.id === "profit-plan");
  assert.ok(t, "the Financial Strategy How To");
  assert.equal(t.group, "stella");
  assert.deepEqual(t.path, ["Ledger & Reporting", "Insights", "Financial Strategy"]);
  assert.equal(t.open.route, PROFIT_PLAN_ROUTE);
  assert.deepEqual(t.sections.map((s) => s.heading), [
    // 17 Nov 2026 round 2 (one home per job): "Approve, skip or change a plan step" held the same steps as the Strategic Business
    // Plan's "Approve, skip or change a step of your actionable plan"; that section is its one home now (asserted below).
    "See what each kind of job really earns", "Set how long things take you", "Where an approved step goes",
    "Troubleshooting: A job type says Too few to judge", "Troubleshooting: Hours are missing on some jobs", "Troubleshooting: Some jobs have no service set", "Troubleshooting: Drive time says estimated",
    "Troubleshooting: I'm having problems with my Financial Strategy", "Good to know",
    // 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER, the How To gaps read from FinancialStrategyPage): the page's four
    // tabs, and which "plan" is which (Financial Strategy, Strategic Business Plan, a budget, the subscription).
    "Steps: the four tabs of the Financial Strategy page", "Steps: Financial Strategy, Strategic Business Plan, budget or subscription plan: which is which",
  ]);
  const steps = t.sections.flatMap((s) => s.steps || []).join("\n");
  // 18 Nov 2026 (the Strategic Business Plan, question 5 A): How it's counted and the plan's steps moved to Ask IDA.
  for (const p of ["Ledger & Reporting → Insights → Financial Strategy. It opens on Report", "click Strategic Business Plan, then How it's counted", "Open Ask IDA at the top of the left rail, then click Strategic Business Plan."]) assert.ok(steps.includes(p), p);
  for (const w of ["What IDA found", "Show the math for", "Which jobs pay best for the work they take", "Too few to judge", "How sure IDA is", "pick one for each", "A sales call", "Scheduling one job", "By hours of work (recommended)", "Estimate it (recommended)", "Leave it out", "Back to the report"]) {
    assert.ok(JSON.stringify(t.sections).includes(w), `the How To says ${w}`);
  }
  // 17 Nov 2026 round 2: the plan step's own buttons are said in their one home, the Strategic Business Plan's section.
  const home = HELP_TOPICS.find((x) => x.id === "strategic-business-plan").sections.find((x) => /^Approve, skip or change a step of your actionable plan/.test(x.heading));
  assert.ok(home, "the plan steps' one home");
  for (const w of ["Approve", "Skip it", "Cancel", "Change", "Undo", "Mark it done"]) assert.ok(JSON.stringify(home).includes(w), `the plan steps' home says ${w}`);
});

test("Gate B: the Tour and the Self Guided are the Profit plan stop of the Ledger & Reporting walkthrough (B2)", () => {
  const t = HELP_TOPICS.find((x) => x.id === "profit-plan");
  assert.deepEqual(t.tour, ["stella.stella_ia_insights_books_plan"]);
  const [hit] = resolveSteps(t.tour);
  assert.ok(hit, "a journey step");
  assert.equal(hit.step.label, "Financial Strategy");
  assert.equal(hit.step.sectionLabel, "Insights");
  // 18 Nov 2026: the Financial Strategy page (ManagerPlanPage, Report first) holds the Profit Analyst's Earn and OneType.
  assert.ok(topicTour(t)?.steps.length >= 6, "the tour: the buttons, the Report, What IDA found, the ranking, How sure");
  const sg = topicSelfGuided(t);
  assert.ok(sg?.steps.length >= 3, "the Self Guided: open one job type and come back");
  // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the plan page is broken down now (243cf3a1): the Open the full report button (data-tour manager-report-open-full) lives in components/ida/ReportSummary.tsx, which the page draws, so the page text includes it.
  // 7 Dec 2026: the Financial Strategy row opens the plan screen (pills + seven tabs) with Financial picked; Earn and OneType are under Where you stand > Job earnings.
  const page = ["src/pages/ida/PlanTabsPage.tsx", "src/components/ida/planTabs/TabsA.tsx", "src/components/ida/planTabs/TabsB.tsx", "src/components/ida/planTabs/parts.tsx"].map(read).join("\n") + read("src/pages/stella/ProfitPlanPage.tsx") + read("src/pages/insights/ManagerPlanPage.tsx") + (fs.existsSync(new URL("../src/components/ida/ReportSummary.tsx", import.meta.url)) ? read("src/components/ida/ReportSummary.tsx") : "");
  for (const s of [...hit.step.onPage, ...hit.step.doIt]) {
    const m = /\[(data-[a-z-]+)(?:="([^"]+)")?\]/.exec(s.targetSelector);
    assert.ok(m, s.targetSelector);
    // data-tour hooks are literal; the page's own data-pp-* hooks are attributes ({...} values or the Btn data map).
    const ok = m[1] === "data-tour" ? page.includes(`data-tour="${m[2]}"`) || page.includes(` tour="${m[2]}"`) || page.includes(`"data-tour": "${m[2]}"`) : page.includes(`${m[1]}=`) || page.includes(`"${m[1]}"`) || page.includes(` ${m[1]}\n`) || page.includes(` ${m[1]} `) || page.includes(` ${m[1]}>`);
    assert.ok(ok, `${s.targetSelector} is on the page`);
  }
  const sel = hit.step.doIt.map((s) => s.targetSelector);
  for (const want of ['[data-sub="jobs"]', "[data-pp-type-link]", "[data-back-to-report]"]) assert.ok(sel.includes(want), want);
});

test("IDA Basic answers the three questions with the Profit plan (B1)", () => {
  const want = [
    { q: "what's my most profitable kind of job", intent: "howto", expect: "profit-plan#see-what-each-kind-of-job-really-earns" },
    { q: "which jobs lose money after all the work", intent: "howto", expect: "profit-plan#see-what-each-kind-of-job-really-earns" },
    { q: "I'm having problems with my profit plan", intent: "troubleshoot", expect: "trouble:profitplan" },
  ];
  for (const w of want) { const g = grade(w); assert.ok(g.ok, `${w.q}: got ${g.got}`); }
  const bank = JSON.parse(read("test/fixtures/ida-basic-questions.json")).questions.map((x) => x.q);
  for (const w of want) assert.ok(bank.includes(w.q), `the bank asks "${w.q}"`);
  const index = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(index.entries.some((e) => e.id === "topic:profit-plan"), "the help index has the topic");
  assert.ok(index.entries.some((e) => e.id === "stella_ia_insights_books_plan" && e.name === "Financial Strategy"), "and the page");
});

// -- Gate B+: IDA Basic's data reader, the business's OWN Profit plan numbers (17 Nov 2026) ---------------------------
//   D1 the kind of job named in the question is never found      -> "the reader's line" RED
//   D2 withLive skips the Profit plan reader                       -> "withLive reads the Profit plan" RED
//   D3 the Profit plan section's answer asks for no live state     -> "the route asks for it" RED
import { profitAnswer, typeNamedIn, typeLine, PROFIT_DATA_SECTION } from "../src/lib/profitPlan.ts";
import { withProfitState, basicRoute } from "../src/lib/idaBasic/route.ts";
import { withLive } from "../src/lib/idaBasic/live.ts";
import { INDEX as HELP_IDX } from "../scripts/ida-basic-eval.mjs";

const PLAN_OF = () => ({
  enabled: true, locked: false, period: { label: "Dec 2025 to Nov 2026" }, settings: { minJobs: 8 }, noJobsWords: "The Finance Manager needs finished jobs in Operations to work out what each kind of job earns.",
  types: [
    T({ key: "install", name: "Landscape install (beds, edging, small patios)", jobs: 11, profitPerHour: 30 }),
    T({ key: "mow", name: "Weekly mowing", jobs: 412, profitPerHour: 17.89 }),
    T({ key: "oneoff", name: "One-time mow (overgrown yards)", jobs: 58, profitPerHour: -0.63 }),
    T({ key: "gutter", name: "Gutter cleaning", jobs: 3, ranked: false, tooFew: true, rank: null }),
  ],
});

test("the reader's line: the named kind of job, Too few to judge, the most and least profitable, locked, off (D1)", () => {
  const p = PLAN_OF();
  assert.equal(typeNamedIn("what's my profit per hour on weekly mowing", p.types).key, "mow");
  assert.equal(typeNamedIn("profit per hour on one-time mows for overgrown yards", p.types).key, "oneoff");
  assert.equal(typeNamedIn("what's my most profitable kind of job", p.types), null);
  assert.equal(profitAnswer(p, "what's my profit per hour on weekly mowing").text,
    "Weekly mowing earns $17.89 for every hour of work it takes (412 jobs, Dec 2025 to Nov 2026). See Ledger & Reporting > Insights > Financial Strategy.");
  assert.equal(profitAnswer(p, "how much profit per hour do I make on gutter cleaning").text,
    "Gutter cleaning has too few finished jobs to judge (3 jobs, Dec 2025 to Nov 2026; needs 8). See Ledger & Reporting > Insights > Financial Strategy.");
  assert.match(profitAnswer(p, "what's my most profitable kind of job").text, /^Your most profitable kind of job for the work it takes: Landscape install \(beds, edging, small patios\) earns \$30\.00 for every hour/);
  assert.match(profitAnswer(p, "which jobs lose money after all the work").text, /^The kind of job that earns least for the work it takes: One-time mow \(overgrown yards\) loses \$0\.63 for every hour of work it takes \(58 jobs/);
  const w = { badge: "Comes with IDA Ultra", title: "t", body: "The Finance Manager comes with IDA Ultra.", small: "IDA Ultra comes with the Business plan, or add it to your plan.", button: "See IDA Ultra" };
  assert.deepEqual(profitAnswer({ enabled: true, locked: true, words: w }, "x"), { text: "Comes with IDA Ultra. The Finance Manager comes with IDA Ultra. IDA Ultra comes with the Business plan, or add it to your plan.", locked: true });
  assert.equal(profitAnswer({ enabled: false, message: "off" }, "x"), null, "off: the How To as today");
  assert.equal(profitAnswer(null, "x"), null, "no reader: the How To as today");
  assert.equal(profitAnswer({ enabled: true, undecided: true }, "x"), null);
  assert.equal(profitAnswer({ ...p, noJobs: true, types: [] }, "x").text, p.noJobsWords);
  assert.equal(typeLine(p.types[1], p), "Weekly mowing earns $17.89 for every hour of work it takes (412 jobs, Dec 2025 to Nov 2026).");
});

test("the route asks for the Profit plan's numbers on its section, with the question (D3)", () => {
  const deps = { index: HELP_IDX, features: null, flowNames: [], business: "Cold Start Test Co" };
  for (const q of ["what's my profit per hour on weekly mowing", "how much profit per hour do I make on cleanups", "what's my most profitable kind of job"]) {
    const r = basicRoute(q, [], deps);
    assert.equal(r.kind, "answer", q);
    assert.equal(r.result.doc.id, PROFIT_DATA_SECTION, q);
    assert.equal(r.message.basic.state, "profit", q);
    assert.equal(r.message.basic.asked, q);
  }
  const other = basicRoute("how do I add a worker", [], deps);
  assert.notEqual(other.message?.basic?.state, "profit");
});

test("withLive reads the Profit plan: the line in front, locked adds Plan & Pricing, a failed read keeps the How To (D2)", async () => {
  const m = { text: "Open Ledger & Reporting → Insights → Financial Strategy.", pages: [{ id: "topic:profit-plan" }], basic: { objects: [], action: null, section: PROFIT_DATA_SECTION, state: "profit", asked: "what's my profit per hour on weekly mowing" } };
  const shown = await withLive(m, { profitPlan: async () => PLAN_OF() });
  assert.equal(shown.text, `Weekly mowing earns $17.89 for every hour of work it takes (412 jobs, Dec 2025 to Nov 2026). See Ledger & Reporting > Insights > Financial Strategy.\n\n${m.text}`);
  const locked = await withLive(m, { profitPlan: async () => ({ enabled: true, locked: true, words: { badge: "Comes with IDA Ultra", body: "b.", small: "s." } }) });
  assert.match(locked.text, /^Comes with IDA Ultra\. b\. s\./);
  assert.deepEqual(locked.pages.map((p) => p.id), ["topic:profit-plan", "settings_plan_pricing"]);
  assert.equal(await withLive(m, { profitPlan: async () => { throw new Error("403"); } }), m);
  assert.equal(await withLive(m, {}), m);
  assert.equal(await withLive(m, { profitPlan: async () => ({ enabled: false }) }), m);
  assert.equal(withProfitState({ ...m, basic: { ...m.basic, state: null } }, PLAN_OF()).text, m.text, "only on the Financial Strategy's answer");
  const hook = read("src/hooks/useFreeAnswers.ts");
  assert.match(hook, /profitPlan: stella\.ready \? \(\) => stella\.get<[^>]+>\("\/profit-plan"\) : null,/);
});

test("the STELLA manager's words say Profit Analyst (no Books manager left in the Portal)", () => {
  for (const f of ["src/lib/team.ts", "src/lib/agentNav.ts", "src/help/howto/agents-playbook-needs-you.ts", "src/lib/managers.ts"]) assert.doesNotMatch(read(f), /Books manager/, f);
  // review/1125 (18 Nov 2026): the name is the one table's (src/lib/managerNames.ts: Finance Manager), read, not typed.
  assert.match(read("src/lib/team.ts"), /name: MANAGER_NAMES\.stella\.name, line: "Works out what each kind of job really earns per hour of all the work it takes, and a plan you approve step by step\. Comes with IDA Ultra\."/);
  assert.match(read("src/lib/agentNav.ts"), /\{ role: "stella\.manager", agent: "stella", short: MANAGER_NAMES\.stella\.name \}/);
  for (const f of ["src/lib/profitPlan.ts", "src/help/howto/profit-plan.ts", "src/journeys/content/stellaPages.ts", "src/components/SubNav.tsx"]) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, /"[^"\n]*(Profit plan|Profit Analyst)[^"\n]*"/, `${f} keeps no copy of STELLA's names`);
  }
});

test("How sure IDA is: where the crew hours came from, the five counts, nobody on the job, and what to do when it is too thin", () => {
  const thin = { logged: 3, office: 1, span: 0, scheduled: 10, none: 6, nobody: 0, known: 4, of: 20, knownPct: 20, needPct: 50, reliable: false, middleRate: 26 };
  const s = sureLine({ hoursLogged: { n: 4, of: 20 }, driveRecorded: { n: 0, of: 20 }, driveMode: "estimate", notSet: { n: 0 }, crewHours: thin });
  assert.equal(s.text, "Crew hours known on 4 of 20 finished jobs (20%): 3 logged in the crew app, 1 entered by the office, 0 from the job's start and finish times. 10 only had a schedule (used as an estimate) and 6 had nothing (counted as 0). IDA needs crew hours on at least 50% of finished jobs before it says what each kind of job earns for an hour of work: have the crew log their hours in the crew app, or enter them on the job on the Job Board. Drive time recorded on 0 of 20 (0%); the rest estimated from the distance between the day's jobs.");
  const keystone = { logged: 0, office: 0, span: 2065, scheduled: 0, none: 0, nobody: 2065, known: 2065, of: 2065, knownPct: 100, needPct: 50, reliable: true, middleRate: 26 };
  assert.equal(crewHoursLine(keystone), "Crew hours known on 2065 of 2065 finished jobs (100%): 0 logged in the crew app, 0 entered by the office, 2065 from the job's start and finish times. 0 only had a schedule (used as an estimate) and 0 had nothing (counted as 0). Nobody was on 2065 of them on the Job Board, so their crew pay uses your crew's middle rate of $26.00 an hour.");
  assert.match(crewHoursLine({ ...keystone, middleRate: null }), /so their crew pay is not counted\.$/);
  const t = { hoursLogged: { n: 0, of: 10 }, hoursKnown: { n: 10, of: 10 }, hoursFrom: { logged: 0, office: 0, span: 10, scheduled: 0, none: 0 }, nobodyOn: 10 };
  assert.equal(crewMadeOf(t), "Crew hours by the same rule as Pay estimate: logged in the crew app or by the office, else the job's start and finish times, else the schedule (estimated). Known on 10 of 10 jobs (0 logged, 0 by the office, 10 start and finish; 0 from the schedule, 0 with nothing). Times each worker's pay (hourly, per job, or salary). Nobody was on 10 of them on the Job Board, so their pay uses your crew's middle hourly rate.");
  assert.equal(PP_WORDS.estimated, "estimated");
});

test("approvedOpenSteps: only approved, not-done steps, in rank order, Ultra only", async () => {
  const { approvedOpenSteps } = await import("../src/components/argus/do/ProfitPlanNeedsYou.tsx");
  const page = { gate: { ultra: true }, steps: [
    { id: "a", rank: 3, status: "approved", who: "oliver", title: "Collect" }, { id: "b", rank: 1, status: "approved", who: "arion", title: "Social" },
    { id: "c", rank: 2, status: "waiting" }, { id: "d", rank: 4, status: "done" }, { id: "e", rank: 5, status: "skipped" } ] };
  assert.deepEqual(approvedOpenSteps(page).map((s) => s.id), ["b", "a"]);
  assert.deepEqual(approvedOpenSteps({ ...page, gate: { ultra: false } }), []);
  assert.deepEqual(approvedOpenSteps(null), []);
});
