// Page-by-page pre-walk fixes, stages 1-3 (29 Nov 2026), the Portal half that rides the release: Ask IDA answering
// instead of asking back, the words, the AI usage list. The production hotfix half is test/pbp-s123-hotfix-1129.test.mjs.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/pbp-s123-fixes-1129.test.mjs
//
// MUTATION CHECKS (run by hand when this was written, each went red):
//   - engine.ts without pagePick in the "Do you mean" branch            -> "asked on the page, IDA answers"
//   - usageByAgent back to the price table's description                -> "owners never read a model's name or a cost per run"
//   - journeyToTour page scope back to journey.tourTitle                 -> "Explain this page names the page"
//   - onScreenExcerpt for every page                                     -> "only Insights pages send what is on screen"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { onPage, pagePick } from "../src/lib/idaBasic/engine.ts";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { INDEX } from "../scripts/ida-basic-eval.mjs";
import { ownerUsageWords, usageByAgent } from "../src/lib/usagePlan.ts";
import { onScreenExcerpt, withOnScreen, ON_SCREEN_TITLE } from "../src/lib/idaHelpContext.ts";
import { journeyToTour } from "../src/journeys/types.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { fmtRate } from "../src/pages/stella/accounting/MileageMaterialsPage.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const corpus = buildCorpus();
const ask = (q, here) => basicRoute(q, [], { index: INDEX, features: null, flowNames: [], business: "Summit", meaning: null, here }).result;
const idOf = (r) => (r?.kind === "answer" ? r.doc.id : r?.kind === "choose" ? `choose:${r.options.map((d) => d.id).join("|")}` : r?.kind);

test("every How To section knows the page it is about", () => {
  for (const d of corpus.docs) assert.ok(d.topicRoute === null || typeof d.topicRoute === "string", d.id);
  const dispatch = corpus.byId.get("jobs-scheduling#steps-offer-a-job-to-a-worker-on-dispatch");
  assert.equal(dispatch.open?.route, "/app/services/oliver_dispatch");
  assert.equal(onPage(dispatch, "/app/services/oliver_dispatch/"), true);
  assert.equal(onPage(dispatch, "/app/services/oliver_job_board"), false);
  assert.equal(onPage(dispatch, null), false);
});

test("pagePick: the ONE option about this page, never a guess between several", () => {
  const a = corpus.byId.get("jobs-scheduling#steps-offer-a-job-to-a-worker-on-dispatch");
  const b = corpus.byId.get("jobs-scheduling#assign-a-worker");
  assert.equal(pagePick([a, b], "/app/services/oliver_dispatch"), a);
  assert.equal(pagePick([a, b], "/app/services/argus_chat"), null, "the Ask IDA page is not a page the question is about");
  assert.equal(pagePick([a, b], null), null);
});

test("asked on the page, IDA answers (the seven questions of the 29 Nov pre-walk)", () => {
  const cases = [
    ["how do i offer a job to a worker", "/app/services/oliver_dispatch", "jobs-scheduling#steps-offer-a-job-to-a-worker-on-dispatch"],
    ["how do i mark an invoice paid by check", "/app/services/oliver_invoices", "invoices-getting-paid#mark-as-paid-the-record-payment-window"],
    ["how do i set up a monthly maintenance plan", "/app/services/oliver_recurring", "invoices-getting-paid#steps-set-up-a-monthly-maintenance-plan-a-subscription-a-recurring-job-or-both"],
    ["how do i connect my claude app to ida", "/app/services/argus_settings", "connect-your-ai#steps-connect-your-ai-app"],
    ["how do i categorize a bank line", "/app/services/stella_ledger_inbox", "bank-inbox#clear-the-inbox"],
    ["how do i see only the expenses i paid personally", "/app/services/stella_ledger_transactions", "stella-basics#steps-see-only-what-you-paid-personally-the-reimbursable-and-personal-pills"],
    ["how do i put my booking page on a phone", "/app/services/oliver_portals_hub", "booking-customer-portal#steps-hand-out-your-customer-app-crew-app-and-booking-links-your-apps"],
  ];
  for (const [q, here, want] of cases) assert.equal(idOf(ask(q, here)), want, `${q} (on ${here})`);
});

