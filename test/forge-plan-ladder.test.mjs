// HESTIA — the plan ladder on the screens (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026).
//
// THE DEFECT. No HESTIA screen named a plan or locked anything by it: an
// organization on HESTIA Standard (MS Moments) saw Fundraising, People, Intake
// and Roles open and usable. Brandon, 17 Nov: "they are only on Standard so
// they shouldn't be impacted by the new features it should just show them the
// features with the locked and upgrade paths."
//
// forge-api ENFORCES (its test/plan-ladder.test.mjs); the Portal mirrors.
//
// WHAT IS PINNED
//   the table       the approved mapping, row for row, and the three prices;
//                   the same file forge-api carries (fingerprint + side by side)
//   the menu        a row above the plan stays in the menu WITH a lock that
//                   names the plan; an opt-in row (Intake, Board review) above
//                   the plan is shown, locked, instead of hidden
//   the page        a page above the plan shows the platform's "Not in your
//                   plan" card (FeatureLocked) with the plan, its price and
//                   the way to Plan & Pricing; no new design
//   Customize       a switch above the plan is drawn locked and cannot be
//                   ticked: a Standard administrator cannot turn on a Pro one
//   Reports         the fundraising reports and dashboard are listed, locked
//   Setup           Intake requests, Taking donations and Receipt wording
//                   (Fundraising's; Brandon 17 Nov, item 25) are locked sections
//   Overview        "People to review" stays on every plan and opens People,
//                   which shows the HESTIA Pro card (Brandon 17 Nov, item 22)
//   plain words     D-HESTIA-OFF-FEATURE-RED-ALERT: "turned off" and "not in
//                   your plan" are information, never a red error
//
// MUTATION-TESTED (each broken on purpose, this file run, then put back):
//   lockOf never locks (returns null)                 -> the menu, page, switch and reports tests
//   normalizePlan: unknown word -> premium            -> "no plan, an empty one or an unknown word is Standard"
//   the plan-lock .map removed from SubNav            -> "the menu keeps every row and locks the ones above the plan"
//   the opt-in filter back to optInShown only         -> "an opt-in row above the plan is shown locked, not hidden"
//   the router's lock branch removed                  -> "a page above the plan shows the platform's Not in your plan card"
//   the locked switch gets onChange={turn}            -> "Customize cannot turn on a switch above the plan"
//   featureSwitchLock ignores the API's `locked`      -> "Customize cannot turn on a switch above the plan"
//   isInformation always false                        -> "a switched-off feature is information, never a red error"
//   the Scheduled emails dialog asks the API when off -> "a switched-off feature is information, never a red error"
//   one plan changed in hestiaPlanLadder.json         -> "the table is the approved mapping", "the table is the file forge-api carries"
//   (17 Nov) PlanLockedSection taken off Receipt wording -> "Receipt wording is locked with Fundraising …"
//   (17 Nov) the receipt status back to Set / Not set yet on Standard -> "Receipt wording is locked with Fundraising …"
//   (17 Nov) the People to review tile hidden below Pro -> "the Overview's People to review tile stays on every plan …"
//   (17 Nov) the tile sent somewhere other than People  -> "the Overview's People to review tile stays on every plan …"
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  PLAN_LADDER, PLAN_KEYS, PLAN_PRICING_ROUTE, featureLock, featureSwitchLock, isPlanRefusal, lockNeeds, lockFriendlyLine,
  lockPlansHref, LOCK_PLANS_LABEL, lockShortLine, navRowLock, normalizePlan, optInRowShown, planAtLeast, planLabel, planPrice, reportAreaLock, reportLock,
  screenLock, switchLock,
} from "../src/pages/forge/forgePlan.ts";
import { FORGE_SOFTWARE, OPT_IN_NAV, optInShown, softwareSections } from "../src/pages/forge/forgeSoftware.ts";
import { describeError, isInformation } from "../src/pages/forge/forgeErrors.ts";
import { ForgeApiError } from "../src/lib/forgeApi.ts";
import { FEATURE_OFF_WORDS } from "../src/pages/forge/forgeFeatureWords.ts";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");
const hestia = FORGE_SOFTWARE.find((sw) => sw.slug === "hestia");

