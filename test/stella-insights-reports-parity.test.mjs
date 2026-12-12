// stella-insights-reports-parity.test.mjs - STELLA Insights is Overview, Trends and Reports like ARION,
// SPARK and OLIVER, and Reports is the accountant's statements on the BI full table (Brandon, 16 Nov
// 2026: "Insights only has overview for STELLA where are the trending and reporting? ... the reports
// that your accountant would do like the QuickBooks reports should be folded into STELLA Insights").
//
// Gate D: the 23 Oct statements frame (pages/stella/StellaReportsPage.tsx, deleted) is replaced. Its
// features, read from its code at review/1111 (418385ba), each with where it is now:
//   month picker + Cash/Accrual basis, kept in the address  -> StellaIAInsights StellaPeriodControls (keep)
//   Export (CSV/Excel/PDF) + Print on each statement        -> reportActions: StellaReportActions.ReportActions
//   1099-NEC form + filing file on the 1099 report          -> StellaReportActions Ten99Forms
//   Accountant pack (modal, ?open=accountant_pack)          -> More reports "accountant_pack" (render) + the old address redirects
//   Report Library / Builder / Scheduled / Exports links    -> More reports "custom_reports" -> FORGE (moved, A10-2 "links to FORGE")
//   every statement grouped by area (STELLA_DASHBOARDS)     -> the BI catalogue (stellaData areas), one list on the left
//   "could not read your books" error banner                -> StellaIAInsights error banner
//   STELLA Free: every report opens (Insights areas locked) -> stella_ledger_reports renders StellaIAInsights's full table (a Free key)
//   intro sentence                                          -> the BI page's own heading words (words, not a control)
//   budget vs actual (on Budgets, asked for 16 Nov)         -> More reports "budget_vs_actual" -> Budgets
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const BI = await import("../src/analytics/insightsBI.ts");
const { SUB_NAV_CONFIGS } = await import("../src/components/SubNav.tsx");

test("1. Trends has its own address on STELLA's shared key, and comes back from it", () => {
  const t = BI.parseBIAddress("stella_ia_insights_trends", "?g=trends");
  assert.equal(t.view, "group");
  assert.equal(t.group, "trends");
  assert.equal(t.area, undefined);
  assert.equal(BI.biHref(t), "/app/services/stella_ia_insights_trends?g=trends");
  const o = BI.parseBIAddress("stella_ia_insights_trends", "");
  assert.equal(o.view, "overview", "the plain address is still the Overview");
  const area = BI.parseBIAddress("stella_ia_insights_trends", "?area=profitability");
  assert.equal(area.view, "group", "an old area address still opens its Trends area");
  assert.match(BI.biHref(area), /g=trends/, "and lights the Trends row from now on");
  assert.equal(BI.parseBIAddress("stella_ia_insights_trends", "?g=trends&month=2026-10&basis=accrual").keep.basis, "accrual", "month and basis are kept");
});

test("2. the BI tabs show Trends for STELLA too; OLIVER unchanged", () => {
  const m = { name: "STELLA", trends: [{}], intelligence: [] };
  const a = { product: "stella", view: "overview", range: 3, compare: "prev" };
  assert.deepEqual(BI.tabLinks(m, a).map((t) => t.label), ["Overview", "Trends"]);
  const tr = BI.tabLinks(m, { ...a, view: "group", group: "trends" }).find((t) => t.key === "trends");
  assert.equal(tr.current, true);
  assert.equal(tr.href, "/app/services/stella_ia_insights_trends?g=trends");
  const o = { product: "oliver", view: "overview", range: 3, compare: "prev" };
  assert.equal(BI.tabLinks({ name: "OLIVER", intelligence: [{}] }, o).find((t) => t.key === "trends").href, "/app/services/oliver_ia_insights_trends");
});

