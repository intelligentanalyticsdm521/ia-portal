// test/plan-limit-screens.test.mjs
//
// PLAN_IDA_WORK 3.9, the plan limit screens (walks/MOCKUP_PLAN_LIMITS_2026-11-16.html, each
// Recommended answer built, 16 Nov 2026). Priority 1: the refusals already live on production
// (ARION storage, social networks, social posts a month; SPARK monthly emails) show the plain
// sentence and the way up, never a raw code.
//
// What each plan holds is getida.ai Pricing's (Brandon, 16 Nov 2026: the IDA retail prices are the
// correct ones). The prices below stand in for the sign-up catalog's answer (the Portal reads them
// at run time, never typed): ARION / OLIVER $0 / $49.99 / $99.99 / $199.99, SPARK 5k $19.99
// (1,000 contacts, 5,000 emails), 10k $29.99 (2,500 contacts, 10,000 emails).
//
// MUTATIONS (each made, red here, restored):
//   M1 LIMIT_CODES drops social_network_limit_reached           -> "every server's refusal" red
//   M2 planLimitFromBody reads `error` before `message`          -> "the sentence, never the code" red
//   M3 PlanLimitError's message is the code                      -> "a thrown limit prints the sentence" red
//   M4 nextTier skips a plan                                     -> "storage: Move up to ARION Pro" red
//   M5 limitBand back to 60 / 75 / 90                            -> "80% orange, 90% red" red
//   M6 sparkApi stops throwing the limit before the raw error    -> "the API clients" red
//   M7 the add-on button loses its price                         -> "Add 100 GB" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LIMIT_CODES, PlanLimitError, planLimitFromBody, planLimitFromError, planLimitFromText, limitNoteFromBody,
  wayUpButtons, leftWords, limitBand, nextTier, moneyMonth, limitKindOf, PLAN_HOLDS,
  publishLimitNote, dismissLimitNote, limitNotes, publishLimitNoteFromBody,
} from "../src/lib/planLimit.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ARION_PRICES = { plans: { lite: 0, standard: 49.99, pro: 99.99, business: 199.99 } };
const OLIVER_PRICES = ARION_PRICES;
const SPARK_PRICES = { volumes: [
  { key: "5k", contacts: 1000, emails: 5000, usd: 19.99 },
  { key: "10k", contacts: 2500, emails: 10000, usd: 29.99 },
  { key: "15k", contacts: 5000, emails: 15000, usd: 39.99 },
] };
const shape = (setting, limit, used, unit, wayUp, sentence) => ({ setting, limit, used, unit, wayUp, sentence });

// The bodies each API sends today (copied from the servers' code on feat/plan-caps-1116).
const NETWORKS = { error: "social_network_limit_reached", limit: 1, connected: ["facebook"], message: "Your plan connects 1 social network. Disconnect one, or upgrade to connect more.",
  ...shape("CAP_SOCIAL_NETWORKS_ENFORCE", 1, 1, "social networks", { kind: "upgrade", label: "Upgrade your plan" }, "Your plan connects 1 social network. Disconnect one, or upgrade to connect more.") };
const POSTS = { error: "posts_month_limit_reached", feature: "my_brand_social_posts_month", limit: 10, made_this_month: 10,
  message: "Your plan includes 10 social posts a month, and this month's are used. Move up to ARION Standard for more, or post again next month.",
  ...shape("CAP_SOCIAL_POSTS_ENFORCE", 10, 10, "social posts a month", { kind: "upgrade", label: "Upgrade to ARION Standard" }, "Your plan includes 10 social posts a month, and this month's are used. Move up to ARION Standard for more, or post again next month.") };
const STORAGE_SENTENCE = "Your plan includes 10 GB of storage and it is full. Delete files you no longer need, or upgrade for more.";
const IMAGE_STUDIO = { error: "storage_limit_reached", message: STORAGE_SENTENCE,
  details: { limit_gb: 10, used_bytes: 1, ...shape("CAP_ARION_STORAGE_ENFORCE", 10, 10, "GB", { kind: "upgrade", label: "Upgrade your plan" }, STORAGE_SENTENCE) } };