/* ------------------------------------------------------------ the table */

const APPROVED = {
  fundraising: "pro",
  people: "pro",
  person_merge: "pro",
  intake: "premium",
  roles: "premium",
  reports: "standard",
  board_summary: "standard",
  organization_setup: "standard",
  customize: "standard",
  menu: "standard",
  assigned_to: "standard",
  people_to_review: "standard",
  switch_documents: "standard",
  switch_volunteer_hours: "standard",
  switch_outcomes: "standard",
  switch_assistance_payments: "standard",
  switch_board_review: "pro",
  switch_report_email: "pro",
  switch_donor_email: "pro",
};

test("the table is the approved mapping, row for row, with the three plans and their prices", () => {
  assert.deepEqual(PLAN_LADDER.plans, [
    { key: "standard", label: "HESTIA Standard", monthly: 175 },
    { key: "pro", label: "HESTIA Pro", monthly: 275 },
    { key: "premium", label: "HESTIA Premium", monthly: 395 },
  ]);
  assert.equal(PLAN_LADDER.annualDiscountPercent, 10);
  assert.deepEqual(Object.fromEntries(PLAN_LADDER.features.map((f) => [f.key, f.plan])), APPROVED);
  for (const f of PLAN_LADDER.features) {
    assert.ok(f.label && f.where, `${f.key} says what it is and where it is`);
    if (f.plan !== "standard") assert.ok(f.what, `${f.key} says what it does: the lock card shows it`);
  }
});

/* forge-api's copy. The fingerprint is of the table's CONTENT, and the same
   number is pinned in forge-api's test/plan-ladder.test.mjs. */
const FINGERPRINT = "189e03cd885695cf42c647426799c24a0d3a6324f854c6d27168253ac8902273";
const fingerprint = (file) => crypto.createHash("sha256")
  .update(JSON.stringify(JSON.parse(fs.readFileSync(file, "utf8")))).digest("hex");

test("the table is the file forge-api carries (same fingerprint; the same content when forge-api is beside this repo)", () => {
  const mine = path.resolve("src/pages/forge/hestiaPlanLadder.json");
  assert.equal(fingerprint(mine), FINGERPRINT,
    "src/pages/forge/hestiaPlanLadder.json changed: change forge-api's lib/hestiaPlanLadder.json the same way, then both pins");
  /* On a machine that holds both repos side by side (hl-portal beside
     hl-forge, int-portal beside int-forge) the two files are compared directly. */
  const root = path.resolve(".");
  const name = path.basename(root);
  const beside = name.replace(/portal/i, "forge");
  const sibling = path.join(path.dirname(root), beside, "lib", "hestiaPlanLadder.json");
  if (beside !== name && fs.existsSync(sibling)) {
    assert.deepEqual(JSON.parse(fs.readFileSync(sibling, "utf8")), JSON.parse(fs.readFileSync(mine, "utf8")),
      `forge-api's table (${sibling}) differs from this one`);
  }
});

test("every screen and switch the table names is real, and every menu page is on exactly one row", () => {
  const paths = hestia.screens.map((sc) => sc.path || "overview");
  for (const f of PLAN_LADDER.features) for (const p of f.screens ?? []) assert.ok(paths.includes(p), `${f.key}: no screen "${p}"`);
  const src = read("src/lib/forgeApi.ts");
  for (const f of PLAN_LADDER.features.filter((x) => x.switch)) assert.match(src, new RegExp(`'${f.switch}'`), `${f.switch} is a FeatureKey`);
  const owned = PLAN_LADDER.features.flatMap((f) => f.screens ?? []);
  assert.equal(new Set(owned).size, owned.length, "no page is on two rows");
});

/* ------------------------------------------------------------ the plan */