test("the AI and agent usage list: owners never read a model's name, an internal name or a cost per run", () => {
  assert.equal(ownerUsageWords("ida.business_plan_words", "The Strategic Business Plan's words, written from the shared findings sheet (IDA Ultra). ~$0.07/run."), "Writing your Strategic Business Plan");
  assert.equal(ownerUsageWords("argus.do_step", "ARGUS does it - one model step of the loop (Claude Sonnet 5.5 or Haiku 5.5)."), "IDA doing work you asked for");
  assert.equal(ownerUsageWords("arion.social_copy", "ARION: the words for a social post, in your voice."), "ARION: the words for a social post, in your voice.");
  assert.equal(ownerUsageWords("x.new_one", "Something new (Claude Haiku 5.5) ~$0.02/run"), "Something new");
  assert.equal(ownerUsageWords("x.other", "one model step of the loop"), "Other IDA work");
  const s = usageByAgent([{ action_type: "ida.business_plan_words", credits_spent: 3 }, { action_type: "argus.do_step", credits_spent: 2 }],
    [{ action_type: "ida.business_plan_words", description: "The Strategic Business Plan's words, written from the shared findings sheet (IDA Ultra). ~$0.07/run." }, { action_type: "argus.do_step", description: "ARGUS does it - one model step of the loop (Claude Sonnet 5.5 or Haiku 5.5)." }]);
  const words = [...s.other.map((o) => o.words), ...s.agents.flatMap((a) => a.roles.map((r) => r.name))].join(" | ");
  assert.doesNotMatch(words, /claude|sonnet|haiku|\$|\/run|ARGUS|loop|findings sheet/i, words);
});

test("Explain this page names the page (Home's read Settings: Tour)", () => {
  const settings = ALL_JOURNEYS.find((j) => j.steps.some((s) => s.id === "settings.portal_overview"));
  const home = settings.steps.find((s) => s.id === "settings.portal_overview");
  const tour = journeyToTour(settings, home.id, "page");
  assert.equal(tour.title, "Home: Tour");
  assert.equal(home.sectionLabel, "Home");
  // A section's Tour keeps the group's name.
  assert.equal(journeyToTour(settings, home.id, "section").title, settings.tourTitle);
});

test("Insights pages send what is on screen, first, as On screen now (every page since D-S4-IDA-CANT-SEE)", () => {
  const p = onScreenExcerpt("/app/services/oliver_ia_insights_health", "Overview", "Revenue Collected a month\n\n$1.9k\n▼ 90% vs previous");
  assert.equal(p.title, ON_SCREEN_TITLE);
  assert.match(p.text, /Revenue Collected a month\n\$1\.9k/);
  // 29 Nov (S4): every page of the app sends its screen (test/s4-phone-ida-1129); an empty page sends nothing.
  assert.equal(onScreenExcerpt("/app/services/oliver_invoices", "Invoices", "x").title, ON_SCREEN_TITLE);
  assert.equal(onScreenExcerpt("/app/services/oliver_ia_insights_intelligence", "Intelligence", ""), null);
  // The screen rides on top of the three help pieces.
  const help = withOnScreen([{ title: "a", path: "", text: "a" }, { title: "b", path: "", text: "b" }, { title: "c", path: "", text: "c" }], p);
  assert.equal(help.length, 4);
  assert.equal(help[0].title, ON_SCREEN_TITLE);
});

test("the words match the screens", () => {
  // Chart of Accounts: the menu's name.
  assert.match(read("src/pages/stella/StellaCoaPage.tsx"), /title="Chart of Accounts"/);
  // Mileage: money and normal dates.
  assert.equal(fmtRate(0.7), "$0.70");
  assert.equal(fmtRate("0.655"), "$0.66");
  const mileage = read("src/pages/stella/accounting/MileageMaterialsPage.tsx");
  assert.doesNotMatch(mileage, /\}\/mile|owner's equity/);
  assert.match(read("src/pages/stella/dbmanager/DbManagerKit.tsx"), /new Date\(y, mo - 1, day\)\.toLocaleDateString\(\)/);
  // Categories: one list on two pages, one explanation.
  const oliverPages = read("src/journeys/content/oliverPages.ts");
  assert.doesNotMatch(oliverPages, /group together for customers on the booking page/);
  assert.match(read("src/help/howto/oliver-basics.ts"), /It is one list on two pages/);
  assert.doesNotMatch(read("src/pages/oliver/OliverServiceCategoriesPage.tsx"), /Pet grooming, etc\.\)\. Then/);
  // Locations: no Members section that is not on the page.
  assert.match(read("src/pages/oliver/OliverLocationsPage.tsx"), /people button on a location's row/);
  // Reschedule Queue: customers ask, from their portal.
  const resched = read("src/pages/oliver/OliverRescheduleRequestsPage.tsx");
  assert.doesNotMatch(resched, /customer \/ worker requests|Customer & worker time-change/);
  // AI and agent usage: no switch that is not on the page.
  assert.doesNotMatch(read("src/journeys/content/accountPages.ts"), /and switching agents on/);
  // Portals: a Your apps stop; Business Setup: QuickBooks and Business profile stops; Accounting: upload is today's way.
  assert.match(oliverPages, /data-tour="oliver-portal-your-apps"/);
  assert.match(read("src/pages/oliver/OliverPortalsHubPage.tsx"), /data-tour="oliver-portal-your-apps"/);
  assert.match(oliverPages, /title: "Accounting: QuickBooks Online"/);
  assert.match(read("src/journeys/content/stellaPages.ts"), /"Upload files is today's way: nine reports, dropped here\. Connect QuickBooks shows beside it once/);
  // Period Close: the How To points at Month end.
  assert.doesNotMatch(read("src/help/howto/reports-close-month.ts"), /is on the gear under STELLA, Period Close\./);
});