const VIDEO = { error: "over_storage", message: STORAGE_SENTENCE, details: { used_bytes: 1, cap_bytes: 2, cap: shape("CAP_ARION_STORAGE_ENFORCE", 10, 10, "GB", { kind: "upgrade", label: "Upgrade your plan" }, STORAGE_SENTENCE) } };
const WP_IMPORT = { error: { code: "STORAGE_LIMIT_REACHED", message: STORAGE_SENTENCE, status: 402, details: { limitGb: 10, usedBytes: 1, ...shape("CAP_ARION_STORAGE_ENFORCE", 10, 10, "GB", { kind: "upgrade", label: "Upgrade your plan" }, STORAGE_SENTENCE) } } };
const SEATS = { error: "tier_limit_reached", message: "Your Pro plan allows 5 users. Add an extra user on Plan & Pricing, or upgrade for more.", limit: 5, used: 5, kind: "seats", tier: "pro",
  ...shape("CAP_USERS_ENFORCE", 5, 5, "users", { kind: "addon", label: "Add an extra user", priceMonthly: 15 }, "Your Pro plan allows 5 users. Add an extra user on Plan & Pricing, or upgrade for more.") };
const CONTACTS = { error: "contact_limit_reached", message: "Your SPARK plan includes 500 contacts and they are all in use. Upgrade to a paid SPARK plan for more.",
  ...shape("CAP_SPARK_CONTACTS_ENFORCE", 500, 500, "contacts", { kind: "upgrade", label: "Upgrade to a paid SPARK plan" }, "Your SPARK plan includes 500 contacts and they are all in use. Upgrade to a paid SPARK plan for more.") };
const EMAILS_SENTENCE = "This send goes past the 1,000 emails a month your SPARK plan includes. Extra emails are not available yet: move up a plan or send the rest next month.";
const EMAILS = { error: "email_limit_reached", message: EMAILS_SENTENCE, ...shape("", 1000, 990, "emails a month", { kind: "volume", label: "Move up a volume" }, EMAILS_SENTENCE),
  details: { cap: 1000, sent_this_month: 990, upgrade_url: "/app/services/spark_usage" } };
const EMAILS_OLD = { error: EMAILS_SENTENCE, details: { cap: 1000 } };

test("every server's refusal is read as a plan limit with its sentence, never the code", () => {
  for (const [body, code, kind] of [
    [NETWORKS, "social_network_limit_reached", "networks"], [POSTS, "posts_month_limit_reached", "posts"],
    [IMAGE_STUDIO, "storage_limit_reached", "arion_storage"], [VIDEO, "over_storage", "arion_storage"],
    [WP_IMPORT, "storage_limit_reached", "arion_storage"], [SEATS, "tier_limit_reached", "users"],
    [CONTACTS, "contact_limit_reached", "contacts"], [EMAILS, "email_limit_reached", "emails"], [EMAILS_OLD, "email_limit_reached", "emails"],
  ]) {
    const l = planLimitFromBody(body, 402);
    assert.ok(l, code);
    assert.equal(l.code, code);
    assert.ok(!/_limit_|_reached|LIMIT/.test(l.sentence), `${code}: a sentence, not a code: ${l.sentence}`);
    assert.equal(limitKindOf(l), kind, code);
  }
  assert.ok(LIMIT_CODES.has("social_network_limit_reached"));
  // The shape arrives wherever the server put it (top, details, details.cap, error.details).
  assert.equal(planLimitFromBody(IMAGE_STUDIO).cap.limit, 10);
  assert.equal(planLimitFromBody(VIDEO).cap.unit, "GB");
  assert.equal(planLimitFromBody(WP_IMPORT).cap.setting, "CAP_ARION_STORAGE_ENFORCE");
  // Something else is not a plan limit.
  assert.equal(planLimitFromBody({ error: "feature_not_in_plan", message: "Not in your plan." }), null);
  assert.equal(planLimitFromBody({ error: "validation_failed" }), null);
});

test("a thrown limit prints the sentence: the clients' errors and the old raw shape", () => {
  const e = planLimitFromText(JSON.stringify(POSTS), 403);
  assert.ok(e instanceof PlanLimitError);
  assert.equal(e.message, POSTS.message);
  assert.equal(e.status, 403);
  assert.equal(e.code, "posts_month_limit_reached");
  assert.equal(planLimitFromText("not json", 500), null);
  assert.equal(planLimitFromText(JSON.stringify({ error: "nope" }), 400), null);
  // An error thrown before this file (the raw "SPARK API 403: {...}") is still read.
  const raw = new Error(`SPARK API 403: ${JSON.stringify(POSTS)}`);
  assert.equal(planLimitFromError(raw).sentence, POSTS.message);
  assert.equal(planLimitFromError(e).code, "posts_month_limit_reached");
  // arion-api's ArionApiError carries the body.
  assert.equal(planLimitFromError(Object.assign(new Error(STORAGE_SENTENCE), { status: 402, body: WP_IMPORT })).code, "storage_limit_reached");
  assert.equal(planLimitFromError(new Error("Something else")), null);
});

