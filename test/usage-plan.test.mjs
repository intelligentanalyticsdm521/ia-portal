// test/usage-plan.test.mjs — Settings → AI and agent usage
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21, agreed with Brandon 21 Oct
// 2026). One usage pool per business, said as a percentage (customers never
// see credits); the plans Free (comes with Pro), Lite (comes with Business),
// Standard, Extra and Max; one-time boosts for 90 days; the agents at $10 for
// the first and $5 for each after, or included with that platform's Business
// plan; at 100% work waits and nothing is charged automatically (the credit
// packs and the automatic top-up are gone).
//
// The pure half (lib/usagePlan.ts) is executed; the page, the hook and the
// header meter are source-pinned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";

import {
  USAGE_PLAN_ROUTE, OLD_DATA_PLAN_ROUTE, USAGE_PLAN_TITLE, USAGE_PLANS, currentPlan, usedWords, usedPercent, usageFullWords, hasNoPool,
  NO_AI_WORDS, daysThisMonth, ACTION_ROLE, usageByAgent, shareWords, coversWords, planCredits, boostLines,
  fmtUsd, priceWords, checkoutBody, CHECKOUT_PATH, OFFERS_PATH, offerOf, agentPriceWords, BOOSTS, BOOST_TERMS_WORDS, AT_100_WORDS,
  agentSwitchOn, SWITCH_ON_CONTACT_WORDS, AGENT_SWITCH_KEYS,
} from "../src/lib/usagePlan.ts";
import { ROLES } from "../src/lib/team.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const page = read("src/pages/settings/UsagePlanPage.tsx");
const hook = read("src/hooks/useCredits.ts");
const app = read("src/App.tsx");
const modal = read("src/components/consulting/ClientTenantModal.tsx");
const badge = read("src/components/ArgusBalanceBadge.tsx");
const tiles = read("src/pages/settings/SettingsRoutes.tsx");
const arionApi = read("src/lib/arionApi.ts");

const bal = (o) => ({ granted: 0, used: 0, remaining: 0, plan: null, renewal_date: "2026-11-01", ...o });

/* ── where it lives ──────────────────────────────────────────────────── */