test("3. the menu: Insights > Overview, Trends, Reports (Reports a row of its own again)", () => {
  const g = SUB_NAV_CONFIGS.stella.groups.find((x) => x.sectionId === "stella_insights");
  const rows = g.items.filter((i) => !i.merged);
  // 17 Nov 2026: Profit plan (IDA Ultra's Profit Analyst, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17) sits between Trends and Reports, as drawn.
  assert.deepEqual(rows.map((r) => [r.label, r.key]), [["Overview", "stella_ia_insights_trends"], ["Trends", "stella_ia_insights_trends"], ["Intelligence", "stella_ia_insights_intelligence"], ["Financial Strategy", "stella_ia_insights_books_plan"], ["Reports", "stella_ledger_reports"]]);
  assert.equal(rows[1].id, "stella_insights_trends_view", "Trends has its own Tour stop");
  assert.equal(SUB_NAV_CONFIGS.stella.groups.at(-1), g, "Insights is still the last group");
});

test("4. Reports is the BI full table: the router renders StellaIAInsights on the reports key; the old frame is gone", () => {
  const router = read("pages/ServiceRouter.tsx");
  assert.match(router, /case 'stella_ledger_reports': stellaPage = <StellaIAInsights \/>;/);
  assert.doesNotMatch(router, /<StellaReportsPage|import\('\.\/stella\/StellaReportsPage'\)/);
  assert.equal(existsSync(new URL("../src/pages/stella/StellaReportsPage.tsx", import.meta.url)), false, "replace means delete");
  assert.equal(BI.parseBIAddress("stella_ledger_reports", "").view, "catalogue");
});

test("5. GATE D: every feature of the old statements page is on Insights > Reports", () => {
  const page = read("pages/insights/ProductInsightsPages.tsx");
  const stella = page.slice(page.indexOf("export const STELLA_EXTRA_REPORTS"), page.indexOf("// ── ARGUS"));
  assert.match(stella, /<StellaPeriodControls month=\{month\} basis=\{basis\}/, "month + basis");
  assert.match(stella, /reportActions=\{period \? \(r\) => <StellaReportActions report=\{r\} period=\{period\} \/>/, "Export + Print");
  const actions = read("pages/stella/StellaReportActions.tsx");
  assert.match(actions, /report\.id === "stella_1099" && <Ten99Forms/, "1099 downloads");
  assert.match(actions, /<StatementExportBar path=\{target\.path\}/);
  assert.match(stella, /\{ id: "accountant_pack", label: "Accountant pack[^"]*", render: <AccountantPack \/> \}/, "Accountant pack");
  assert.match(stella, /get\("open"\) === "accountant_pack"/, "the old ?open=accountant_pack lands on it");
  assert.match(stella, /report", "more:accountant_pack"/);
  assert.match(stella, /\{ id: "custom_reports", label: `Your own reports[^`]*`, href: customReportRoute\("stella_report_library"\) \}/, "the custom report links, in FORGE");
  assert.match(stella, /\{ id: "budget_vs_actual", label: "Budget vs actual[^"]*", href: "\/app\/services\/stella_budgets" \}/);
  assert.match(stella, /extraReports=\{STELLA_EXTRA_REPORTS\}/);
  assert.match(stella, /We could not read your books just now/, "the error banner");
  assert.equal(read("pages/stella/stellaSetupSteps.ts").includes('accountantPack: "/app/services/stella_ledger_reports?report=more:accountant_pack"'), true, "Finish setup's Accountant pack link");
});

test("6. Gate B: Trends and Reports have Tour copy; Reports has a Self Guided; the How Tos say Insights > Reports", () => {
  const pages = read("journeys/content/stellaPages.ts");
  assert.match(pages, /stella_insights_trends_view: \{/);
  const reports = pages.slice(pages.indexOf("  stella_ledger_reports: {"), pages.indexOf("stella_insights_trends_view: {"));
  assert.match(reports, /doIt: \[/);
  assert.match(read("help/howto/reports-close-month.ts"), /Ledger & Reporting → Insights → Reports/);
  assert.match(read("help/howto/stella-basics.ts"), /Ledger & Reporting → Insights → Reports/);
  assert.match(read("components/insights/InsightsBI.tsx"), /data-tour="insights-more-reports"/);
});
