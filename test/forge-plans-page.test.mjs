// test/forge-plans-page.test.mjs - FORGE Plan & Pricing, the HESTIA lock card without prices, the FORGE card,
// and D-PLAN-HASH-FORGE-HESTIA (approved 19 Nov 2026, Brandon: "forge mockup approved"; scope
// scopes-and-research/SCOPE_FORGE_PLANS_PAGE_2026-11-19.md, mockup walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html).
//
//   1. the picker      the software this business has, in the set order; the rest behind "See our other custom
//                      software solutions"; a business with none sees all of them (scope question 2)
//   2. the plans       HESTIA's from the ladder; what each adds; the comparison; prices and the yearly 10%
//   3. Your plan       the button's words, what locks on a move down, the staff warning, the discount (q 3, 6)
//   4. the page        wired to /billing/change, the add-on window, the waitlist, the admin and client words
//   5. Gate D          every "port" row of the old FORGE card and lock card is in the new code (the parity test)
//   6. the hash        #plan-forge_hestia opens the FORGE card (D-PLAN-HASH-FORGE-HESTIA)
//
// MUTATION-TESTED (19 Nov 2026), each red then restored:
//   planCardHash forge_hestia -> 'plan-forge_hestia'            -> "6. #plan-forge_hestia opens the FORGE card"
//   FORGE_PLANS_ORDER with database before analytics             -> "1. the picker ..."
//   lockFriendlyLine with the price put back                     -> "5. Gate D ... lock card"
//   the FORGE card's Manage plan link removed                    -> "5. Gate D ... FORGE card"
//   locksOnMoveDown that forgets Premium's rows                  -> "3. moving down ..."
//   the page's changePlan product changed to 'forge'             -> "4. the page ..."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FORGE_PLANS_ORDER, FORGE_PLANS_SOFTWARE, FORGE_PLANS_ROUTE, FORGE_BOOKING_URL, HESTIA_STAFF_INCLUDED,
  buttonWords, comparisonRows, cyclePrice, direction, discountPercent, discountWords, forgePlansHref, headline,
  hestiaPlanAdds, initialPlan, lockFeature, locksOnMoveDown, money, openSoftware, otherSoftware, pickerSoftware,
  pickerSub, planHasFeature, plansWithFeature, staffWarning,
} from "../src/pages/forge/forgePlansCatalog.ts";
import { PLAN_LADDER, lockFriendlyLine, lockShortLine, lockPlansHref, screenLock } from "../src/pages/forge/forgePlan.ts";
import { planCardIdFromHash } from "../src/lib/planCardHash.ts";
import { plansNavKey, plansNavRoute, FORGE_SOFTWARE } from "../src/pages/forge/forgeSoftware.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const owns = (...keys) => new Set(keys);

/* ------------------------------------------------------------------ 1 */

