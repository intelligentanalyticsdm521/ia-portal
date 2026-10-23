// test/sales-growth.test.mjs — SPARK Sales Growth in the Portal (23 Oct 2026):
// Call and Sequence on the deal card and the contact, Renewal and Upsell deals
// from OLIVER. The pure half (src/lib/salesGrowth.ts) is executed; the pages
// and components are source-pinned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CALL_OUTCOMES, CALLS_KEY, GROWTH_KEY, SEQUENCES_KEY, GROWTH_WORDS, STOP_WORDS, callLine, defaultSteps, growthBadge, prettyPhone, stepStatusWords, telHref,
} from "../src/lib/salesGrowth.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the three Growth keys are the catalog's", () => {
  assert.equal(SEQUENCES_KEY, "spark_sales_sequences");
  assert.equal(CALLS_KEY, "spark_sales_click_to_call");
  assert.equal(GROWTH_KEY, "spark_sales_account_growth");
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  for (const k of [SEQUENCES_KEY, CALLS_KEY, GROWTH_KEY]) assert.ok(keys.includes(k), k);
});

test("the four call outcomes match the API's; the line for a logged call", () => {
  assert.deepEqual(CALL_OUTCOMES.map((o) => o.key), ["connected", "voicemail", "no_answer", "call_back"]);
  assert.equal(callLine("voicemail", "Try Friday"), "Voicemail. Next: Try Friday");
  assert.equal(callLine("no_answer"), "No answer");
});

test("the tel: link dials the digits and a leading +", () => {
  assert.equal(telHref("(555) 010-2000"), "tel:5550102000");
  assert.equal(telHref("+1 555 010 2000"), "tel:+15550102000");
  assert.equal(telHref("12"), null);
  assert.equal(telHref(null), null);
  assert.equal(prettyPhone("+18885550111"), "(888) 555-0111");
  assert.equal(prettyPhone("+447700900123"), "+447700900123");
});

test("the first sequence: three emails, the first now, then 3 and 7 days", () => {
  const s = defaultSteps();
  assert.deepEqual(s.map((x) => x.wait_days), [0, 3, 7]);
  for (const x of s) { assert.ok(x.subject.trim()); assert.ok(x.body.trim()); }
  assert.equal(GROWTH_WORDS.waitDays(0, true), "Sends in the next minute");
  assert.equal(GROWTH_WORDS.waitDays(3, false), "3 days after the email before");
});

test("why a sequence ended, in plain words; an email's status", () => {
  assert.equal(STOP_WORDS.replied, "They replied");
  assert.equal(STOP_WORDS.booked, "They booked a time");
  assert.equal(STOP_WORDS.accepted, "They accepted the proposal");
  assert.equal(stepStatusWords("waiting"), "Waiting");
  assert.equal(stepStatusWords("skipped"), "Not sent");
  assert.match(stepStatusWords("sent", "2026-10-23T12:00:00Z"), /^Sent Oct 2[23]$/);
});

test("the badge on a deal made from OLIVER history", () => {
  assert.equal(growthBadge("renewal"), "Renewal");
  assert.equal(growthBadge("upsell"), "Suggested upsell");
  assert.equal(growthBadge(null), null);
});

test("plain words: no 'tenant', American spelling", () => {
  const all = JSON.stringify(GROWTH_WORDS) + JSON.stringify(STOP_WORDS) + read("src/components/spark/salesGrowth/DealOutreachDrawer.tsx") + read("src/components/spark/salesGrowth/AccountGrowthPanel.tsx");
  assert.doesNotMatch(all.replace(/\/\/.*$/gm, ""), /\btenant\b/i);
  assert.doesNotMatch(all, /\b(cancelled|organisation|colour|behaviour)\b/);
});

test("the deal card has Call and Sequence, the badge and reason, the drawer and the Renewals panel", () => {
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /data-deal-call=\{d\.id\}/);
  assert.match(page, /data-deal-sequence=\{d\.id\}/);
  assert.match(page, /data-deal-growth=/);
  assert.match(page, /<DealOutreachDrawer[\s\S]*target=\{outreachFor\}/);
  assert.match(page, /<AccountGrowthPanel api=\{\{ get, post, put \}\}/);
});

test("the contact has Call and Sequence, opening the same drawer for the contact", () => {
  const page = read("src/pages/spark/SparkContact360Page.tsx");
  assert.match(page, /data-contact-call/);
  assert.match(page, /data-contact-sequence/);
  assert.match(page, /target=\{\{ kind: "contact", id: profile\.id/);
});

test("the contact window (Contacts list) has Call and Sequence in its header", () => {
  const modal = read("src/components/spark/SparkContactModal.tsx");
  assert.match(modal, /data-contact-call/);
  assert.match(modal, /data-contact-sequence/);
  assert.match(modal, /<DealOutreachDrawer[\s\S]*target=\{\{ kind: "contact", id: contactId/);
});

test("each tab asks its own key and shows what to buy when locked; the right API paths", () => {
  const d = read("src/components/spark/salesGrowth/DealOutreachDrawer.tsx");
  assert.match(d, /useSalesFeature\(CALLS_KEY\)/);
  assert.match(d, /useSalesFeature\(SEQUENCES_KEY\)/);
  assert.match(d, /calls\.locked \? <Locked needs=\{calls\.needs\} \/>/);
  assert.match(d, /seqs\.locked \? <Locked needs=\{seqs\.needs\} \/>/);
  assert.match(d, /`\/api\/v1\/deals\/\$\{target\.id\}` : `\/api\/v1\/deals\/people\/\$\{target\.id\}`/);
  assert.match(d, /\/api\/v1\/deals\/sequences\/\$\{seq\.id\}\/stop`, replied \? \{ replied: true \}/);
  assert.match(d, /href=\{callInfo\.tel\}/, "the Call button is a tel: link");
  assert.match(d, /!setup\.replies_detected && <p[^>]*data-replies-manual/, "says plainly when replies are not read automatically");
  assert.match(d, /data-own-mailbox/, "says what sending from the rep's own mailbox needs");
});

test("the Renewals panel: locked below Growth, the needs-OLIVER note, the days setting and Find them now", () => {
  const p = read("src/components/spark/salesGrowth/AccountGrowthPanel.tsx");
  assert.match(p, /useSalesFeature\(GROWTH_KEY\)/);
  assert.match(p, /data-growth-panel="locked"/);
  assert.match(p, /info\.needs_oliver \? \([\s\S]*data-growth-needs-oliver/);
  assert.match(p, /\/api\/v1\/deals\/growth\/settings", \{ renewal_days_before: Number\(days\) \}/);
  assert.match(p, /\/api\/v1\/deals\/growth\/run"/);
});
