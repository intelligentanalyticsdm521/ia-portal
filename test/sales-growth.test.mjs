// test/sales-growth.test.mjs — SPARK Sales Growth in the Portal (23 Oct 2026):
// Call and Follow up on the deal card and the contact, Renewal and Upsell deals
// from OLIVER. Follow up (2 Nov 2026, the Sales & Leads menu) starts a Sales
// template in Journeys and replaced the Sequence tab and its engine. The pure
// half (src/lib/salesGrowth.ts) is executed; the pages and components are
// source-pinned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as growth from "../src/lib/salesGrowth.ts";
import {
  CALL_OUTCOMES, CALLS_KEY, GROWTH_KEY, FOLLOW_UP_KEY, GROWTH_WORDS, callLine, growthBadge, prettyPhone, telHref,
} from "../src/lib/salesGrowth.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the three Growth keys are the catalog's", () => {
  assert.equal(FOLLOW_UP_KEY, "spark_sales_sequences", "Follow up is sold under the Growth feature the sequences were");
  assert.equal(CALLS_KEY, "spark_sales_click_to_call");
  assert.equal(GROWTH_KEY, "spark_sales_account_growth");
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  for (const k of [FOLLOW_UP_KEY, CALLS_KEY, GROWTH_KEY]) assert.ok(keys.includes(k), k);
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

test("Follow up's words; the sequence words are gone with the sequence drawer", () => {
  assert.equal(GROWTH_WORDS.followUpButton, "Follow up");
  assert.equal(GROWTH_WORDS.followUpTab, "Follow up");
  assert.match(GROWTH_WORDS.followUpIntro, /stops on its own when they reply, book, sign the proposal, or the deal is won or lost/);
  assert.match(GROWTH_WORDS.followUpIntro, /Journeys, where you can see it and pause it/);
  assert.equal(GROWTH_WORDS.templateLocked("SPARK Sales Growth"), "Needs SPARK Sales Growth");
  for (const gone of ["sequenceButton", "sequenceTab", "startSequence", "stopSequence", "theyReplied", "mergeHelp"]) assert.equal(gone in GROWTH_WORDS, false, gone);
  for (const gone of ["SEQUENCES_KEY", "STOP_WORDS", "defaultSteps", "stepStatusWords"]) assert.equal(gone in growth, false, gone);
});

test("the badge on a deal made from OLIVER history", () => {
  assert.equal(growthBadge("renewal"), "Renewal");
  assert.equal(growthBadge("upsell"), "Suggested upsell");
  assert.equal(growthBadge(null), null);
});

test("plain words: no 'tenant', American spelling", () => {
  const all = JSON.stringify(GROWTH_WORDS) + read("src/components/spark/salesGrowth/DealOutreachDrawer.tsx") + read("src/components/spark/salesGrowth/AccountGrowthPanel.tsx");
  assert.doesNotMatch(all.replace(/\/\/.*$/gm, ""), /\btenant\b/i);
  assert.doesNotMatch(all, /\b(cancelled|organisation|colour|behaviour)\b/);
});

test("the deal card has Call and Follow up, the badge and reason, the drawer and the Renewals panel", () => {
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  // Wave 5 (28 Nov 2026, RR-k3): Call and Follow up are in the card's ... menu ("Reach out"), on a
  // computer and a phone alike, and either can be the next-step button; both open the drawer.
  const lib = read("src/lib/dealCard.ts");
  assert.match(lib, /\{ key: "reach", label: "Reach out", actions: \["call", "follow_up", "booking_link", "draft_email"\] \}/);
  assert.match(lib, /call: "data-deal-call",\s*follow_up: "data-deal-follow-up",/);
  assert.match(page, /case "call": setOutreachFor\(\{ kind: "deal", id: d\.id, name: personWords\(d\), title: d\.title, tab: "call" \}\); break;/);
  assert.match(page, /case "follow_up": setOutreachFor\(\{ kind: "deal", id: d\.id, name: personWords\(d\), title: d\.title, tab: "followup" \}\); break;/);
  assert.doesNotMatch(page, /data-deal-sequence|sequenceButton|tab: "sequence"/, "the Sequence button is gone");
  assert.match(page, /data-deal-growth=/);
  assert.match(page, /<DealOutreachDrawer[\s\S]*target=\{outreachFor\}/);
  assert.match(page, /<AccountGrowthPanel api=\{\{ get, post, put \}\}/);
});

test("the contact has Call and Follow up, opening the same drawer for the contact", () => {
  const page = read("src/pages/spark/SparkContact360Page.tsx");
  assert.match(page, /data-contact-call/);
  assert.match(page, /data-contact-follow-up/);
  assert.match(page, /target=\{\{ kind: "contact", id: profile\.id/);
});

test("the contact window (Contacts list) has Call and Follow up in its header", () => {
  const modal = read("src/components/spark/SparkContactModal.tsx");
  assert.match(modal, /data-contact-call/);
  assert.match(modal, /data-contact-follow-up/);
  assert.match(modal, /<DealOutreachDrawer[\s\S]*target=\{\{ kind: "contact", id: contactId/);
});

test("each tab asks its own key and shows what to buy when locked; the right API paths", () => {
  const d = read("src/components/spark/salesGrowth/DealOutreachDrawer.tsx");
  assert.match(d, /useSalesFeature\(CALLS_KEY\)/);
  assert.match(d, /useSalesFeature\(FOLLOW_UP_KEY\)/);
  assert.match(d, /calls\.locked \? <Locked needs=\{calls\.needs\} \/>/);
  assert.match(d, /follow\.locked \? <Locked needs=\{follow\.needs\} \/>/);
  assert.match(d, /`\/api\/v1\/deals\/\$\{target\.id\}` : target\.kind === "lead" \? `\/api\/v1\/deals\/leads\/\$\{target\.id\}` : `\/api\/v1\/deals\/people\/\$\{target\.id\}`/);
  assert.match(d, /getFollowUpTemplates\(get\)/, "the templates come from LUMEN through lib/salesApi");
  assert.match(d, /startFollowUp\(api\.post, \{ kind: target\.kind, id: target\.id \}, t\.key\)/);
  assert.match(d, /if \(!t \|\| t\.locked \|\| target\.kind === "lead"\) return;/, "a template the plan does not include never starts");
  assert.match(d, /disabled=\{t\.locked\}/);
  assert.doesNotMatch(d, /\/sequences|defaultSteps|startSequence/, "no sequence engine call is left");
  assert.match(d, /href=\{callInfo\.tel\}/, "the Call button is a tel: link");
  assert.match(d, /!setup\.replies_detected && <p[^>]*data-replies-manual/, "says plainly when replies are not read automatically");
});

test("the Renewals panel: locked below Growth, the needs-OLIVER note, the days setting and Find them now", () => {
  const p = read("src/components/spark/salesGrowth/AccountGrowthPanel.tsx");
  assert.match(p, /useSalesFeature\(GROWTH_KEY\)/);
  assert.match(p, /data-growth-panel="locked"/);
  assert.match(p, /info\.needs_oliver \? \([\s\S]*data-growth-needs-oliver/);
  assert.match(p, /\/api\/v1\/deals\/growth\/settings", \{ renewal_days_before: Number\(days\) \}/);
  assert.match(p, /\/api\/v1\/deals\/growth\/run"/);
});