test("1. the picker: owned software in the set order, the rest behind the other link, all of them for a business with none", () => {
  assert.deepEqual(FORGE_PLANS_ORDER, ["hestia", "analytics", "database"], "HESTIA, IDA Visual Analytics & Custom Reports, FORGE Database");
  assert.equal(FORGE_PLANS_SOFTWARE.analytics.name, "IDA Visual Analytics & Custom Reports");
  /* HESTIA only (Harbor Light / Summit Lawn on DEV): one button, the other two behind the link. */
  assert.deepEqual(pickerSoftware(owns("forge_hestia", "oliver")), ["hestia"]);
  assert.deepEqual(otherSoftware(owns("forge_hestia")), ["analytics", "database"]);
  /* Two (later): both, HESTIA first, whatever order they were bought in. */
  assert.deepEqual(pickerSoftware(owns("visual_analytics", "forge_hestia")), ["hestia", "analytics"]);
  assert.deepEqual(otherSoftware(owns("visual_analytics", "forge_hestia")), ["database"]);
  /* None: all three are buttons, and there is no "other" link. */
  assert.deepEqual(pickerSoftware(owns("spark")), ["hestia", "analytics", "database"]);
  assert.deepEqual(otherSoftware(owns("spark")), []);
  /* The page opens on the address's software, else the first button. */
  assert.equal(openSoftware(null, owns("forge_hestia")), "hestia");
  assert.equal(openSoftware("database", owns("forge_hestia")), "database");
  assert.equal(openSoftware("nonsense", owns("visual_analytics")), "analytics");
  assert.equal(forgePlansHref("hestia", { feature: "fundraising" }), "/app/services/forge_plans?software=hestia&feature=fundraising");
  assert.equal(FORGE_PLANS_ROUTE, "/app/services/forge_plans");
  /* The picker's small line. */
  assert.equal(pickerSub("hestia", "standard"), "Your plan: Standard");
  assert.equal(pickerSub("hestia", null), "From $175.00 a month");
  assert.equal(pickerSub("database", null), "Coming soon");
  assert.equal(headline("hestia", "standard", true), "You're on HESTIA Standard");
  assert.equal(headline("analytics", null, true), "You're looking at IDA Visual Analytics & Custom Reports");
  assert.equal(headline("hestia", null, false), "Pick the custom software you want to look at");
  /* The SubNav picker's key for Visual Analytics is the same key this page reads (SubNav VISUAL_ANALYTICS_KEY). */
  assert.match(read("src/components/SubNav.tsx"), /export const VISUAL_ANALYTICS_KEY = "visual_analytics";/);
  assert.equal(FORGE_PLANS_SOFTWARE.analytics.ownKey, "visual_analytics");
  /* The discovery call is the sign-up's (SignupPage FORGE_BOOKING_URL). */
  assert.ok(read("src/pages/signup/SignupPage.tsx").includes(`const FORGE_BOOKING_URL = '${FORGE_BOOKING_URL}';`));
});

/* ------------------------------------------------------------------ 2 */

test("2. HESTIA's plans are the ladder's: prices, staff users, what each adds, and the comparison", () => {
  const H = FORGE_PLANS_SOFTWARE.hestia;
  assert.deepEqual(H.plans.map((p) => [p.key, p.name, p.monthly, p.staff]), [["standard", "Standard", 175, 5], ["pro", "Pro", 275, 10], ["premium", "Premium", 395, 25]]);
  assert.deepEqual(H.plans.map((p) => p.monthly), PLAN_LADDER.plans.map((p) => p.monthly), "the list prices are the ladder's");
  assert.deepEqual(HESTIA_STAFF_INCLUDED, { standard: 5, pro: 10, premium: 25 });
  assert.equal(H.plans[0].line, "5 staff users, volunteers free");
  assert.equal(H.plans[1].lead, "Everything in Standard, plus");
  assert.equal(H.plans[2].lead, "Everything in Pro, plus");
  /* Pro: the mockup's rows in its order, from the ladder (Fundraising first). */
  assert.deepEqual(hestiaPlanAdds("pro").map((r) => r.label), [
    "Fundraising", "Donations on your website with IDA Shop", "People", "Merging people", "Board review", "Scheduled report emails", "Email acknowledgements to donors",
  ]);
  assert.equal(hestiaPlanAdds("pro")[0].what, PLAN_LADDER.features.find((f) => f.key === "fundraising").what);
  assert.deepEqual(hestiaPlanAdds("premium").map((r) => r.label), ["Intake", "Roles"]);
  assert.deepEqual(H.plans[2].soon, ["Volunteer self-service", "Referrals between agencies", "More than one program"]);
  /* The comparison: every ladder row above Standard, against the three plans, then staff users. */
  const rows = comparisonRows();
  assert.equal(rows[4].what, "Fundraising (6 pages, 9 reports)");
  assert.deepEqual(rows.map((r) => r.what).slice(5, 12), ["People", "Merging people", "Board review", "Scheduled report emails", "Email acknowledgements to donors", "Intake", "Roles"]);
  assert.deepEqual(rows[4].cells, [false, true, true]);
  assert.deepEqual(rows.find((r) => r.what === "Intake").cells, [false, false, true]);
  assert.deepEqual(rows.at(-1), { what: "Staff users", cells: [5, 10, 25] });
  for (const f of PLAN_LADDER.features.filter((x) => x.plan !== "standard")) assert.ok(rows.some((r) => r.what.startsWith(f.label)), f.key);
  /* Yearly: 10% less a month; Pro annual $247.50, billed $2,970.00 a year. */
  assert.equal(cyclePrice(275, "annual"), 247.5);
  assert.equal(cyclePrice(275, "monthly"), 275);
  assert.equal(cyclePrice(275, "annual", 250), 250, "Stripe's yearly price wins when it is read");
  assert.equal(money(247.5 * 12), "$2,970.00");
  /* The coming-soon software carry getida.ai's prices and sell nothing. */
  assert.deepEqual(FORGE_PLANS_SOFTWARE.analytics.plans.map((p) => p.monthly), [49.99, 149.99, 399.99]);
  assert.deepEqual(FORGE_PLANS_SOFTWARE.database.plans.map((p) => [p.name, p.monthly]), [["Starter", 19], ["Standard", 79], ["Pro", 299]]);
  assert.equal(FORGE_PLANS_SOFTWARE.analytics.live, false);
  assert.equal(FORGE_PLANS_SOFTWARE.database.live, false);
});