test("Settings → AI and agent usage is the page; the old Data Plan address lands here; the header meter opens it", () => {
  assert.equal(USAGE_PLAN_ROUTE, "/app/settings/usage-plan");
  assert.equal(USAGE_PLAN_TITLE, "AI and agent usage");
  assert.equal(existsSync(path.join(ROOT, "src/pages/settings/ArgusDataPlanPage.tsx")), false);
  assert.match(app, /<Route path="settings\/usage-plan" element=\{<UsagePlanPage \/>\} \/>/);
  assert.match(app, /<Route path="settings\/argus-data-plan" element=\{<Navigate to="\/app\/settings\/usage-plan" replace \/>\} \/>/);
  assert.match(modal, /<Route path="settings\/usage-plan" element=\{<UsagePlanPage \/>\} \/>/, "view-as reaches the same page");
  assert.match(badge, /navigate\(USAGE_PLAN_ROUTE\)/, "the header meter opens the page");
  assert.match(tiles, /\{ to: '\/app\/settings\/usage-plan', label: 'AI and agent usage',/);
  assert.match(page, /<Link to="\/app\/settings\/plan-pricing"/, "linked to and from Plan & Pricing");
  assert.equal(OLD_DATA_PLAN_ROUTE, "/app/settings/argus-data-plan");
});

/* ── the plan ────────────────────────────────────────────────────────── */

test("the five plans: Free comes with Pro, Lite with Business, then Standard, Extra (was Pro) and Max", () => {
  assert.deepEqual(USAGE_PLANS.map((p) => p.featureKey), ["usage_plan_free", "usage_plan_lite", "usage_plan_standard", "usage_plan_extra", "usage_plan_max"]);
  assert.deepEqual(USAGE_PLANS.map((p) => p.times), ["1x", "1.5x", "3x", "6x", "15x"]);
  assert.equal(USAGE_PLANS[0].comesWith, "Comes with every Pro plan");
  assert.equal(USAGE_PLANS[1].comesWith, "Comes with every Business plan");
  assert.deepEqual(currentPlan(null, null, "extra"), { key: "extra", name: "Extra" });
  assert.deepEqual(currentPlan(null, null, "pro"), { key: "extra", name: "Extra" }, "the old name of Extra");
  assert.deepEqual(currentPlan({ usage_plan_free: { allowed: true }, usage_plan_lite: { allowed: true } }, null), { key: "lite", name: "Lite" });
  assert.deepEqual(currentPlan(null, "usage_plan_max"), { key: "max", name: "Max" });
  assert.deepEqual(currentPlan(null, "something-else"), { key: null, name: "Not set yet" });
});

test("the meter is a percentage, never credits; at 100% work waits and nothing is charged; below Pro there is no AI", () => {
  assert.equal(usedWords(bal({ used_percent: 62, remaining: 152, plan_credits: 400, carry_credits: 0, used_month: 248 })), "62% used this month");
  assert.equal(usedWords(null, { tier: "free", used_percent: 40 }), "40% used this month", "from the plan answer");
  assert.equal(usedWords(null), "We couldn't read your usage just now.", "unknown is never a zero");
  assert.equal(usedPercent(bal({ used_percent: 140 })), 100);
  const full = bal({ used_percent: 100, remaining: 0, plan_credits: 400, carry_credits: 0, used_month: 400 });
  assert.equal(usageFullWords(full), "This month's AI and agent usage is used up. Work waits until the month starts again, or until you add a boost or a bigger plan. Nothing is charged automatically.");
  assert.equal(usageFullWords(bal({ used_percent: 50, remaining: 200, plan_credits: 400, carry_credits: 0, used_month: 200 })), null);
  const none = bal({ remaining: 0, plan_credits: 0, carry_credits: 0, used_month: 0, used_percent: null });
  assert.equal(hasNoPool(none), true);
  assert.equal(usedWords(none), NO_AI_WORDS);
  assert.equal(usedWords(null, { tier: null, included_tier: null }), NO_AI_WORDS, "the plan answer: below Pro");
  assert.equal(usageFullWords(none), null, "no pool is not 'used up'");
  for (const w of [usedWords(full), usageFullWords(full), NO_AI_WORDS, AT_100_WORDS, BOOST_TERMS_WORDS]) assert.doesNotMatch(w, /credit/i, w);
  assert.equal(daysThisMonth(new Date(2026, 9, 15)), 15);
});

test("the boosts held, each with its end; a boost is 90 days and used after the monthly plan", () => {
  assert.deepEqual(boostLines({ boosts: [{ plan_key: "boost_20x", credits: 8000, expires_at: "2027-01-19T12:00:00.000Z" }] }), ["Boost 20x: good until Jan 19, 2027"]);
  assert.deepEqual(boostLines(null), []);
  assert.match(BOOST_TERMS_WORDS, /90 days from the day you buy it, and it is used after your monthly plan runs out/);
  assert.deepEqual(BOOSTS.map((b) => b.key), ["20x", "50x"]);
});

/* ── used, by agent and by role, as shares ───────────────────────────── */

test("each kind of metered work sits on the agent and role that does it, and is shown as its share of the pool", () => {
  for (const [kind, target] of Object.entries(ACTION_ROLE)) {
    if (target.startsWith("agent:")) continue;
    assert.ok(ROLES.some((r) => r.key === target), `${kind} -> ${target} is a role`);
  }
  const out = usageByAgent([
    { action_type: "arion.content_draft", credits_spent: 30 },
    { action_type: "arion.social_copy", credits_spent: "5" },
    { action_type: "spark.responder_draft", credits_spent: 12 },
    { action_type: "page_add", credits_spent: 25 },
  ], [{ action_type: "page_add", description: "Generate a full new page" }]);
  assert.equal(out.total, 72);
  assert.deepEqual(out.agents.map((a) => [a.agent, a.credits]), [["arion", 35], ["oliver", 12]]);
  assert.deepEqual(out.other, [{ words: "Generate a full new page", credits: 25 }]);
  assert.equal(shareWords(35, 400), "9%");
  assert.equal(shareWords(1, 400), "under 1%");
  assert.equal(shareWords(5, null), null, "no pool: no share invented");
  assert.match(page, /shareWords\(a\.credits, pool\)/);
  assert.doesNotMatch(stripComments(page), /credits['"]?\s*\}|\{[^}]*\.credits\.toLocaleString/, "no credit number is printed");
});

test("what a plan covers, from what each kind of work typically uses (its real cost), never a per-action price", () => {
  const prices = [
    { action_type: "arion.content_draft", credits_per_call: 12, typical_credits: 3 },
    { action_type: "spark.campaign_agent_draft", credits_per_call: 7, typical_credits: 2 },
    { action_type: "spark.responder_draft", credits_per_call: 4, typical_credits: 1 },
  ];
  assert.equal(coversWords("Standard", 3000, prices), "Standard covers about 1,000 blog posts, or 1,500 campaign drafts, or 3,000 inquiry replies a month.");
  assert.equal(coversWords("Free", 1000, prices.slice(0, 1)), "Free covers about 333 blog posts a month.");
  assert.equal(coversWords("Max", null, prices), null, "no monthly figure: nothing said");
  assert.equal(coversWords("Free", 1000, [{ action_type: "arion.content_draft", credits_per_call: 12, typical_credits: null }]), null, "no history: nothing guessed, and the old price is never read");
  assert.equal(planCredits({ usage_plan_standard: { allowed: true, terms: { credits_month: 3000 } } }, "standard"), 3000);
  assert.match(page, /coversWords\(p\.name, planCredits\(features, p\.key\), pricing\)/);
});

/* ── buying: OLIVER checkouts, Stripe's prices ───────────────────────── */

test("a purchase is one kind and key sent to OLIVER's checkout; prices are Stripe's, read from the offers", () => {
  assert.equal(CHECKOUT_PATH, "/argus/checkout");
  assert.equal(OFFERS_PATH, "/argus/offers");
  assert.deepEqual(checkoutBody("boost", "20x"), { kind: "boost", key: "20x" });
  assert.deepEqual(checkoutBody("usage_plan", "max"), { kind: "usage_plan", key: "max" });
  assert.deepEqual(checkoutBody("agent", "arion"), { kind: "agent", key: "arion" });
  assert.equal(checkoutBody("boost", "10x"), null, "something the checkout would refuse is never sent");
  assert.equal(checkoutBody("usage_plan", "free"), null, "Free and Lite come with a plan; they are not bought");
  const offers = { items: [{ kind: "boost", key: "20x", price_cents: 19900, interval: null, on_sale: true }, { kind: "usage_plan", key: "standard", price_cents: 2900, interval: "month", on_sale: true }], agent_prices: { first_cents: 1000, additional_cents: 500 } };
  assert.equal(priceWords(offerOf(offers, "boost", "20x")), "$199 one time");
  assert.equal(priceWords(offerOf(offers, "usage_plan", "standard")), "$29 a month");
  assert.equal(priceWords(offerOf(offers, "boost", "50x")), null, "not in Stripe: no price invented");
  assert.equal(agentPriceWords(offers), "$10 a month for your first agent, $5 for each after. A platform's Business plan includes its own agent and ARGUS.");
  assert.equal(fmtUsd(2999), "$29.99");
  assert.match(hook, /const body = checkoutBody\(kind, key\);/);
  assert.match(hook, /oliver\.post<\{ checkout_url: string; price_cents\?: number \}>\(CHECKOUT_PATH, body\)/);
  assert.match(page, /const data = await credits\.checkout\(kind, key\);/);
  assert.match(page, /window\.location\.href = data\.checkout_url;/);
  assert.match(page, /setBuyError\(`The checkout didn't start, so nothing was charged\. \$\{apiErrorMessage\(e\)\}`\);/);
  assert.equal(/(?<![.\w$])(?:window\s*\.\s*)?(alert|confirm|prompt)\s*\(/.test(stripComments(page)), false);
});

test("nothing is charged automatically: the credit packs and the automatic top-up are gone", () => {
  for (const src of [page, hook, arionApi]) {
    assert.doesNotMatch(stripComments(src), /AutoTopoff|auto-topoff|topUpBody|PACK_SIZES|packPriceCents/);
  }
});

/* ── the agents ──────────────────────────────────────────────────────── */

test("each agent: included with its platform's Business plan, switched on, at its price, needs a plan first, coming soon, or unknown", () => {
  assert.deepEqual(AGENT_SWITCH_KEYS.map((a) => a.featureKey), ["agent_arion", "agent_spark", "agent_oliver", "agent_stella", "agent_argus"]);
  const pro = { arion: { owned: true, tier: "pro", decided: true }, spark: { owned: true, tier: "standard", decided: true }, oliver: { owned: false, decided: true } };
  assert.deepEqual(agentSwitchOn("spark", { bought: true, included: true }, { spark: { owned: true, tier: "business", decided: true } }),
    { state: "included", words: "SPARK's agent is included with your SPARK Business plan." });
  assert.equal(agentSwitchOn("argus", { bought: true, included: true }, pro).words, "ARGUS's agent is included with your Business plan.");
  assert.equal(agentSwitchOn("arion", { bought: true, allowed: true }, pro).state, "on");
  assert.equal(agentSwitchOn("arion", { bought: false, allowed: false, price_cents: 1000 }, pro).state, "available");
  assert.equal(agentSwitchOn("spark", null, pro).words, "SPARK's agent can be switched on from SPARK Pro.");
  assert.equal(agentSwitchOn("oliver", null, pro).words, "OLIVER's agent works inside OLIVER. Add OLIVER Pro or above first.");
  assert.equal(agentSwitchOn("stella", { bought: true, allowed: true }, pro).state, "coming_soon");
  assert.equal(agentSwitchOn("argus", null, pro).state, "available", "ARGUS: any platform at Pro");
  assert.equal(agentSwitchOn("argus", null, { spark: { owned: true, tier: "standard", decided: true } }).state, "needs_plan", "Standard has no agents");
  assert.equal(agentSwitchOn("arion", null, null).state, "unknown");
  const NOW = Date.parse("2026-10-15T12:00:00Z");
  assert.deepEqual(agentSwitchOn("arion", { bought: false, allowed: false, trial_ends_at: "2026-10-29T12:00:00Z" }, pro, null, NOW),
    { state: "trial", words: "ARION is on a two-week trial until 29 Oct." });
  assert.match(SWITCH_ON_CONTACT_WORDS, /^Switch it on under Settings -> AI and agent usage\./);
  assert.match(page, /onClick=\{\(\) => void buy\('agent', a\)\}/);
  assert.match(page, /\(st\.state === 'available' \|\| st\.state === 'trial'\) && offer\?\.on_sale/);
});

/* ── the words ───────────────────────────────────────────────────────── */

test("the page's and the header meter's words: plain, no credits, no model or vendor, no raw key, no old data plan name", () => {
  for (const src of [page, badge]) {
    const words = screenWords(src);
    assert.ok(words.length > 3, "the extractor sees the source");
    const BANNED = /\bcredits?\b|\bmodels?\b|action[ _]type|founder|provider|tenant|anthropic|claude|openai|sonnet|haiku|opus|data plan|data pack|top[- ]?up/i;
    assert.deepEqual(words.filter((w) => BANNED.test(w)), []);
  }
  assert.equal(/>\s*\{p\.action_type\}\s*</.test(page), false, "a price row's key is never printed");
});

// Brandon, 3 Nov 2026: the SPARK Sales add-on is retired; the card says which SPARK plan includes Sales and sells nothing.
test("Plan & Pricing links to AI and agent usage and says Sales comes with SPARK Pro and Business, with no Sales checkout; the header dialog renders on the page body", () => {
  const plan = read("src/pages/settings/TenantSettings.tsx");
  const addons = read("src/components/billing/UsageAndSalesAddOns.tsx");
  assert.match(plan, /\{!data\?\.owner && <UsageAndSalesAddOns canBill=\{canBill\} \/>\}/);
  assert.match(addons, /<Link to=\{USAGE_PLAN_ROUTE\}/);
  assert.doesNotMatch(addons, /checkout\('sales'/, "the Sales add-on is never sold");
  assert.doesNotMatch(addons, /offerOf\(offers, 'sales'/, "no Sales price is read");
  assert.match(addons, /Sales comes with SPARK Pro and SPARK Business, with nothing extra to buy\./);
  assert.match(badge, /\{createPortal\(<IadmModal/, "the dialog is not trapped under the side menu");
});
