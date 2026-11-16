// SPARK > Customer Success > Referrals (PLAN_IDA_WORK 6.4, 16 Nov 2026;
// walks/MOCKUP_SPARK_REFERRALS_2026-11-10.html). Gate D (WORK_PROCESS section 9):
// the new page (SparkReferralsTabs) never drops what the page before it did.
//
// The old page's feature list is READ FROM ITS CODE (SparkReferralsClassic in
// SparkReferralsPage.tsx: its column headers, its numbers, its buttons, its field
// labels and its drawers' choices), never typed from memory. Every row must be in
// PARITY below as "port" with where it lives on the new page, and that place must be
// in the new page's code. A row nobody mapped, or a mapped place that is gone,
// fails this test, which blocks switching people to the new page (the switch,
// SPARK_REFERRAL_LINKS_ENABLED, stays off) and blocks retiring the old one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  friendName, referredBy, statusPill, rowActions, referralNumbers, linkProgram, partnerKindLabel, shareMessage, PARTNER_KINDS, REWARD_TYPES,
} from "../src/lib/referrals.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = read("src/pages/spark/SparkReferralsPage.tsx");
const oldSrc = page.slice(page.indexOf("export function SparkReferralsClassic"));
const newSrc = read("src/pages/spark/SparkReferralsTabs.tsx") + read("src/lib/referrals.ts");

