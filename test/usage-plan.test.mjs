// test/usage-plan.test.mjs — Settings → Usage plan (scope
// SCOPE_PLATFORM_AGENTS_2026-10-15 §2.4, §2.7). It replaced, and deleted, the
// ARGUS AI Data Plan screen (and its test, argus-data-plan-plain-words): one
// business-wide pool of credits by plan (Free, Standard, Pro, Max), credits
// used by agent and by role, top-ups through Stripe checkout, and the agents'
// switch-ons (from Pro).
//
// The pure half (lib/usagePlan.ts) is executed; the page and the hook are
// source-pinned. MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";

import {
  USAGE_PLAN_ROUTE, OLD_DATA_PLAN_ROUTE, USAGE_PLANS, currentPlan, creditsLeftWords, outOfCreditsWords,
  daysThisMonth, ACTION_ROLE, usageByAgent, PACK_SIZES, packPriceCents, fmtUsd, topUpBody, CHECKOUT_PATH,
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

/* ── where it lives, and what it replaced ────────────────────────────── */

test("Settings → Usage plan is the page; the ARGUS AI Data Plan screen is deleted and its address lands here", () => {
  assert.equal(USAGE_PLAN_ROUTE, "/app/settings/usage-plan");
  assert.equal(existsSync(path.join(ROOT, "src/pages/settings/ArgusDataPlanPage.tsx")), false);
  assert.equal(existsSync(path.join(ROOT, "test/argus-data-plan-plain-words.test.mjs")), false);
  assert.match(app, /<Route path="settings\/usage-plan" element=\{<UsagePlanPage \/>\} \/>/);
  assert.match(app, /<Route path="settings\/argus-data-plan" element=\{<Navigate to="\/app\/settings\/usage-plan" replace \/>\} \/>/);
  assert.match(modal, /<Route path="settings\/usage-plan" element=\{<UsagePlanPage \/>\} \/>/, "view-as reaches the same page");
  assert.equal(/ArgusDataPlanPage/.test(app + modal), false);
  assert.match(badge, /navigate\(USAGE_PLAN_ROUTE\);/, "the credits badge opens the usage plan");
  assert.match(tiles, /\{ to: '\/app\/settings\/usage-plan', label: 'Usage plan',/);
  assert.equal(/argus-data-plan|ARGUS AI Data Plan/.test(tiles), false);
  assert.equal(OLD_DATA_PLAN_ROUTE, "/app/settings/argus-data-plan");
});

/* ── the plan ────────────────────────────────────────────────────────── */

test("the plan: the plan answer's tier first, then the catalog rows, then the balance's name; else not set yet", () => {
  assert.deepEqual(USAGE_PLANS.map((p) => p.featureKey), ["usage_plan_free", "usage_plan_standard", "usage_plan_pro", "usage_plan_max"]);
  assert.deepEqual(currentPlan(null, null, "pro"), { key: "pro", name: "Pro" });
  assert.deepEqual(currentPlan({ usage_plan_free: { allowed: true }, usage_plan_standard: { allowed: true } }, null), { key: "standard", name: "Standard" });
  assert.deepEqual(currentPlan(null, "argus_max_monthly"), { key: "max", name: "Max" });
  assert.deepEqual(currentPlan(null, "something-else"), { key: null, name: "Not set yet" });
  assert.deepEqual(currentPlan(null, null, "space"), { key: null, name: "Not set yet" }, "an unknown tier is not a plan");
});

test("credits left, and out of credits: every role waits and nothing is spent", () => {
  assert.equal(creditsLeftWords({ granted: 2000, used: 750, remaining: 1250, plan: null, renewal_date: null }), "1,250 of 2,000 credits left");
  assert.equal(creditsLeftWords({ granted: 0, used: 0, remaining: 40, plan: null, renewal_date: null }), "40 credits left");
  assert.equal(creditsLeftWords(null), "We couldn't read your credits just now.", "unknown is never a zero");
  assert.equal(outOfCreditsWords({ granted: 100, used: 100, remaining: 0, plan: null, renewal_date: null }),
    "You're out of credits. Every role is waiting, and nothing is spent, until you top up or the month starts again.");
  assert.equal(outOfCreditsWords({ granted: 100, used: 10, remaining: 90, plan: null, renewal_date: null }), null);
  assert.equal(outOfCreditsWords(null), null, "unknown says nothing");
  assert.equal(daysThisMonth(new Date(2026, 9, 15)), 15);
  assert.equal(daysThisMonth(new Date(2026, 9, 1)), 1);
});

/* ── used, by agent and by role ──────────────────────────────────────── */

test("each kind of metered work sits on the agent and role that does it; the Responder's is OLIVER's Virtual Assistant's", () => {
  for (const [kind, target] of Object.entries(ACTION_ROLE)) {
    if (target.startsWith("agent:")) continue;
    assert.ok(ROLES.some((r) => r.key === target), `${kind} -> ${target} is a role`);
  }
  const out = usageByAgent([
    { action_type: "arion.content_draft", credits_spent: 30 },
    { action_type: "arion.social_copy", credits_spent: "5" },
    { action_type: "spark.responder_draft", credits_spent: 12 },
    { action_type: "spark.subject_lines", credits_spent: 3 },
    { action_type: "oliver.insight_report", credits_spent: 4 },
    { action_type: "page_add", credits_spent: 25 },
    { action_type: "arion.content_draft", credits_spent: 0 },
  ], [{ action_type: "page_add", description: "Generate a full new page" }]);
  assert.equal(out.total, 79);
  assert.deepEqual(out.agents.map((a) => [a.agent, a.credits]), [["arion", 35], ["spark", 3], ["oliver", 16]]);
  assert.deepEqual(out.agents.find((a) => a.agent === "oliver").roles, [
    { key: "oliver.assistant", name: "Virtual Assistant", credits: 12 },
    { key: "", name: "Other work", credits: 4 },
  ]);
  assert.deepEqual(out.agents[0].roles.map((r) => r.name), ["Blog Posts", "Social Media"]);
  assert.deepEqual(out.other, [{ words: "Generate a full new page", credits: 25 }], "work no role does is named by its price row, never its key");
  assert.deepEqual(usageByAgent([{ action_type: "unknown.kind", credits_spent: 2 }]).other, [{ words: "Other work", credits: 2 }]);
  assert.deepEqual(usageByAgent(null), { total: 0, agents: [], other: [] });
});

/* ── top-ups ─────────────────────────────────────────────────────────── */

test("a top-up is one of the seeded packs, one-time, sent to the existing checkout route", () => {
  assert.deepEqual([...PACK_SIZES], [50, 100, 150, 200, 250, 300, 400, 500, 750, 1000], "the sizes oliver-api POST /argus/checkout accepts");
  assert.equal(packPriceCents(200), 2000);
  assert.equal(packPriceCents(250), 2250, "10% off");
  assert.equal(packPriceCents(1000), 8000, "20% off");
  assert.equal(fmtUsd(2250), "$22.50");
  assert.deepEqual(topUpBody(200), { credits: 200, mode: "onetime" });
  assert.equal(topUpBody(123), null, "a size the checkout would refuse is never sent");
  assert.equal(CHECKOUT_PATH, "/argus/checkout");
  assert.match(hook, /const body = topUpBody\(credits\);\s*if \(!body\) throw new Error\("Pick one of the pack sizes shown\."\);\s*return oliver\.post<\{ checkout_url: string \}>\(CHECKOUT_PATH, body\);/);
  assert.match(page, /const data = await credits\.checkout\(packSize\);/);
  assert.match(page, /window\.location\.href = data\.checkout_url;/);
  assert.match(page, /setCheckoutError\(`The checkout didn't start, so nothing was charged\. \$\{apiErrorMessage\(e\)\}`\);/, "a failed checkout is said in rose, never an alert box");
  assert.equal(/(?<![.\w$])(?:window\s*\.\s*)?(alert|confirm|prompt)\s*\(/.test(stripComments(page)), false);
});

test("the automatic top-up keeps its setting, saved only when changed, and says what happened", () => {
  assert.match(hook, /\(await patchArgusAutoTopoff\(\{ \.\.\.\(await arionParams\(\)\), body \}\)\)\.data/);
  assert.match(page, /disabled=\{!autoDirty \|\| autoSaving\}/);
  assert.match(page, /setAutoError\(`That didn't save, so nothing changed\. \$\{apiErrorMessage\(e\)\}`\);/);
});

/* ── the agents' switch-ons ──────────────────────────────────────────── */

test("each agent's switch-on: bought, can be switched on from Pro, needs a plan first, coming soon, or unknown", () => {
  assert.deepEqual(AGENT_SWITCH_KEYS.map((a) => a.featureKey), ["agent_arion", "agent_spark", "agent_oliver", "agent_stella", "agent_argus"]);
  const pro = { arion: { owned: true, tier: "pro", decided: true }, spark: { owned: true, tier: "standard", decided: true }, oliver: { owned: false, decided: true } };
  assert.equal(agentSwitchOn("arion", { bought: true, allowed: true }, pro).state, "on");
  assert.equal(agentSwitchOn("arion", { bought: false, allowed: false }, pro).state, "available");
  assert.equal(agentSwitchOn("spark", { bought: false, allowed: false, needs: "SPARK Pro" }, pro).words, "Needs SPARK Pro.");
  assert.equal(agentSwitchOn("spark", null, pro).words, "SPARK can be switched on from SPARK Pro.");
  assert.equal(agentSwitchOn("oliver", null, pro).words, "OLIVER works inside OLIVER. Add OLIVER Pro or above first.");
  assert.equal(agentSwitchOn("stella", { bought: true, allowed: true }, pro).state, "coming_soon");
  assert.equal(agentSwitchOn("argus", null, pro).state, "available", "ARGUS: any paid business");
  assert.equal(agentSwitchOn("argus", null, { oliver: { owned: false, decided: true } }).state, "needs_plan");
  assert.equal(agentSwitchOn("arion", null, null).state, "unknown", "no plan answer: nothing said either way");
  assert.equal(agentSwitchOn("arion", null, pro, true).state, "on", "on the team by agreement, from a server without the agents answer");
  assert.equal(agentSwitchOn("arion", { bought: false, allowed: false }, pro, true).state, "available", "the plan answer's 'not bought' wins over an old hire flag");
  assert.equal(agentSwitchOn("arion", { allowed: true }, pro).state, "on", "an older server's features entry");
  assert.equal(agentSwitchOn("arion", null, { arion: { owned: true, tier: "pro", decided: false } }).state, "unknown");
  const NOW = Date.parse("2026-10-15T12:00:00Z");
  assert.deepEqual(agentSwitchOn("arion", { bought: false, allowed: false, trial_ends_at: "2026-10-29T12:00:00Z" }, pro, null, NOW),
    { state: "trial", words: "ARION is on a two-week trial until 29 Oct." }, "the trial");
  assert.deepEqual(agentSwitchOn("arion", { bought: false, allowed: false, trial_ends_at: "2026-10-01T12:00:00Z" }, pro, null, NOW),
    { state: "available", words: "ARION's two-week trial ended on 1 Oct. ARION can be switched on for your business." }, "after the trial");
  assert.equal(agentSwitchOn("arion", { bought: true, allowed: true, trial_ends_at: "2026-10-01T12:00:00Z" }, pro, null, NOW).words,
    "ARION is switched on. Every one of its roles is yours to switch on or off.", "switched on after the trial: no trial words");
  assert.match(SWITCH_ON_CONTACT_WORDS, /^Contact us to switch it on\./);
  assert.match(page, /\{st\.state === 'available' && <p className="mt-1 text-xs font-semibold text-slate-800">\{SWITCH_ON_CONTACT_WORDS\}<\/p>\}/);
  assert.match(page, /agentSwitchOn\(a, payload\?\.agents\?\.\[a\] \|\| features\?\.\[AGENT_FEATURE_KEY\[a\]\] \|\| null, payload\?\.products \|\| null, row\?\.on_team\?\.yes \?\? null\)/);
});

/* ── the words ───────────────────────────────────────────────────────── */

test("the page's words: plain, no model or vendor, no account-record word, no raw key, no old data plan name", () => {
  const words = screenWords(page);
  assert.ok(words.includes("Used this month"), "the extractor sees the page");
  const BANNED = /\bAI\b|\bmodels?\b|action[ _]type|founder|provider|tenant|anthropic|claude|openai|sonnet|haiku|opus|data plan|data pack/i;
  assert.deepEqual(words.filter((w) => BANNED.test(w)), []);
  assert.equal(/>\s*\{p\.action_type\}\s*</.test(page), false, "a price row's key is never printed");
  assert.match(page, /\{p\.description \|\| '—'\}/);
  assert.match(page, /<th className="py-1\.5 font-medium">What you get<\/th>/);
});
