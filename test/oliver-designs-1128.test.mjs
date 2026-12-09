// test/oliver-designs-1128.test.mjs - Wave 3 of the design decisions of 28 Nov 2026 (OLIVER):
// DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 section 3, items 12 to 14.
//
//   RR-o1.1 to o1.3   Dashboard tabs: three numbers on top, Today first, the Trend score chip AND the
//                     full Insights strip in Money, Set up (n) that goes away when finished.
//   RR-o3.1, o3.2     New customer form: Personal for an Individual, Work for a Business; the Saved
//                     screen offers Quote them and Schedule a job, then Add another and Done.
//   PBP-2, PBP6-3     Page titles say the menu's words.
//   PBP-9, PBP-10     Words (no vendor names on Payments and Coupons; Locations "Not closed / Total").
//   PBP-7, 8, 11      Needs scheduling (oliver-api, its own test), Weekly Glance booking requests,
//                     Intelligence tiles.
//   PBP-6             Calendar sync button on the Booking page.
//   PBP-3             Coverage row only when Staffing is picked.
//   PBP-18, PBP-19    Phone cards carry their labels; Pay estimate a card per person, Pay first.
//
// Brandon, 28 Nov 2026: "if it's just a simple piece then we just do it simply like OLIVER invoices and
// STELLA ledger should feel the same ... The modal pop ups when selecting a record and what to do with it."
//
// GATE D (WORK_PROCESS section 9): every screen changed here keeps every feature it had. Each list
// below was written from the screen's code BEFORE the change (review/1117 at 5e10bf7b) and is checked
// against the screen after it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  DASH_TABS, dashTabs, pickDashTab, setupCount, money2, todayNumber, isLocalToday,
  doTodayRows, DO_TODAY_EMPTY, isBookingRequest, glanceCount, glanceWeekWords,
} from "../src/lib/oliverDashboard.ts";
import { initialAddState, ADD_DOORS, savedNextSteps, INDIVIDUAL_EMAIL_LABEL, BUSINESS_EMAIL_LABEL } from "../src/lib/customers/addCustomerModel.ts";
import { ROWS_FOR_CREW_APP, crewAppAnswerOf, rowShownForCrewApp } from "../src/lib/crewAppPick.ts";
import { phoneCardSlots } from "../src/components/oliver/ui/DataTable.tsx";
import { modelDeltaShort, NEAR_ZERO_PCT, kpiOf, insightHeadline } from "../src/analytics/insightsBI.ts";
import { OLIVER_MIRROR, buildIntelligenceMirror } from "../src/analytics/intelligenceMirror.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");

const DASH = "src/pages/oliver/OliverDashboardPage.tsx";

// ══ RR-o1.1 to o1.3: the Dashboard ═════════════════════════════════════════════════════════════
test("RR-o1.1/o1.3: the tabs are Today, This week, Money, Activity and Set up (n); Today opens first; Set up goes when finished", () => {
  assert.deepEqual(DASH_TABS.map((t) => t.key), ["today", "week", "money", "activity", "setup"]);
  assert.deepEqual(dashTabs(2).map((t) => t.label), ["Today", "This week", "Money", "Activity", "Set up (2)"]);
  assert.deepEqual(dashTabs(0).map((t) => t.key), ["today", "week", "money", "activity"], "nothing left: no Set up tab");
  assert.equal(dashTabs(1)[1].phoneLabel, "Week", "the mockup's phone word");
  assert.equal(pickDashTab(null, 2), "today", "Today opens first");
  assert.equal(pickDashTab("money", 0), "money");
  assert.equal(pickDashTab("setup", 0), "today", "a finished Set up falls back to Today");
  assert.equal(pickDashTab("setup", 1), "setup");
  assert.equal(pickDashTab("nonsense", 1), "today");
  assert.equal(setupCount({ paymentsCard: true, quickBooksLine: true, hints: 2, paymentsRegressed: false }), 4);
  assert.equal(setupCount({ paymentsCard: false, quickBooksLine: false, hints: 0, paymentsRegressed: false }), 0);
});