test("social networks: ARION Free moves up to Standard (Facebook and Instagram, $49.99 a month); Standard to Pro", () => {
  const l = planLimitFromBody(NETWORKS);
  assert.deepEqual(wayUpButtons(l, { tier: "lite", prices: ARION_PRICES }), [
    { label: "Move up to ARION Standard", detail: "Facebook and Instagram, $49.99 a month", href: "/app/settings/plan-pricing#plan-arion" }]);
  assert.deepEqual(wayUpButtons(l, { tier: "standard", prices: ARION_PRICES }), [
    { label: "Move up to ARION Pro", detail: "adds X, LinkedIn, TikTok and YouTube, $99.99 a month", href: "/app/settings/plan-pricing#plan-arion" }]);
  // No price read: the button shows without one (never a typed price).
  assert.deepEqual(wayUpButtons(l, { tier: "lite", prices: null })[0].detail, "Facebook and Instagram");
});

test("posts a month: Move up to ARION Standard $49.99 a month", () => {
  assert.deepEqual(wayUpButtons(planLimitFromBody(POSTS), { tier: "lite", prices: ARION_PRICES }), [
    { label: "Move up to ARION Standard", detail: "$49.99 a month", href: "/app/settings/plan-pricing#plan-arion" }]);
});

test("storage: Move up to ARION Pro (50 GB, $99.99 a month), and Add 100 GB $4.99 a month once the add-on is sold", () => {
  const l = planLimitFromBody(IMAGE_STUDIO);
  assert.deepEqual(wayUpButtons(l, { tier: "standard", prices: ARION_PRICES }), [
    { label: "Move up to ARION Pro", detail: "50 GB, $99.99 a month", href: "/app/settings/plan-pricing#plan-arion" }]);
  assert.equal(wayUpButtons(l, { tier: "lite", prices: ARION_PRICES })[0].detail, "10 GB, $49.99 a month");
  const sold = { ...l, cap: { ...l.cap, wayUp: { kind: "addon", label: "Add 100 GB", priceMonthly: 4.99 } } };
  const b = wayUpButtons(sold, { tier: "standard", prices: ARION_PRICES });
  assert.deepEqual(b[1], { label: "Add 100 GB", detail: "$4.99 a month", href: "/app/settings/plan-pricing#addons", addon: true });
  // Business: only the add-on (no plan above).
  assert.deepEqual(wayUpButtons(sold, { tier: "business", prices: ARION_PRICES }).map((x) => x.label), ["Add 100 GB"]);
  assert.deepEqual(PLAN_HOLDS.storageGb, { lite: 1, standard: 10, pro: 50, business: 200 });
});

test("OLIVER users: Pro adds an extra user ($15 a month) or sees plans (Business: 10 users, $199.99); Free sees plans", () => {
  const l = planLimitFromBody(SEATS);
  assert.deepEqual(wayUpButtons(l, { tier: "pro", prices: OLIVER_PRICES }), [
    { label: "Add an extra user", detail: "$15 a month", href: "/app/settings/plan-pricing#addons", addon: false },
    { label: "See OLIVER plans", detail: "Business: 10 users, $199.99 a month", href: "/app/settings/plan-pricing#plan-oliver", secondary: true }]);
  const free = { ...l, cap: { ...l.cap, wayUp: { kind: "upgrade", label: "Upgrade your plan" } } };
  assert.deepEqual(wayUpButtons(free, { tier: "lite", prices: OLIVER_PRICES }), [
    { label: "See OLIVER plans", detail: "Standard $49.99 a month", href: "/app/settings/plan-pricing#plan-oliver" }]);
  assert.deepEqual(PLAN_HOLDS.users, { lite: 1, standard: 1, pro: 5, business: 10 });
});

test("SPARK contacts and emails: Free upgrades to Standard (1,000 contacts, $19.99); a paid volume moves one step", () => {
  assert.deepEqual(wayUpButtons(planLimitFromBody(CONTACTS), { tier: "lite", prices: SPARK_PRICES }), [
    { label: "Upgrade to SPARK Standard", detail: "1,000 contacts, $19.99 a month", href: "/app/settings/plan-pricing#plan-spark" }]);
  const paid = { code: "contact_limit_reached", cap: { ...planLimitFromBody(CONTACTS).cap, limit: 1000 } };
  assert.deepEqual(wayUpButtons(paid, { tier: "standard", prices: SPARK_PRICES }), [
    { label: "Move to the 10k volume", detail: "2,500 contacts, $29.99 a month", href: "/app/settings/plan-pricing#plan-spark" }]);
  assert.deepEqual(wayUpButtons(planLimitFromBody(EMAILS), { tier: "lite", prices: SPARK_PRICES }), [
    { label: "Upgrade to SPARK Standard", detail: "5,000 emails, $19.99 a month", href: "/app/settings/plan-pricing#plan-spark" }]);
});