/* ------------------------------------------------------------------ 3 */

test("3. Your plan: from a lock the plan with the feature is chosen; the button's words; moving down; the discount", () => {
  assert.deepEqual(lockFeature("fundraising"), { key: "fundraising", label: "Fundraising", plan: "pro" });
  assert.equal(lockFeature("reports"), null, "a Standard row is never a reason");
  assert.equal(initialPlan("hestia", "standard", "fundraising"), "pro");
  assert.equal(initialPlan("hestia", "standard", "intake"), "premium");
  assert.equal(initialPlan("hestia", "pro", "fundraising"), "pro", "a plan that has it stays");
  assert.equal(initialPlan("hestia", "standard", null), "standard");
  assert.equal(initialPlan("hestia", null, null), "standard");
  assert.equal(initialPlan("database", null, "fundraising"), "starter");
  assert.equal(planHasFeature("pro", "fundraising"), true);
  assert.equal(planHasFeature("premium", "fundraising"), true);
  assert.equal(planHasFeature("standard", "fundraising"), false);
  assert.equal(plansWithFeature("pro"), "HESTIA Pro and Premium");
  assert.equal(plansWithFeature("premium"), "HESTIA Premium");

  assert.equal(direction("hestia", "standard", "pro"), "up");
  assert.equal(direction("hestia", "pro", "standard"), "down");
  assert.equal(direction("hestia", "pro", "pro"), "same");
  assert.equal(direction("hestia", null, "pro"), "new");
  assert.equal(buttonWords("hestia", "standard", "pro"), "Upgrade to HESTIA PRO");
  assert.equal(buttonWords("hestia", "standard", "standard"), "This is your current plan");
  assert.equal(buttonWords("hestia", "pro", "standard", "2026-12-13T00:00:00Z"), "Move down to HESTIA STANDARD on Dec 13");
  assert.equal(buttonWords("hestia", null, "standard"), "Get HESTIA STANDARD");

  assert.deepEqual(locksOnMoveDown("pro", "standard"), ["Fundraising", "People", "Merging people", "Board review", "Scheduled report emails", "Email acknowledgements to donors"]);
  assert.deepEqual(locksOnMoveDown("premium", "pro"), ["Intake", "Roles"]);
  assert.equal(locksOnMoveDown("premium", "standard").length, 8);
  assert.deepEqual(staffWarning({ active: 8, selected: "standard", extra: 0, renewsAt: "2026-12-13T00:00:00Z" }), {
    head: "8 staff users are active; Standard has 5.",
    body: "Before December 13, 2026, pick 5 to keep, or add 3 extra staff users ($15 a month each).",
  });
  assert.equal(staffWarning({ active: 5, selected: "standard", extra: 0 }), null);
  assert.equal(staffWarning({ active: 8, selected: "standard", extra: 3 }), null, "extra staff users count");
  assert.equal(staffWarning({ active: null, selected: "standard", extra: 0 }), null, "an unread count says nothing");

  /* Question 3: list prices on the plans; Your plan says what a discounted business pays (the subscription's coupon). */
  assert.equal(discountPercent({ percent_off: 60 }), 60);
  assert.equal(discountPercent({ amount_off: 500 }), 0);
  assert.equal(discountPercent(null), 0);
  assert.equal(discountWords({ percent_off: 60, name: "Nonprofit" }), "Your 60% discount");
  assert.equal(discountWords({ amount_off: 500 }), "Your discount");
  assert.equal(discountWords(null), null);
});