test("no plan, an empty one or an unknown word is Standard, the lowest paid plan", () => {
  for (const t of [undefined, null, "", "  ", "business", "lite", "free", 7]) assert.equal(normalizePlan(t), "standard", String(t));
  assert.equal(normalizePlan(" Pro "), "pro");
  assert.equal(normalizePlan("PREMIUM"), "premium");
  assert.deepEqual(PLAN_KEYS, ["standard", "pro", "premium"]);
  assert.equal(planAtLeast("standard", "pro"), false);
  assert.equal(planAtLeast("premium", "pro"), true);
  assert.equal(planLabel("pro"), "HESTIA Pro");
  assert.equal(planPrice("premium"), 395);
});

/* ------------------------------------------------------------ the menu */

/* The menu pages each plan does NOT have (their labels, as the menu shows them). */
const LOCKED = {
  standard: ["Intake", "Board review", "Donations", "Campaigns", "Pledges", "Recurring Gifts", "Funds", "Acknowledgements", "People", "Roles"],
  pro: ["Intake", "Roles"],
  premium: [],
};
const navKey = (sc) => `forge_hestia_${sc.path || "overview"}`;

test("the menu keeps every row and locks the ones above the plan", () => {
  const menu = softwareSections(hestia).flatMap((sec) => sec.screens);
  assert.equal(menu.length, 21, "the plan ladder takes no page out of the menu");
  for (const plan of PLAN_KEYS) {
    const locked = menu.filter((sc) => navRowLock(navKey(sc), plan) !== null).map((sc) => sc.label);
    assert.deepEqual(locked, LOCKED[plan], plan);
  }
  /* Until the plan is known nothing is locked: a lock is not drawn on a guess. */
  assert.deepEqual(menu.filter((sc) => navRowLock(navKey(sc), null) !== null), []);
  /* The lock names the plan that has the page. */
  assert.equal(lockNeeds(navRowLock("forge_hestia_donations", "standard")), "HESTIA Pro");
  assert.equal(lockNeeds(navRowLock("forge_hestia_intake", "pro")), "HESTIA Premium");
  assert.equal(lockNeeds(navRowLock("forge_hestia_board-review", "standard")), "HESTIA Pro");
  /* Another product's rows, and FORGE's own line rows, are never HESTIA's to lock. */
  for (const k of ["forge_integrations", "stella_report_library", "spark_people", "forge_other_people"]) {
    assert.equal(navRowLock(k, "standard"), null, k);
  }

  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /const forgePlan = useForgePlan\(/, "the menu reads the organization's plan");
  assert.match(nav, /const planLock = productKey === "forge" \? navRowLock\(it\.key, forgePlan\) : null;\s*\n\s*return planLock \? \{ \.\.\.it, locked: true as const, lockedNeeds: lockNeeds\(planLock\) \} : it;/,
    "a row above the plan is marked locked, with the plan it needs");
  assert.match(nav, /title=\{`Requires \$\{item\.lockedNeeds \?\? requirementLabel\(item\.key, visCtx\)\}`\}/, "and the lock says that plan");
  /* The locked row is still a link to its page, where the card is: it is not removed or disabled. */
  assert.doesNotMatch(nav, /filter\(\(it\) => !it\.locked\)/);
});

test("an opt-in row above the plan is shown locked, not hidden; at its plan it follows its switch", () => {
  const off = { intake: false, board_review: false };
  assert.deepEqual([...OPT_IN_NAV.keys()].sort(), ["forge_hestia_board-review", "forge_hestia_intake"]);
  for (const key of OPT_IN_NAV.keys()) {
    assert.equal(optInShown(key, off), false, "off, it is out of the menu today");
    assert.equal(optInRowShown(key, "standard", optInShown(key, off)), true, `${key}: Standard sees it, locked`);
    assert.ok(navRowLock(key, "standard"));
    assert.equal(optInRowShown(key, "premium", optInShown(key, off)), false, `${key}: Premium has it, so it waits for its switch`);
    assert.equal(optInRowShown(key, "premium", true), true);
    assert.equal(optInRowShown(key, null, false), false, "plan unknown: as before");
  }
  assert.equal(optInRowShown("forge_hestia_board-review", "pro", false), false, "Pro has Board review: hidden until switched on");
  assert.equal(optInRowShown("forge_hestia_intake", "pro", false), true, "Pro has no Intake: shown locked");
  assert.equal(optInRowShown("forge_hestia_clients", "standard", true), true);

  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /\.filter\(\(it\) => productKey !== "forge" \|\| optInRowShown\(it\.key, forgePlan, optInShown\(it\.key, optInOn\)\)\)/);
});