test("the banner's words: how many are left, 80% orange, 90% red (Question 2)", () => {
  assert.equal(leftWords({ ...SEATS, used: 4 }), "1 user left");
  assert.equal(leftWords(shape("CAP_ARION_STORAGE_ENFORCE", 10, 8.2, "GB", { kind: "upgrade", label: "" }, "s")), "1.8 GB left");
  assert.equal(leftWords({ ...POSTS, used: 8 }), "2 posts left this month");
  assert.equal(leftWords({ ...CONTACTS, used: 400 }), "100 contacts left");
  assert.equal(leftWords({ ...NETWORKS, used: 1 }, { tier: "lite" }), "0 left on ARION Free");
  assert.equal(limitBand(59, 100), null);
  assert.equal(limitBand(79, 100), null);
  assert.equal(limitBand(80, 100), "high");
  assert.equal(limitBand(89, 100), "high");
  assert.equal(limitBand(90, 100), "critical");
  assert.equal(limitBand(1, 1), "critical");
  assert.equal(nextTier("lite"), "standard");
  assert.equal(nextTier("standard"), "pro");
  assert.equal(nextTier("pro"), "business");
  assert.equal(nextTier("business"), null);
  assert.equal(moneyMonth(15), "$15 a month");
  assert.equal(moneyMonth(4.99), "$4.99 a month");
});

test("near-limit notes: read off an answer, kept per limit, closed with the x", () => {
  const note = { ...shape("CAP_SOCIAL_POSTS_ENFORCE", 10, 8, "social posts a month", { kind: "upgrade", label: "Upgrade to ARION Standard" }, "This is post 8 of the 10 social posts a month your plan includes. Move up to ARION Standard for more."), kind: "social_posts", message: "x" };
  assert.equal(limitNoteFromBody({ data: { id: 1 }, limit_note: note }).used, 8);
  assert.equal(limitNoteFromBody({ data: { id: 1, limit_note: note } }).limit, 10);
  assert.equal(limitNoteFromBody({ type: "social-oauth", status: "success", limitCap: NETWORKS }).unit, "social networks");
  assert.equal(limitNoteFromBody({ data: { id: 1 } }), null);
  publishLimitNoteFromBody({ limit_note: note });
  publishLimitNoteFromBody({ limit_note: { ...note, used: 9, sentence: "This is post 9 of the 10 social posts a month your plan includes. Move up to ARION Standard for more." } });
  assert.equal(limitNotes().length, 1, "the newest per limit");
  assert.equal(limitNotes()[0].used, 9);
  dismissLimitNote(limitNotes()[0]);
  assert.equal(limitNotes().length, 0);
  publishLimitNote(null);
  assert.equal(limitNotes().length, 0);
});

test("the API clients throw the limit (its sentence) before the raw error, and pass notes on", () => {
  for (const f of ["src/lib/lumenApi.ts", "src/lib/sparkApi.ts", "src/lib/oliverApi.ts"]) {
    const src = read(f);
    const at = src.indexOf("const limit = planLimitFromText(text, res.status);");
    assert.ok(at > 0, f);
    assert.ok(at < src.indexOf("API ${res.status}: ${text}`", at), `${f}: before the raw error`);
    assert.match(src, /publishLimitNoteFromBody\(json\);/, f);
  }
  const arion = read("src/lib/arionApi.ts");
  assert.match(arion, /const limit = planLimitFromBody\(body, res\.status\);\s*if \(limit\) msg = limit\.sentence;/);
  const upload = read("src/lib/mediaUploadTransport.ts");
  assert.match(upload, /if \(limit\) throw new PlanLimitError\(limit, body\);/);
  assert.match(upload, /publishLimitNoteFromBody\(body\);/);
});

test("the words carry no em or en dash, no 'tenant', no 'credits'", () => {
  const src = (read("src/lib/planLimit.ts") + read("src/components/planLimit/PlanLimit.tsx"))
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const strings = src.match(/"[^"\n]*"|`[^`\n]*`/g) || [];
  for (const s of strings) {
    assert.ok(!/[–—]/.test(s), s);
    assert.ok(!/\btenant\b|\bcredits?\b/i.test(s), s);
  }
});
