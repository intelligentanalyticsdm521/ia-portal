// "Ask IDA why" on Home answers with the recommendation's own reason (UAT click 13 Dec 2026: on IDA Basic it answered
// with the Home How To). Pure: no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { noteRecommendation, recommendationAsked, recommendationWhyWords, whyQuestion } from "../src/lib/homeRecommendWhy.ts";
import { routeBubble } from "../src/lib/askArgusBubble.ts";
import { RECOMMENDATION_PARTIAL } from "../src/lib/homeWeek.ts";

const HELP = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const deps = { help: { index: HELP, features: null, flowNames: [] }, matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], turns: [] };

test("the noted recommendation's exact question is answered with its why and a Review recommendation button", () => {
  const rec = { title: "Review 10 drafts waiting for your OK", why: "10 drafts are waiting for your OK (SPARK 6, OLIVER 4), the oldest since Wed 1 Jul.", route: "/app/overview?home=work&chip=needs" };
  noteRecommendation(rec);
  const q = whyQuestion(rec.title);
  assert.equal(q, "Why do you recommend this: Review 10 drafts waiting for your OK?");
  assert.equal(recommendationAsked(q)?.title, rec.title);
  assert.equal(recommendationAsked("Why do you recommend this: something else?"), null);
  const r = routeBubble(q, "/app/overview", deps);
  assert.equal(r.kind, "answer");
  assert.equal(r.message.text, `From your own records this week: ${rec.why}`);
  assert.deepEqual(r.message.cta, { label: "Review recommendation", to: rec.route });
  assert.doesNotMatch(r.message.text, /five tabs|Overview is your briefing/);
});

test("a partial recommendation says there may be more", () => {
  const rec = { title: "Answer 2 leads", why: "2 leads are waiting.", route: "/x", partial: true };
  assert.equal(recommendationWhyWords(rec, RECOMMENDATION_PARTIAL), `From your own records this week: 2 leads are waiting.\n\n${RECOMMENDATION_PARTIAL}`);
});

test("GUARD the Overview notes the recommendation before it opens the chat", () => {
  const OV = readFileSync(new URL("../src/components/home/OverviewBriefing.tsx", import.meta.url), "utf8");
  assert.match(OV, /noteRecommendation\(first\); openAskArgus\(\{ newChat: true, message: whyQuestion\(first\.title\) \}\)/);
});

test("GUARD with IDA's chat on, the recommendation's question still goes to the free answer", () => {
  const P = readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8");
  assert.match(P, /if \(doOn && !recommendationAsked\(starter\)\) setAutoAsk/);
});

test("GUARD the free chat's starter is sent after the new chat draws, never in the newDraft() tick", () => {
  const P = readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8");
  assert.match(P, /else setFreeAsk\(starter\);/);
  assert.doesNotMatch(P, /else void sendRef\.current\?\.\(starter\)/);
  assert.match(P, /setFreeAsk\(null\);\s*void sendRef\.current\?\.\(text\);/);
});