/* ------------------------------------------------------------ the page */

/* 19 Nov 2026 (Brandon: "we don't need to put the prices here just go to the new FORGE plan and pricing with friendly
   message here"; approved mockup walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html screen 2): no price on the lock, the friendly
   line, and See HESTIA plans to FORGE Plan & Pricing with the plan picked. */
test("a page above the plan shows the platform's Not in your plan card, with the plan, the friendly line and See HESTIA plans (no price)", () => {
  const lock = screenLock("donations", "standard");
  assert.deepEqual(lock, {
    feature: "fundraising", label: "Fundraising",
    what: "Donations, campaigns, pledges, recurring gifts, funds and acknowledgement letters, with the fundraising reports.",
    plan: "pro", planLabel: "HESTIA Pro", priceMonthly: 275,
  });
  assert.equal(lockFriendlyLine(lock),
    "Fundraising comes with HESTIA Pro and Premium. Have a look at what each plan adds; when you're ready, you can move up in a couple of clicks and everything you have entered stays just as it is.");
  assert.equal(lockFriendlyLine(screenLock("roles", "pro")),
    "Roles comes with HESTIA Premium. Have a look at what each plan adds; when you're ready, you can move up in a couple of clicks and everything you have entered stays just as it is.");
  assert.equal(lockShortLine(lock), "Part of HESTIA Pro.");
  assert.doesNotMatch(lockFriendlyLine(lock) + lockShortLine(lock), /\$\d/, "no price on a lock");
  assert.equal(lockPlansHref(lock), "/app/services/forge_plans?software=hestia&feature=fundraising");
  assert.equal(LOCK_PLANS_LABEL, "See HESTIA plans");
  assert.equal(PLAN_PRICING_ROUTE, "/app/settings/plan-pricing");
  for (const p of ["", "clients", "assistance", "services", "volunteers", "providers", "funders", "applications", "reports", "board-summary", "setup", "customize"]) {
    for (const plan of PLAN_KEYS) assert.equal(screenLock(p, plan), null, `${p || "overview"} is on every plan`);
  }
  assert.equal(screenLock("people", "pro"), null);
  assert.equal(screenLock("intake", "premium"), null);

  /* No new design: the lock IS components/FeatureLocked.tsx, given the plan and one more line. */
  const card = read("src/pages/forge/ForgePlanLock.tsx");
  assert.match(card, /import FeatureLocked from '\.\.\/\.\.\/components\/FeatureLocked';/);
  assert.match(card, /<FeatureLocked\s+name=\{lock\.label\}[\s\S]*?requiredPlan=\{lock\.planLabel\}[\s\S]*?sentence=\{lockFriendlyLine\(lock\)\}\s*plansHref=\{lockPlansHref\(lock\)\}\s*plansLabel=\{LOCK_PLANS_LABEL\}/);
  assert.doesNotMatch(card, /extra=|lockPriceLine/, "no price line under the card");
  const locked = read("src/components/FeatureLocked.tsx");
  assert.match(locked, /Not in your plan/);
  /* Every other product keeps View plans to Plan & Pricing (the defaults). */
  assert.match(locked, /plansHref = "\/app\/settings\/plan-pricing",\s*plansLabel = "View plans",/, "other products' button still goes to Plan & Pricing");
  assert.match(locked, /href=\{plansHref\}[\s\S]*?\{plansLabel\}/);

  const router = read("src/pages/forge/ForgeSoftwareRouter.tsx");
  assert.match(router, /const lock = screenLock\(screen\.path, plan\);\s*\n\s*if \(lock\) \{[\s\S]*?<ForgePlanLocked lock=\{lock\}>\s*\{body\}\s*<\/ForgePlanLocked>/,
    "the router puts the card over the real page");
  assert.match(router, /if \(!planSettled\) \{/, "and waits for the plan, so a reload never shows a locked page first");
});

/* ------------------------------------------------------------ Customize */

test("Customize cannot turn on a switch above the plan: it is drawn locked, never ticked, with no way to change it", () => {
  for (const key of ["board_review", "report_email", "donor_email"]) {
    assert.equal(switchLock(key, "standard")?.plan, "pro", key);
    assert.equal(switchLock(key, "pro"), null);
    /* The API's own answer wins: locked there is locked here, whatever this screen thinks the plan is. */
    assert.equal(featureSwitchLock(key, { locked: true, plan: "pro" }, null)?.planLabel, "HESTIA Pro");
    assert.equal(featureSwitchLock(key, { locked: true, plan: "pro" }, "premium")?.planLabel, "HESTIA Pro");
    assert.equal(featureSwitchLock(key, { locked: false }, "standard"), null);
    /* An API older than the ladder says nothing: the plan table decides. */
    assert.equal(featureSwitchLock(key, {}, "standard")?.priceMonthly, 275);
    assert.equal(featureSwitchLock(key, {}, "pro"), null);
  }
  for (const key of ["documents", "volunteer_hours", "outcomes", "assistance_payments"]) {
    for (const plan of PLAN_KEYS) assert.equal(featureSwitchLock(key, {}, plan), null, `${key} is a Standard switch`);
  }

  const page = read("src/pages/forge/ForgeCustomizePage.tsx");
  const from = page.indexOf("const lock = featureSwitchLock(key, f, plan);");
  assert.ok(from > 0, "the Features tab asks for each switch's lock");
  const lockedRow = page.slice(from, page.indexOf("return (", page.indexOf("data-feature-locked", from) + 400));
  assert.match(lockedRow, /if \(lock\) \{/);
  assert.match(lockedRow, /<input type="checkbox"[^>]*checked=\{false\}[^>]*disabled[^>]*\/>/, "the locked switch is unticked and disabled");
  assert.doesNotMatch(lockedRow, /onChange|turn\(/, "and nothing in the locked row can change it");
  assert.match(lockedRow, /<PlanLockNote lock=\{lock\}/, "it says the plan and the way to the plans");
  const note = read("src/pages/forge/ForgePlanLock.tsx");
  assert.match(note, /<a href=\{lockPlansHref\(lock\)\}[^>]*>\{LOCK_PLANS_LABEL\}<\/a>/);
});

/* ------------------------------------------------------------ Reports and Setup */

test("the fundraising reports and dashboard are locked below Pro; every other report is on every plan", () => {
  const fundraising = ["giving-summary", "donor-summary", "lybunt-sybunt", "campaign-performance", "fund-activity", "gift-size",
    "recurring-health", "pledge-status", "receipts-due"];
  for (const r of fundraising) {
    assert.equal(reportLock(r, "standard")?.planLabel, "HESTIA Pro", r);
    assert.equal(reportLock(r, "pro"), null);
  }
  for (const r of ["people-served", "services-delivered", "demographics", "committed-vs-paid", "assistance-limit", "volunteer-hours",
    "program-activity", "assistance-summary", "people-roles", "funder-pipeline", "funder-reports", "statement-of-activities", "functional-expense"]) {
    assert.equal(reportLock(r, "standard"), null, r);
  }
  assert.equal(reportAreaLock("fundraising", "standard")?.plan, "pro");
  for (const a of ["overview", "programs", "grants", "money"]) assert.equal(reportAreaLock(a, "standard"), null, a);

  const page = read("src/pages/forge/ForgeReportsPage.tsx");
  assert.match(page, /const reportPlanLock = reportKey \? reportLock\(reportKey, plan\) : null;/);
  assert.match(page, /if \(reportKey && reportPlanLock\) \{[\s\S]*?<ForgePlanLocked lock=\{reportPlanLock\} compact/, "a locked report opens the card, not the report");
  assert.match(page, /\) : areaPlanLock \? \(\s*<ForgePlanLocked lock=\{areaPlanLock\} compact/, "a locked dashboard shows the card, and asks the API nothing");
  assert.match(page, /lockedTabs=\{lockedTabs\}/);
  assert.match(page, /lockedReport=\{lockedReport\}/);
});

test("Organization Setup stays on every plan, with Intake requests and Taking donations locked sections", () => {
  assert.equal(featureLock("intake", "standard")?.planLabel, "HESTIA Premium");
  assert.equal(featureLock("intake", "pro")?.planLabel, "HESTIA Premium");
  assert.equal(featureLock("fundraising", "standard")?.planLabel, "HESTIA Pro");
  assert.equal(featureLock("fundraising", "pro"), null);
  assert.equal(featureLock("organization_setup", "standard"), null);
  const page = read("src/pages/forge/ForgeSetupPage.tsx");
  assert.match(page, /\{intakeLock\s*\? <ForgePlanLocked lock=\{intakeLock\} compact><ForgeIntakeSetup locked \/><\/ForgePlanLocked>\s*: <ForgeIntakeSetup \/>\}/);
  assert.match(page, /<PlanLockedSection lock=\{donateLock\}[^>]*>\s*<Card title="Taking donations">/);
  assert.match(page, /useForgeIntake\(plan !== null && !intakeLock\)/, "a plan without Intake never asks for the intake setting");
});

test("Receipt wording is locked with Fundraising (HESTIA Pro) on Standard, the same way as Taking donations", () => {
  const page = read("src/pages/forge/ForgeSetupPage.tsx").replace(/\r\n/g, "\n");
  /* The same lock (Fundraising's), the same wrapper, over the real card, Save button and all. */
  assert.match(page, /<SetupPanel id="receipt" active=\{section\}>\s*<PlanLockedSection lock=\{donateLock\} description="[^"]+">\s*<Card title=\{sectionLabel\('receipt'\)\} action=\{saveButton\('receipt'\)\}>/);
  assert.match(page, /<SetupPanel id="donate" active=\{section\}>\s*<PlanLockedSection lock=\{donateLock\}/);
  assert.match(page, /const donateLock = featureLock\('fundraising', plan\);/);
  const receipt = page.slice(page.indexOf('<SetupPanel id="receipt"'), page.indexOf("{intakeReleased && ("));
  assert.match(receipt, /<\/Card>\s*<\/PlanLockedSection>\s*<\/SetupPanel>/, "the whole card is under the lock");
  /* Where its status would be, the section says the plan that has it. */
  assert.match(page, /if \(\(id === 'donate' \|\| id === 'receipt'\) && donateLock\) return \{ text: donateLock\.planLabel, tone: 'slate' as const \};/);
  /* On Standard that is HESTIA Pro; on Pro and Premium nothing is locked. */
  assert.equal(featureLock("fundraising", "standard")?.planLabel, "HESTIA Pro");
  assert.equal(featureLock("fundraising", "pro"), null);
  assert.equal(featureLock("fundraising", "premium"), null);
  /* The other two typed sections stay open on every plan. */
  for (const id of ["legal", "fiscal"]) {
    assert.match(page, new RegExp(`<SetupPanel id="${id}" active=\\{section\\}>\\s*<Card `), `${id} is not under a lock`);
  }
});

test("the Overview's People to review tile stays on every plan and opens People, which shows the HESTIA Pro card on Standard", () => {
  const page = read("src/pages/forge/ForgeOverviewPage.tsx").replace(/\r\n/g, "\n");
  /* The tile is drawn whenever the API sent the people numbers: nothing about the plan decides it. */
  assert.match(page, /const pp = peopleRecordsEnabled \? data\?\.people \?\? null : null;/);
  assert.match(page, /\{pp && \(\s*\/\*[^*]*\*\/\s*<StatTile\s+label=\{`\$\{names\('people'\)\.plural\} to review`\}[\s\S]*?to=\{`\$\{R\('people'\)\}\?needs_review=1`\}\s*\/>/);
  assert.doesNotMatch(page, /useForgePlan|featureLock|screenLock/, "the Overview is a Standard screen: it reads no plan");
  /* Where it goes is People, and People below Pro is the platform's Not in your plan card (the router test above). */
  assert.deepEqual(screenLock("people", "standard"), {
    feature: "people", label: "People",
    what: "One record per person or organization: donor, volunteer, board member, or someone you serve.",
    plan: "pro", planLabel: "HESTIA Pro", priceMonthly: 275,
  });
  assert.equal(screenLock("people", "pro"), null);
  /* A refused read under the card is not a red error. */
  assert.match(read("src/pages/forge/ForgeLayout.tsx"), /\{error && !underPlanLock && \(/);
});

/* ------------------------------------------------------------ plain words */

test("a switched-off feature is information, never a red error (D-HESTIA-OFF-FEATURE-RED-ALERT)", () => {
  const off = new ForgeApiError(409, "feature_off", {
    userMessage: "Scheduled report emails are turned off for your organization. An administrator can turn them on under Customize.", code: "feature_off",
  });
  const plan = new ForgeApiError(403, "plan_required", { userMessage: "Fundraising is part of HESTIA Pro ($275 a month).", code: "plan_required" });
  assert.equal(isInformation(off), true);
  assert.equal(isInformation(plan), true);
  assert.equal(isInformation(new ForgeApiError(409, "intake_off", { userMessage: "Intake isn't turned on.", code: "intake_off" })), true);
  assert.equal(isPlanRefusal(plan), true);
  assert.equal(isPlanRefusal(off), false);
  /* The sentence a person reads is still the API's own. */
  assert.equal(describeError(off, "the scheduled emails"), off.userMessage);
  /* Real failures and refusals about the person stay errors. */
  assert.equal(isInformation(new ForgeApiError(403, "not_permitted", { userMessage: "Your role can't see this.", code: "not_permitted" })), false);
  assert.equal(isInformation(new ForgeApiError(500, "internal_error")), false);
  assert.equal(isInformation(new ForgeApiError(409, "feature_off")), false, "no sentence to show: not information");
  assert.equal(isInformation(new Error("network")), false);
  assert.match(FEATURE_OFF_WORDS.report_email, /^Scheduled report emails are turned off for your organization\. An administrator can turn them on/);

  /* Reports > Scheduled emails: off or locked is said in ordinary ink, BEFORE the red branch, and the API is not asked. */
  const dash = read("src/pages/forge/ForgeReportsDashboard.tsx");
  const dialog = dash.slice(dash.indexOf("export function ScheduledEmailsDialog"), dash.indexOf("/* --------------------------------------------------------- the dashboard */"));
  assert.match(dialog, /if \(!ready \|\| planLock \|\| !featuresLoaded \|\| off\) return undefined;/, "nothing is asked while it is off or locked");
  const lockedAt = dialog.indexOf("{planLock ?");
  const offAt = dialog.indexOf(": off || info ?");
  const errorAt = dialog.indexOf(': error ? <p role="alert"');
  assert.ok(lockedAt > 0 && offAt > lockedAt && errorAt > offAt, "locked, then off, then (only for a real failure) the error");
  assert.doesNotMatch(dialog.slice(offAt, errorAt), /fr-down|role="alert"|red/, "the off sentence is not red and not an alert");
  /* A report whose feature is off (Volunteer hours, Committed against paid) says so in ordinary ink too. */
  const page = read("src/pages/forge/ForgeReportsPage.tsx");
  assert.match(page, /setRunInfo\(isInformation\(err\)\)/);
  assert.match(page, /className=\{runInfo\s*\? 'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700'/);
  /* Under the lock card the page's own error card stands aside: the card already says why. */
  assert.match(read("src/pages/forge/ForgeLayout.tsx"), /\{error && !underPlanLock && \(/);
});

/* ------------------------------------------------------------ Gate B: Tour, Self Guided, How To */

test("the Tour and the How To say which plan has what, in the plan table's words", async () => {
  const { HESTIA_PAGES, hestiaKey, planWords } = await import("../src/journeys/content/hestiaPages.ts");
  const { HESTIA_HOWTO } = await import("../src/help/howto/hestia.ts");
  const { TOPIC } = await import("../src/help/howto/hestia-plans.ts");
  /* Every menu page above the lowest plan: its Tour stop names the plan, and says what a lower plan sees. */
  for (const f of PLAN_LADDER.features.filter((x) => x.plan !== "standard")) {
    for (const p of f.screens ?? []) {
      const body = HESTIA_PAGES[hestiaKey(p)].body;
      assert.ok(body.includes(`It comes with ${planLabel(f.plan)}.`), `${p}: the Tour says ${planLabel(f.plan)}`);
      assert.match(body, /small lock and the page says Not in your plan, with a See HESTIA plans button\.$/, p);
    }
  }
  for (const p of ["", "clients", "assistance", "services", "volunteers", "providers", "funders", "applications"]) {
    assert.equal(planWords(p), "", `${p || "overview"} is on every plan: no plan words`);
    assert.doesNotMatch(HESTIA_PAGES[hestiaKey(p)].body, /Not in your plan/);
  }
  assert.match(HESTIA_PAGES[hestiaKey("customize")].body, /A feature that belongs to a higher plan shows locked/);
  assert.match(HESTIA_PAGES[hestiaKey("setup")].body, /Intake requests comes with HESTIA Premium; Receipt wording and Taking donations come with HESTIA Pro/);
  assert.match((HESTIA_HOWTO.find((t) => t.id === "hestia-settings")?.sections.find((s) => s.heading === "Your plan")?.text ?? []).join(" "),
    /In Organization Setup, Intake requests comes with HESTIA Premium; Receipt wording and Taking donations come with HESTIA Pro\./);
  assert.match(HESTIA_PAGES[hestiaKey("reports")].body, /The Fundraising dashboard and its reports come with HESTIA Pro/);

  /* The How To: every HESTIA document that touches a plan-owned feature has a "Your plan" section that agrees with the table. */
  const yourPlan = (id) => (HESTIA_HOWTO.find((t) => t.id === id).sections.find((s) => s.heading === "Your plan")?.text ?? []).join(" ");
  assert.match(yourPlan("hestia-basics"), /HESTIA Pro adds Fundraising .*People with merging \(under Contacts\), Board review, Scheduled report emails and Email acknowledgements to donors\./);
  assert.match(yourPlan("hestia-basics"), /HESTIA Premium adds Intake \(under Programs\) and Roles \(under Settings\)\./);
  assert.match(yourPlan("hestia-fundraising"), /Fundraising comes with HESTIA Pro and HESTIA Premium/);
  assert.match(yourPlan("hestia-contacts"), /People, and merging two records of the same person, come with HESTIA Pro\./);
  assert.match(yourPlan("hestia-programs"), /Board review comes with HESTIA Pro, and Intake with HESTIA Premium\./);
  assert.match(yourPlan("hestia-settings"), /Roles comes with HESTIA Premium/);
  assert.match(yourPlan("hestia-settings"), /Board review, Scheduled report emails and Email acknowledgements to donors come with HESTIA Pro/);
  assert.match(yourPlan("hestia-reports"), /The Fundraising dashboard and its reports .* come with HESTIA Pro\./);
  assert.match(yourPlan("hestia-reports"), /it says they are turned off and who can turn them on/);
  const plans = TOPIC.sections.find((s) => s.heading === "What each plan has").text.join(" ");
  assert.match(plans, /HESTIA Pro adds Fundraising/);
  assert.match(plans, /HESTIA Premium adds Intake and Roles/);
  assert.ok(TOPIC.sections.some((s) => s.heading === "What you see for a feature above your plan"));
  /* Prices live on FORGE Plan & Pricing only (19 Nov 2026), never in the help words. */
  const words = JSON.stringify([HESTIA_HOWTO, TOPIC, HESTIA_PAGES]);
  for (const p of PLAN_LADDER.plans) assert.ok(!words.includes("$" + p.monthly), "the help words carry no price: " + p.monthly);
});