test("RR-o1.1: the three numbers on top read to the cent, and Today says when the first job is", () => {
  assert.equal(money2(15788.83), "$15,788.83");
  assert.equal(money2(null), "$0.00");
  assert.deepEqual(todayNumber(0, null), { value: "0 jobs", hint: "Nothing on today's schedule" });
  assert.deepEqual(todayNumber(1, null), { value: "1 job", hint: "on today's schedule" });
  const nine = new Date(); nine.setHours(9, 0, 0, 0);
  assert.deepEqual(todayNumber(3, nine.toISOString()), { value: "3 jobs", hint: "first at 9:00 AM" });
  assert.equal(isLocalToday(nine.toISOString()), true);
  assert.equal(isLocalToday(new Date(Date.now() - 86400000 * 2).toISOString()), false);
  assert.equal(isLocalToday(null), false);
});

test("RR-o1.1: Do today is built from the page's own numbers; its buttons open the page that does it, nothing is sent", () => {
  const rows = doTodayRows({ overdueCount: 6, overdueAmount: 8138.05, oldestDaysLate: 41, openRequests: 2, draftInvoices: 1 });
  assert.deepEqual(rows.map((r) => [r.title, r.line, r.button, r.to, r.primary]), [
    ["Remind customers about 6 late invoices", "$8,138.05, oldest 41 days", "Send reminders", "/app/services/oliver_reminders", true],
    ["2 new service requests", "from your customer portal", "Review", "/app/services/oliver_service_requests", false],
    ["1 invoice is still a draft", "written and not sent yet", "Send invoice", "/app/services/oliver_invoices", false],
  ]);
  assert.equal(doTodayRows({ overdueCount: 1, overdueAmount: 10, oldestDaysLate: 0, openRequests: 0, draftInvoices: 0 })[0].title, "Remind customers about 1 late invoice");
  assert.equal(doTodayRows({ overdueCount: 0, overdueAmount: 0, oldestDaysLate: 0, openRequests: 3, draftInvoices: 0 })[0].primary, true, "the first row is the one accent");
  assert.deepEqual(doTodayRows({ overdueCount: 0, overdueAmount: 0, oldestDaysLate: 0, openRequests: 0, draftInvoices: 0 }), []);
  assert.equal(DO_TODAY_EMPTY, "Nothing is waiting on you right now.");
  const page = strip(read(DASH));
  assert.ok(!/\bpost\(\s*["'`]\/reminders/.test(page), "the Dashboard never sends a reminder itself");
  assert.ok(page.includes("<Link to={r.to}"), "each Do today button is a link to its page");
});

test("RR-o1.2: the Trend score chip in the header opens Insights, and the full strip stays in the Money tab", () => {
  const page = strip(read(DASH));
  assert.match(page, /actions=\{\s*<>\s*(\{\s*\}\s*)?<TrendScoreChip score=\{iaTrendScore\} \/>/, "the chip is the header's first action");
  assert.ok(page.includes('to="/app/services/oliver_ia_insights_health"\n      data-tour="oliver-dashboard-trend-chip"'), "the chip opens Insights");
  const money = page.slice(page.indexOf('{tab === "money" && ('), page.indexOf('{tab === "activity" && ('));
  assert.ok(money.includes("<OliverIAInsightsGlance trendScore={iaTrendScore} trendHistory={iaTrendHistory} />"), "the full strip is in Money");
  const strip2 = page.slice(page.indexOf("function OliverIAInsightsGlance"));
  for (const w of ["<Sparkline data={trendHistory}", ">\n          Open Insights <ArrowUpRight", '<Link to="/app/services/argus_health"', "Open ARGUS"]) {
    assert.ok(strip2.includes(w), `the strip keeps ${w}`);
  }
});

// GATE D: the Dashboard's sections, from its code at 5e10bf7b (13 stacked sections + the two windows).
const DASH_FEATURES = [
  ["Header: title Dashboard, its subtitle", 'title="Dashboard"\n        subtitle="Everything happening in your business right now"', null],
  ["Header: Invoices", '<Link to="/app/services/oliver_invoices"><Button variant="secondary">Invoices</Button></Link>', null],
  ["Header: Open job board (primary, right-most)", '<Link to="/app/services/oliver_job_board"><Button variant="primary">Open job board</Button></Link>', null],
  ["Alerts call-out", '<EngagementAlertCallout platform="oliver" />', null],
  ["Return-from-Stripe toast with Dismiss", 'aria-label="Dismiss"', null],
  ["Set up payments card", "<SetupPaymentsCard />", "setup"],
  ["Insights strip (score, sparkline, Open Insights, Open ARGUS)", "<OliverIAInsightsGlance trendScore={iaTrendScore} trendHistory={iaTrendHistory} />", "money"],
  ["Moving from QuickBooks? line", "{topBanner}", "setup"],
  ["Suggested next steps (hints)", "<SetupHints hints={oliverHints}", null],
  ["Finish your Stripe setup banner", '"Finish your Stripe setup to start collecting payments"', null],
  ["Weekly Glance (days open the calendar, chips open the job)", "<WeeklyGlance", "week"],
  ["Four tiles: Active jobs, Revenue (paid), Outstanding, Overdue", 'data-tour="oliver-dashboard-money"', "money"],
  ["Workflows for your office", '<ProductWorkflowsLink product="oliver"', "activity"],
  ["Today card (headline, today's schedule, collected today, last 7 days)", "<TodayHero today={today} />", "today"],
  ["Upcoming jobs + Open calendar", '<div className="card-ttl">Upcoming jobs</div>', "week"],
  ["New service requests + View all", '<div className="card-ttl">New service requests</div>', "today"],
  ["Customers in arrears + View reminders", '<div className="card-ttl">Customers in arrears</div>', "money"],
  ["Recent payments + View all", '<div className="card-ttl">Recent payments</div>', "money"],
  ["Upcoming subscriptions + View all", '<div className="card-ttl">Upcoming subscriptions</div>', "money"],
  ["Recent activity + View all", '<div className="card-ttl">Recent activity</div>', "activity"],
  ["The calendar window", "<CalendarModal", null],
  ["A job's window (from a Glance chip)", "<CustomerModal\n          focusJobId={focusJobId}", null],
  ["Every read follows the location picker", 'get<DashboardStats>(withLocation("/dashboard/stats", sel))', null],
  ["A broken section hides itself, not the page", "class DashSectionBoundary", null],
];

test(`GATE D: the Dashboard keeps all ${DASH_FEATURES.length} of its sections, each in its tab`, () => {
  const page = read(DASH);
  const pane = (key) => {
    const at = page.indexOf(`{tab === "${key}" && (`);
    assert.ok(at > 0, `the ${key} pane is there`);
    const next = page.indexOf("{tab === ", at + 10);
    return page.slice(at, next > 0 ? next : page.indexOf("{calendarOpen && ("));
  };
  for (const [name, marker, tab] of DASH_FEATURES) {
    assert.ok(page.includes(marker), `${name}: still on the page`);
    if (tab) assert.ok(pane(tab).includes(marker), `${name}: in the ${tab} tab`);
  }
  // Where the setup things live: Set up, never on top of the numbers any more.
  const setupPane = pane("setup");
  assert.ok(setupPane.includes("{paymentsCard && (") && setupPane.includes("{topBanner}"));
  // The three numbers come before the tabs; the tabs before every pane.
  assert.ok(page.indexOf('data-tour="oliver-dashboard-numbers"') < page.indexOf('data-tour="oliver-dashboard-tabs"'));
  assert.ok(page.indexOf('data-tour="oliver-dashboard-tabs"') < page.indexOf('{tab === "today" && ('));
  assert.ok(page.includes('<KPICard label="Customers owe you" value={money2(billing?.outstanding)}'), "Customers owe you is the Invoices total (billing outstanding)");
});

// ══ PBP-8: Weekly Glance ═══════════════════════════════════════════════════════════════════════
test("PBP-8: a booking waiting for your yes is a booking request, never a job scheduled", () => {
  assert.equal(isBookingRequest({ type: "booking", status: "pending_confirmation" }), true);
  assert.equal(isBookingRequest({ type: "booking", status: "confirmed" }), false);
  assert.equal(isBookingRequest({ type: "job", status: "scheduled" }), false);
  assert.equal(glanceWeekWords([{ type: "booking", status: "pending_confirmation" }]), "0 jobs scheduled in the next 7 days · 1 booking request");
  assert.equal(glanceWeekWords([{ type: "job", status: "scheduled" }]), "1 job scheduled in the next 7 days");
  assert.equal(glanceCount([{ type: "booking", status: "pending_confirmation" }]).words, "1 booking request");
  assert.equal(glanceCount([{ type: "job" }, { type: "job" }, { type: "booking", status: "pending_confirmation" }]).words, "2 jobs · 1 booking request");
  assert.equal(glanceCount([]).words, "0 jobs");
  const page = strip(read(DASH));
  assert.ok(page.includes("{glanceWeekWords(dedupedEvents)} · click a day or job to drill in"), "the week line");
  assert.ok(page.includes('{dayEvents.length === 0 ? "No jobs" : glanceCount(dayEvents).words}'), "the phone's day line");
  assert.ok(page.includes("{glanceCount(dayEvents).words}"), "the computer's day line");
  assert.ok(!/dayEvents\.length\} job\{/.test(page), "no day says N jobs for a booking request");
});

// ══ RR-o3.1, o3.2: the new customer form ═════════════════════════════════════════════════════
test("RR-o3.1: an Individual's first email is Personal; a Business's main contact's is Work", () => {
  assert.equal(INDIVIDUAL_EMAIL_LABEL, "Personal");
  assert.equal(BUSINESS_EMAIL_LABEL, "Work");
  for (const key of Object.keys(ADD_DOORS)) {
    const s = initialAddState(ADD_DOORS[key]);
    assert.equal(s.person.emails[0].label, "Personal", `${key}: the person`);
    assert.equal(s.main.emails[0].label, "Work", `${key}: the main contact`);
  }
});

test("RR-o3.2: the Saved screen offers Quote them and Schedule a job (OLIVER's Contacts door), then Add another and Done", () => {
  const id = "3f0c2a10-1111-4a2b-9c3d-123456789abc";
  assert.deepEqual(savedNextSteps(ADD_DOORS["oliver-customers"], { legacy_oliver_uuid: id }), [
    { key: "quote", label: "Quote them", to: `/app/services/oliver_job_board?for_customer=${id}&create=quote`, primary: true },
    { key: "job", label: "Schedule a job", to: `/app/services/oliver_job_board?for_customer=${id}`, primary: false },
  ]);
  assert.deepEqual(savedNextSteps(ADD_DOORS["spark-contacts"], { legacy_oliver_uuid: id }), [], "SPARK's door: no OLIVER steps");
  assert.deepEqual(savedNextSteps(ADD_DOORS["oliver-new-job"], { legacy_oliver_uuid: id }), [], "a door that continues has no Saved screen");
  assert.deepEqual(savedNextSteps(ADD_DOORS["oliver-customers"], { legacy_oliver_uuid: null }), [], "no OLIVER id: nothing to open");
  const d = strip(read("src/components/customers/AddCustomerDrawer.tsx"));
  assert.ok(d.indexOf('data-testid="add-another"') < d.indexOf('data-testid="add-done"'), "Add another, then Done (GATE D: both stay)");
  assert.ok(d.includes("onClick={() => { onClose(); navigate(n.to); }}"), "each opens its page; nothing is sent or saved");
  assert.ok(d.includes("{savedLines(s, saved).map((line) => ("), "GATE D: the Saved lines stay");
  assert.ok(d.includes('{OLD_ADD_FORMS_KEPT && onOpenOld && ('), "RR-o3.3: Compare with the old form stays until he passes both");
  const board = strip(read("src/pages/oliver/OliverJobBoardPage.tsx"));
  assert.ok(board.includes('const id = searchParams.get("for_customer");') && board.includes('setPendingNew({ customerId: id, kind, subject: null, viewAs })'), "the Job Board opens that customer's window");
  assert.ok(board.includes('const kind = searchParams.get("create") === "quote" ? "quote" : "job";'), "at New quote for Quote them, New job for Schedule a job");
});

// ══ PBP-2, PBP6-3: page titles say the menu's words ═══════════════════════════════════════════
const TITLES = [
  ["src/pages/oliver/OliverContactsPage.tsx", "Contacts", "Customers"],
  ["src/pages/oliver/OliverRescheduleRequestsPage.tsx", "Reschedule Queue", "Reschedule Requests"],
  ["src/pages/oliver/OliverJobsArchivePage.tsx", "Archive", "Jobs Archive"],
  ["src/pages/oliver/OliverCrewPerformancePage.tsx", "Performance", "Team Performance"],
  ["src/pages/oliver/OliverTemplateLibraryPage.tsx", "Document Design", "Template Library"],
  ["src/pages/oliver/OliverServiceCatalogPage.tsx", "Products & Services", "Service Catalog"],
  ["src/pages/oliver/OliverWorkersPage.tsx", "Workers", "Team"],
];
test("PBP-2 / PBP6-3: each page's title is its menu row's words", () => {
  const nav = read("src/components/SubNav.tsx");
  for (const [file, title, old] of TITLES) {
    const src = read(file);
    assert.ok(nav.includes(`label: "${title}"`), `${title} is a menu row`);
    assert.ok(src.includes(`<OliverPageWrapper title="${title}"`), `${file}: the page title`);
    assert.match(src, new RegExp(`<PageHeader\\s*title="${title.replace(/[&]/g, "\\$&")}"`), `${file}: the header`);
    assert.ok(!src.includes(`title="${old}"`), `${file}: no "${old}" title left`);
  }
  assert.ok(read("src/pages/settings/PlatformTeamAccess.tsx").includes('<h1 className="text-2xl font-semibold">Team Members</h1>'), "Account menu > Team Members");
  assert.ok(read("src/components/AccountMenu.tsx").includes('label="Team Members"'));
  assert.ok(read("src/pages/OverviewPage.tsx").includes('<h1 className="text-2xl font-semibold">Home</h1>'), "Home (the rail's word)");
});

// ══ PBP-9, PBP-10: words ════════════════════════════════════════════════════════════════════════
test("PBP-9: Payments and Coupons say what things are, with no vendor name; PBP-10: Locations says Not closed / Total", () => {
  const pay = read("src/pages/oliver/OliverPaymentsPage.tsx");
  assert.ok(pay.includes('subtitle="Every payment and refund, however it was paid."'));
  assert.ok(pay.includes('header: "Payment ID",'));
  assert.ok(!pay.includes('header: "Stripe ID"') && !pay.includes("routed through your Stripe Connect account"));
  const c = strip(read("src/pages/oliver/OliverCouponsPage.tsx"));
  assert.ok(!/Synced bidirectionally|Local only|synced with Stripe/.test(c), "the lines on his words-to-remove list are gone");
  assert.ok(c.includes('header: "Online checkout",') && c.includes(">Works online too<") && c.includes(">Invoices and quotes only<"), "GATE D: the column keeps both of its states");
  const loc = read("src/pages/oliver/OliverLocationsPage.tsx");
  assert.ok(loc.includes('key: "jobs", header: "Not closed / Total", phone: "line"'));
  assert.ok(loc.includes("{l.open_jobs ?? 0}<span") && loc.includes("{l.total_jobs ?? 0}"), "GATE D: the same two numbers");
});

// ══ PBP-18: phone cards carry their labels ════════════════════════════════════════════════════
test("PBP-18: a column marked phone line is a label / value line on the card, never the bare number top right", () => {
  const slots = phoneCardSlots([
    { key: "name" }, { key: "type" },
    { key: "assigned", align: "right", phone: "line" }, { key: "completed", align: "right", phone: "line" },
  ]);
  assert.equal(slots.title.key, "name");
  assert.equal(slots.amount, null, "no unlabelled number top right");
  assert.deepEqual(slots.lines.map((c) => c.key), ["type", "assigned", "completed"]);
  // Every other page is drawn as before: an unmarked right-aligned column is still the amount.
  assert.equal(phoneCardSlots([{ key: "n" }, { key: "total", align: "right" }]).amount.key, "total");
  const perf = read("src/pages/oliver/OliverCrewPerformancePage.tsx");
  for (const k of ["assigned", "completed", "revenue", "labor_cost", "profit", "avg_job"]) {
    assert.match(perf, new RegExp(`key: "${k}",\\n[^\\n]*\\n      phone: "line",`), `Performance ${k}`);
  }
  assert.ok(read("src/pages/oliver/OliverLocationsPage.tsx").includes('{ key: "workers", header: "Workers", phone: "line",'));
  assert.ok(read("src/pages/oliver/OliverLocationsPage.tsx").includes('key: "actions", header: "", align: "right", phone: "full",'), "the Locations buttons sit at the card's foot, not top right");
});

// ══ PBP-19: Pay estimate on a phone ══════════════════════════════════════════════════════════
test("PBP-19 + GATE D: on a phone each person is a card, Estimated pay right after the name, and nothing of the table is lost", () => {
  const p = strip(read("src/pages/oliver/PayEstimateParts.tsx"));
  const phone = p.slice(p.indexOf("if (isPhone) {"), p.indexOf("<table style={{ width: \"100%\", borderCollapse: \"collapse\", minWidth: 760 }}>"));
  assert.ok(phone.length > 500, "the phone branch is there");
  assert.ok(phone.indexOf("{p.name}") < phone.indexOf(">Estimated pay<"), "the name, then Pay");
  assert.ok(phone.indexOf(">Estimated pay<") < phone.indexOf('line("Hours"'), "Pay before every other number");
  // The table's columns and controls, from its code at 5e10bf7b: Name (opens the hours), type and pay
  // type, needs a look, Hours, Rate (or Add a rate / pay basis), Pay from hours, Extras, Estimated pay,
  // Status, Adjust / Open, the hours block, the totals, the contractors' foot line.
  for (const w of ["<TypePill type={p.type} small />", "p.pay_type_words", "needsLookWords(p.needs_look)", 'line("Hours", hrs(p.hours))',
    'line("Rate"', "p.missing_pay_words", 'line("Pay from hours"', 'line("Extras", moneyOrHidden(p.extras_total, hide))', 'line("Status"',
    'data-tour="pay-estimate-adjust">{p.locked ? "Open" : "Adjust"}', "<LinesBody p={p} a={readOnly ? {} : actions} hide={hide} />",
    'sum("estimated")', 'sum("hours")', 'sum("pay_from_hours")', 'sum("extras_total")', "PAY_WORDS.contractorsFoot"]) {
    assert.ok(phone.includes(w), `the card keeps ${w}`);
  }
  assert.ok(p.includes("function LinesBody(") && p.includes("<LinesBody p={p} a={a} hide={hide} />"), "the table row and the card share the hours block");
  assert.ok(phone.includes('gridTemplateColumns: "minmax(0, 1fr)"') && phone.includes("style={{ minWidth: 0, border:"), "an opened hours block scrolls inside its card, never past the screen");
});

// ══ PBP-6: Calendar sync ════════════════════════════════════════════════════════════════════════
test("PBP-6 + GATE D: Calendar sync is a header button on Booking that opens the standard window; the editor keeps a link to it", () => {
  const b = strip(read("src/pages/oliver/OliverBookingPage.tsx"));
  const header = b.slice(b.indexOf("<PageHeader"), b.indexOf("{countSentence &&"));
  assert.ok(header.indexOf(">\n              Calendar sync\n") > 0, "the button");
  assert.ok(header.indexOf("Calendar sync") < header.indexOf("+ Create new"), "+ Create new stays the right-most, primary");
  assert.ok(b.includes('title="Calendar sync"') && b.includes('size="info"') && b.includes("<CalendarSyncCard api={calendarApi} />"), "the standard window holds the same card");
  assert.equal((b.match(/<CalendarSyncCard /g) || []).length, 1, "one card, in the window");
  assert.ok(b.includes('onClick={onOpenCalendarSync} data-tour="oliver-booking-editor-calendar-link"'), "the editor's section keeps a link");
  assert.ok(b.includes('return new URLSearchParams(window.location.search).has("calendar");'), "back from the calendar sign-in, the window opens so its outcome shows");
  // The card itself is unchanged: both providers, connect, reconnect, disconnect, the Google picker, the write switch.
  const card = read("src/pages/oliver/CalendarSyncCard.tsx");
  for (const w of ["openPicker", "savePicker", "writeSwitchState", 'params.get("calendar")', "needs_reconnect"]) assert.ok(card.includes(w), w);
});

// ══ PBP-3: Coverage ═════════════════════════════════════════════════════════════════════════════
test("PBP-3: the Coverage row shows only when Staffing is the picked crew app (a failed read fails open)", () => {
  assert.deepEqual({ ...ROWS_FOR_CREW_APP }, { oliver_coverage: "staffing" });
  assert.equal(rowShownForCrewApp("oliver_coverage", "staffing"), true);
  assert.equal(rowShownForCrewApp("oliver_coverage", "on_site"), false);
  assert.equal(rowShownForCrewApp("oliver_coverage", "none"), false, "no crew app on the plan");
  assert.equal(rowShownForCrewApp("oliver_coverage", "unknown"), false, "not read yet: not shown, so it never appears and vanishes");
  assert.equal(rowShownForCrewApp("oliver_coverage", "unreadable"), true, "a failed read fails open");
  assert.equal(rowShownForCrewApp("oliver_job_board", "on_site"), true, "every other row is untouched");
  assert.equal(crewAppAnswerOf({ crew: { allowed: true, definition: { template: "staffing" } } }), "staffing");
  assert.equal(crewAppAnswerOf({ crew: { allowed: false, definition: { template: "staffing" } } }), "none");
  assert.equal(crewAppAnswerOf(null), "none");
  const nav = strip(read("src/components/SubNav.tsx"));
  assert.ok(nav.includes("const crewApp = useCrewAppPick(config === OLIVER_NAV ? businessId : null);"), "asked on the OLIVER menu only");
  assert.ok(nav.includes('.filter((it) => productKey !== "oliver" || rowShownForCrewApp(it.key, crewApp))'));
  assert.ok(read("src/pages/oliver/OliverAppVersionsPage.tsx").includes("forgetCrewAppPick();"), "a new pick in Your apps changes the menu");
});

// ══ PBP-11: Intelligence ════════════════════════════════════════════════════════════════════════
test("PBP-11: Intelligence money reads in dollars, the opportunity tile says this month, and a move off nothing says from near zero", () => {
  // PBP-26 (29 Nov 2026) wrote every other number as the Trends catalog does too; the three money rows stay.
  for (const k of ["revenue_collected", "recurring_revenue", "outstanding_ar"]) assert.equal(OLIVER_MIRROR.formats[k], "currency", k);
  assert.equal(NEAR_ZERO_PCT, 1000);
  assert.equal(modelDeltaShort(688250), "from near zero");
  assert.equal(modelDeltaShort(52.4), "52%");
  assert.equal(modelDeltaShort(3.6), "3.6%");
  assert.equal(modelDeltaShort(null), "");
  const months = (vals) => vals;
  const payload = { metrics: {
    revenue_collected: months([3000, 3500, 4000, 4200, 4800, 5100, 5000, 5300, 5600, 6000, 4800, 5215]),
    recurring_revenue: months([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6882.5]),
  }, detail: {} };
  const { dashboards } = buildIntelligenceMirror(payload, OLIVER_MIRROR);
  const churn = dashboards.find((d) => d.key === "churn_retention");
  const opp = churn.sections.find((s) => s.key === "retention_opportunities");
  const rev = opp.dataPoints.find((d) => d.key === "revenue_collected");
  assert.equal(rev.format, "currency", "money is money");
  const area = { key: "churn_retention", group: "intelligence", dash: churn, sections: churn.sections.map((s) => ({ key: s.key, label: s.label })) };
  const k = kpiOf(area, { key: "retention_opportunities", label: "Retention Opportunities" }, rev, { range: 3, compare: "prev" });
  assert.equal(k.label, "Collected this month", "named for what it is, short enough for the tile");
  const rrOpp = opp.dataPoints.find((d) => d.key === "recurring_revenue");
  assert.equal(kpiOf(area, { key: "retention_opportunities", label: "Retention Opportunities" }, rrOpp, { range: 3, compare: "prev" }).label, "Recurring Revenue this month", "any other opportunity tile says this month after its name");
  const fc = churn.sections.find((s) => s.key === "retention_forecast").dataPoints.find((d) => d.key === "recurring_revenue");
  // PBP-26 (29 Nov 2026): a forecast tile's number is the projection, and its name says so.
  assert.equal(kpiOf(area, { key: "retention_forecast", label: "Retention Forecast" }, fc, { range: 3, compare: "prev" }).label, "Recurring Revenue in 3 months", "a forecast tile says in 3 months after its name");
  const rr = opp.dataPoints.find((d) => d.key === "recurring_revenue");
  assert.ok(rr.movementPct >= NEAR_ZERO_PCT, "the fixture is the 688250% case");
  assert.equal(insightHeadline({ dp: rr, area, section: { key: "retention_opportunities" }, text: "" }), "Recurring Revenue: up from near zero");
});