/** The old page's features, from its code. */
function oldFeatures() {
  const out = new Set();
  for (const m of oldSrc.matchAll(/header: "([^"]+)"/g)) out.add(`column: ${m[1]}`);
  for (const m of oldSrc.matchAll(/\{ label: "([^"]+)", value:/g)) out.add(`number: ${m[1]}`);
  for (const m of oldSrc.matchAll(/spark-field-label">([^<]+)</g)) out.add(`field: ${m[1].trim()}`);
  for (const m of oldSrc.matchAll(/<option value="(discount|credit|gift_card|custom)">/g)) out.add(`reward kind: ${m[1]}`);
  for (const m of oldSrc.matchAll(/spark-mini-card-title">([^<]+)</g)) out.add(`card: ${m[1].trim()}`);
  for (const m of oldSrc.matchAll(/(?<![a-z])title="([^"]+)"/g)) out.add(`title: ${m[1]}`);
  if (/\/> New program/.test(oldSrc)) out.add("button: New program");
  if (/\/> Log referral/.test(oldSrc)) out.add("button: Log referral");
  return [...out];
}

// Each old feature: port, and the words or hook on the new page that carry it.
const PARITY = {
  "column: Program": { port: "the Programs tab, one card per program with its Name", where: 'spark-mini-card-title">Program<' },
  "column: Reward": { port: "Thank-you for your customer and Kind of thank-you on each program", where: "Thank-you for your customer" },
  "column: Status": { port: "Active on each program card; Status on each referral", where: "> Active</label>" },
  "column: Code": { port: "each referral's code under the friend's name", where: "code <span className=\"font-mono\">{r.referral_code}</span>" },
  "column: Referrer": { port: "Referred by", where: "<th className=\"px-2 py-1.5\">Referred by</th>" },
  "column: Referred": { port: "Friend (their name, else their email)", where: "<th className=\"px-2 py-1.5\">Friend</th>" },
  "column: When": { port: "When", where: "<th className=\"px-2 py-1.5\">When</th>" },
  "number: Active programs": { port: "the Programs tab lists every program with Active", where: "data-program-card" },
  "number: Total referrals": { port: "the Referrals card says how many in all", where: "in all, " },
  "number: Rewarded": { port: "the Referrals card says how many rewarded; Rewarded pill on each", where: "rewarded</span>" },
  "field: Program name": { port: "Name (New program and each program card)", where: 'Name</label>' },
  "field: Reward type": { port: "Kind of thank-you", where: "Kind of thank-you" },
  "field: Reward value": { port: "Thank-you for your customer", where: "Thank-you for your customer" },
  "field: Program": { port: "Log a referral: Program", where: 'Program</label>' },
  "field: Referrer contact ID": { port: "Log a referral: Referrer contact number", where: "Referrer contact number" },
  "field: Referred person email (optional)": { port: "Log a referral: Referred person's email (optional)", where: "Referred person's email (optional)" },
  "reward kind: discount": { port: "Kind of thank-you: Discount", where: 'key: "discount"' },
  "reward kind: credit": { port: "Kind of thank-you: Account credit", where: 'key: "credit"' },
  "reward kind: gift_card": { port: "Kind of thank-you: Gift card", where: 'key: "gift_card"' },
  "reward kind: custom": { port: "Kind of thank-you: Something else", where: 'key: "custom"' },
  "card: Programs": { port: "the Programs tab", where: '"Programs"' },
  "card: Leaderboard": { port: "Top referrers, under the referrals", where: "Top referrers" },
  "card: Recent referrals": { port: "the Referrals tab's list", where: 'spark-mini-card-title">Referrals<' },
  "title: Referrals": { port: "the page's title", where: 'title="Referrals"' },
  "title: New referral program": { port: "New program", where: 'title="New program"' },
  "title: Log a referral": { port: "Log a referral", where: 'title="Log a referral"' },
  "button: New program": { port: "New program at the top", where: "New program\n" },
  "button: Log referral": { port: "Log a referral at the top", where: "Log a referral\n" },
};

test("GATE D: every feature of the old Referrals page (read from its code) is ported to the new page", () => {
  const features = oldFeatures();
  assert.ok(features.length >= 20, `only ${features.length} features read from the old page: the reader is broken`);
  const unmapped = features.filter((f) => !PARITY[f]);
  assert.deepEqual(unmapped, [], "a feature of the old page with no row in the parity list");
  const lf = newSrc.replace(/\r\n/g, "\n");
  const gone = Object.entries(PARITY).filter(([f, row]) => features.includes(f) && !lf.includes(row.where));
  assert.deepEqual(gone.map(([f]) => f), [], "a ported feature that is not on the new page");
});

test("the old page stays whole and is what shows while the switch is off or the answer is not in", () => {
  assert.match(page, /export function SparkReferralsClassic\(\)/);
  assert.match(page, /r\?\.data\?\.enabled === true && r\?\.data\?\.ready === true \? "new" : "classic"/, "MUTATION guard: new only when both are true");
  assert.match(page, /\.catch\(\(\) => \{ if \(!cancelled\) setMode\("classic"\); \}\)/, "a failed answer keeps the old page");
  assert.match(page, /\/api\/v1\/referrals\/settings/);
});

test("the mockup's Referrals tab: three numbers, the rows' words and buttons", () => {
  const now = new Date("2026-11-16T12:00:00");
  const rows = [
    { id: 1, status: "pending", created_at: "2026-11-01T00:00:00", referral_code: "A" },
    { id: 2, status: "qualified", created_at: "2026-10-01T00:00:00", referral_code: "B" },
    { id: 3, status: "rewarded", created_at: "2026-03-01T00:00:00", referral_code: "C", reward_note: "$25 gift card, 3 Nov" },
    { id: 4, status: "rewarded", created_at: "2025-12-01T00:00:00", referral_code: "D" },
  ];
  assert.deepEqual(referralNumbers(rows, now), { referred: 3, customers: 2, toThank: 1 });
  assert.deepEqual(statusPill({ status: "qualified" }), { text: "Qualified: give the thank-you", tone: "warn" });
  assert.deepEqual(statusPill({ status: "pending" }), { text: "Pending", tone: "plain" });
  assert.deepEqual(rowActions("pending").map((a) => a.label), ["Mark qualified", "Decline"]);
  assert.deepEqual(rowActions("qualified").map((a) => a.label), ["Mark rewarded", "Decline"]);
  assert.deepEqual(rowActions("rewarded"), []);
  assert.equal(friendName({ referred_first_name: "Sam", referred_last_name: "Lee" }), "Sam Lee");
  assert.equal(friendName({ referred_email: "sam@example.com" }), "sam@example.com");
  assert.equal(referredBy({ partner_id: 5, partner_name: "Main Street Accounting", partner_kind: "accountant" }), "Main Street Accounting (accountant)");
  assert.equal(referredBy({ referrer_first_name: "Jo", referrer_last_name: "Park" }), "Jo Park");
  assert.match(newSrc, /What did you give\? \(shows on the referral\)/);
  assert.match(newSrc, /For example: \$25 gift card, mailed 10 Nov/);
  for (const w of ["Referred this year", "Became customers", "Thank-yous to give"]) assert.ok(newSrc.includes(w), w);
});

test("the mockup's Partners and Programs tabs", () => {
  assert.deepEqual(PARTNER_KINDS.map((k) => k.label), ["Accountant", "Supplier", "Contractor", "Realtor", "Insurance", "Other"]);
  assert.equal(partnerKindLabel("realtor"), "Realtor");
  for (const w of ["Referral partners", "Add partner", "Became customers", "Agreed thank-you", "Copy link", "The link opens this form", "Welcome for the friend (optional)", "A referral counts when", "The friend becomes a customer", "I mark it"]) assert.ok(newSrc.includes(w), w);
  assert.equal(REWARD_TYPES.length, 4);
  assert.equal(linkProgram([{ id: 3, is_active: false }, { id: 2, is_active: true }, { id: 1, is_active: true }]).id, 2, "the newest active program");
  assert.equal(linkProgram([{ id: 3, is_active: false }]), null);
});

test("the contact window's referral link: only for a customer, only with Referrals in the plan, only while on; nothing sent from it", () => {
  const card = read("src/components/spark/ContactReferralLink.tsx");
  assert.match(card, /const customer = CUSTOMER_STAGES\.includes/);
  assert.match(card, /gate\.locked\("spark_referrals"\)/, "MUTATION guard: the catalog key gates it");
  assert.match(card, /if \(!s\?\.data\?\.enabled \|\| !s\.data\.ready\)/);
  assert.match(card, /href=\{`sms:/);
  assert.match(card, /href=\{`mailto:/);
  for (const w of ["Referral link", "Copy", "Text it", "Email it"]) assert.ok(card.includes(w), w);
  const modal = read("src/components/spark/SparkContactModal.tsx");
  assert.match(modal, /<ContactReferralLink contactId=\{contactId\} stage=\{contact\.lifecycle_stage\}/);
  assert.match(shareMessage(null, "https://x/f?ref=AB"), /send them this link: https:\/\/x\/f\?ref=AB$/);
});

test("screen words: no long dashes, never tenant or credits", () => {
  for (const f of ["src/pages/spark/SparkReferralsTabs.tsx", "src/components/spark/ContactReferralLink.tsx", "src/lib/referrals.ts"]) {
    const s = read(f);
    assert.doesNotMatch(s, /[–—]/, `${f}: a long dash`);
    assert.doesNotMatch(s.replace(/\/\/.*$/gm, ""), /\btenant\b|\bcredits\b/i, `${f}: a forbidden word on screen`);
  }
});