/* ------------------------------------------------------------------ 4 */

test("4. the page: its route, the picker, the button on /billing/change, the add-on window, the waitlist, and who may press", () => {
  const app = read("src/App.tsx");
  assert.match(app, /const ForgePlansPage = lazy\(\(\) => import\('\.\/pages\/forge\/ForgePlansPage'\)\);/);
  assert.ok(app.indexOf('path="services/forge_plans"') > 0 && app.indexOf('path="services/forge_plans"') < app.indexOf('path="services/:serviceKey"'), "before the catch-all");
  const page = read("src/pages/forge/ForgePlansPage.tsx");
  assert.match(page, /<h1[^>]*>FORGE Plan &amp; Pricing<\/h1>/);
  assert.match(page, /'See our other custom software solutions'/);
  assert.match(page, /setParams\(\{ software: k \}\)/, "a picker button changes the address");
  assert.match(page, />Live usage</);
  assert.match(page, /Choose your plan/);
  assert.match(page, /\{S\.short\} \{sel\.name\}: included/);
  assert.match(page, /'See full feature comparison'/);
  assert.match(page, />Your plan</);
  assert.match(page, /'Annual -10%'/);
  assert.match(page, /changePlan\(\{ token: t\.accessToken, tenantId: activeTenantId, body: \{ product: 'forge_hestia', billing_cycle: cycle, plan: sel\.key \} \}\)/);
  assert.match(page, /if \(r\?\.mode === 'checkout' && r\.url\) \{ leaveForCheckout\(r\.url\); return; \}/);
  assert.match(page, /forgetForgeAccess\(\);/, "after a change the locks read the plan again");
  assert.match(page, /<AddonDialog[\s\S]*?initialQty=\{extra\}/, "extra staff users: the price before anything is charged");
  assert.match(page, /EXTRA_STAFF_ADDON/);
  assert.match(page, /submitWaitlist\(\{\s*product: 'forge'/, "Tell me when it's ready is the waitlist");
  assert.match(page, /"Tell me when it's ready"/);
  assert.match(page, /Want it built around your data\? Book a discovery call/);
  assert.match(page, /viewer === 'viewing_client'[\s\S]*?You're viewing a client's business\. \{SWITCH_TO_OWN_BUSINESS\}/);
  assert.match(page, /!canBill \? \([\s\S]*?\{MEMBER_BUTTON\}[\s\S]*?\{MEMBER_NOTE\}/);
  assert.match(page, /Manage every \{BRAND\.platformShortName\} product in one place\./);
  assert.match(page, /Open Plan &amp; Pricing &rarr;/);
  for (const a of ["forge-plans-picker", "forge-plans-other", "forge-plans-usage", "forge-plans-tiers", "forge-plans-included", "forge-plans-compare", "forge-plans-your-plan", "forge-plans-extra-staff"]) {
    assert.ok(page.includes(`data-tour="${a}"`), a);
  }
  /* HESTIA > Settings > Plan & Pricing: the section's last row. */
  const hestia = FORGE_SOFTWARE.find((s) => s.slug === "hestia");
  assert.equal(hestia.plansSection, "Settings");
  assert.equal(plansNavKey("hestia"), "forge_hestia_plans");
  assert.equal(plansNavRoute("hestia"), "/app/services/forge_plans?software=hestia");
  assert.match(read("src/components/SubNav.tsx"), /\.\.\.\(sw\.plansSection === sec\.label \? \[\{ key: plansNavKey\(sw\.slug\), label: "Plan & Pricing", route: plansNavRoute\(sw\.slug\) \}\] : \[\]\)/);
  /* Words: no em dashes, never tenant. */
  for (const rel of ["src/pages/forge/ForgePlansPage.tsx", "src/pages/forge/forgePlansCatalog.ts"]) {
    const text = read(rel).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    /* What a person reads: quoted words and the text between tags (identifiers like activeTenantId are code). */
    const shown = [...text.matchAll(/'([^'\n]*)'|"([^"\n]*)"|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3]).join("\n");
    assert.ok(!/tenant/i.test(shown), `${rel} says tenant`);
    assert.ok(!text.includes(String.fromCharCode(0x2014)), `${rel} has an em dash`);
  }
});

/* ------------------------------------------------------------------ 5 */

test("5. Gate D: every port row of the old FORGE card is on the new card or the page", () => {
  const card = read("src/pages/settings/TenantSettings.tsx");
  const page = read("src/pages/forge/ForgePlansPage.tsx");
  /* name, badge, description */
  assert.match(card, /\{ key: "forge",  name: "FORGE",  desc: "Custom software, integrations, and platform builds",/);
  assert.match(card, /const hestiaLive = p\.key === "forge" \? subByProduct\.get\("forge_hestia"\) : undefined;/);
  /* "HESTIA Standard is on your plan. Renews ..." (card) and "You're on HESTIA Standard" (page) */
  assert.match(card, /is on your plan\{renews \? `\. Renews \$\{renews\}` : ""\}\./);
  assert.match(page, /headline\(sw, current, mine\.length > 0\)/);
  /* "Integrations - Coming soon": dropped (question 8, recommended: integrations are ARGUS's since 11 Nov) */
  assert.ok(!card.includes(">Integrations - Coming soon<"));
  /* "Plan changes handled by us" -> Manage plan (his ask), to the page */
  const forgeActions = card.slice(card.indexOf('{p.key === "forge" ? ('), card.indexOf(') : isActive && stellaFree'))
    .split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.match(forgeActions, /to=\{forgePlansHref\("hestia"\)\}[\s\S]*?Manage plan/);
  assert.ok(!forgeActions.includes("Plan changes handled by us"));
  /* The three checkout buttons -> See FORGE plans on the card; the plans and checkout on the page */
  assert.match(forgeActions, /to=\{FORGE_PLANS_ROUTE\}[\s\S]*?See FORGE plans/);
  assert.ok(!card.includes('<CatalogPlanPicker product="forge_hestia"'));
  assert.match(page, /product: 'forge_hestia'/);
  /* Payment method & invoices (card) */
  assert.match(forgeActions, /onClick=\{\(\) => openPortal\(p\.key\)\}[\s\S]*?"Payment method & invoices"/);
  /* "Ask us about a custom FORGE build" -> Book a discovery call (page) */
  assert.match(page, /Book a discovery call/);
  assert.match(page, /href=\{FORGE_BOOKING_URL\}/);
  /* Billing admin only / viewing a client: the card's note stays, the page says the same */
  assert.match(card, /You're viewing a client's business\. \$\{SWITCH_TO_OWN_BUSINESS\}/);
  assert.match(card, /'Only a business admin can change billing\. Ask an admin on your team\.'/);
  assert.match(page, /MEMBER_BUTTON/);
});

test("5. Gate D: every port row of the old lock card is on the new one; the price is dropped (his yes, 19 Nov)", () => {
  const lock = screenLock("donations", "standard");
  const card = read("src/pages/forge/ForgePlanLock.tsx");
  const fl = read("src/components/FeatureLocked.tsx");
  /* the real page greyed behind, NOT IN YOUR PLAN, the feature's name, the plan pill, the ladder's sentence */
  assert.match(fl, /pointer-events-none select-none opacity-40 grayscale/);
  assert.match(fl, /data-feature-locked-heading[\s\S]{0,80}Not in your plan/);
  assert.match(fl, /\{requiredPlan\.toUpperCase\(\)\}/);
  assert.match(card, /name=\{lock\.label\}[\s\S]*?description=\{description \?\? \(lock\.what \|\| undefined\)\}[\s\S]*?requiredPlan=\{lock\.planLabel\}/);
  /* "Upgrade to HESTIA Pro to turn it on." -> the friendly line (his words, question 5) */
  assert.equal(lockFriendlyLine(lock), "Fundraising comes with HESTIA Pro and Premium. Have a look at what each plan adds; when you're ready, you can move up in a couple of clicks and everything you have entered stays just as it is.");
  assert.match(fl, /\{sentence \? \([\s\S]*?\{sentence\}[\s\S]*?\) : \([\s\S]*?This isn&apos;t included in your current plan/, "other products keep their sentence");
  /* the price, the yearly saving, "on the FORGE card": dropped */
  assert.doesNotMatch(lockFriendlyLine(lock) + lockShortLine(lock), /\$|a month|yearly|FORGE card/);
  assert.doesNotMatch(card, /lockPriceLine|priceWords|extra=/);
  /* View plans -> See HESTIA plans, to the page with the plan picked */
  assert.equal(lockPlansHref(lock), "/app/services/forge_plans?software=hestia&feature=fundraising");
  assert.match(card, /plansHref=\{lockPlansHref\(lock\)\}\s*plansLabel=\{LOCK_PLANS_LABEL\}/);
  /* Ask a question */
  assert.match(fl, /href=\{CONSULTING_CLIENT_V2 \? "\/app\/consulting\/requests\?new=1" : "\/app\/consulting\/projects"\}[\s\S]*?Ask a question/);
  /* one-row note: "Part of HESTIA Pro." and See HESTIA plans */
  assert.equal(lockShortLine(lock), "Part of HESTIA Pro.");
  assert.match(card, /<span>\{lockShortLine\(lock\)\}<\/span>\s*<a href=\{lockPlansHref\(lock\)\}[^>]*>\{LOCK_PLANS_LABEL\}<\/a>/);
  /* the menu row's lock with the plan's name: unchanged */
  assert.match(read("src/components/SubNav.tsx"), /lockNeeds/);
  /* every other product keeps View plans to the hub */
  assert.match(fl, /plansHref = "\/app\/settings\/plan-pricing",\s*plansLabel = "View plans",/);
  assert.doesNotMatch(read("src/components/PlanWall.tsx"), /plansHref|plansLabel|sentence=/);
});

/* ------------------------------------------------------------------ 6 */

test("6. #plan-forge_hestia opens the FORGE card (D-PLAN-HASH-FORGE-HESTIA)", () => {
  assert.equal(planCardIdFromHash("#plan-forge_hestia"), "plan-forge");
  assert.equal(planCardIdFromHash("#plan-forge"), "plan-forge");
  assert.equal(planCardIdFromHash("#plan-oliver"), "plan-oliver");
  assert.equal(planCardIdFromHash("plan-stella"), "plan-stella");
  assert.equal(planCardIdFromHash("#plan-nothing"), null);
  assert.equal(planCardIdFromHash("#oliver-addons"), null);
  assert.equal(planCardIdFromHash(""), null);
  /* The card's id is plan-<key> with the key "forge"; the page scrolls to what the helper answers. */
  assert.match(read("src/pages/settings/TenantSettings.tsx"), /id=\{`plan-\$\{p\.key\}`\}/);
  const routes = read("src/pages/settings/SettingsRoutes.tsx");
  assert.match(routes, /const id = planCardIdFromHash\(window\.location\.hash\);\s*if \(!id\) return;/);
  assert.match(routes, /document\.getElementById\(id\)/);
});
