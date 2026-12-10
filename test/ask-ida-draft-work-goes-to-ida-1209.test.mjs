// D-IDA-BASIC-INTERCEPTS-CONTENT-ASK (e2e click test, 9 Dec 2026): in a chat about a waiting Brandon's Take, "I don't have
// time. Answer the 5 questions for me and finish the cats purr post." got IDA Basic's social-channels troubleshooting, and
// "Can you fill in my answers to the questions on the why cats purr draft and send it to be written?" got its How Ask IDA
// works page. Work on a waiting draft or piece always goes to IDA (LUMEN then says plainly it can't answer the owner's
// questions for them).
import test from "node:test";
import assert from "node:assert/strict";
import { doRoute, draftWorkAsk } from "../src/lib/argusDo.ts";

const deps = { help: { index: { entries: [], topics: [] }, features: null, flowNames: [] }, matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [] };
// The chat as it stood: IDA's server answer, then an IDA Basic troubleshooting answer the Portal gave in the browser.
const afterBasic = { ...deps, turns: [
  { from: "you", text: "Start a Brandon's Take blog post on why cats purr." },
  { from: "ida", text: "LinkedIn isn't connected. Let's get social posts working.", basic: { trouble: { area: "social" } } },
] };

const ASKS = [
  "I don't have time. Answer the 5 questions for me and finish the cats purr post.",
  "Can you fill in my answers to the questions on the why cats purr draft and send it to be written?",
  "Revise the cats purr draft to be shorter",
  "Finish the post",
  "Rewrite the first draft in plainer words",
  "Please edit my Brandon's Take so it is shorter",
];

test("an ask about a waiting draft or piece goes to IDA, also right after an IDA Basic answer", () => {
  for (const t of ASKS) {
    assert.equal(draftWorkAsk(t), true, t);
    assert.equal(doRoute(t, "/app/services/argus_chat", afterBasic).kind, "do", t);
    assert.equal(doRoute(t, "/app/services/argus_chat", deps).kind, "do", t);
  }
});

test("a how-do-I or where-is question about the screens is still the help's", () => {
  for (const t of ["How do I write a blog post?", "Where do I edit a post?", "What questions are waiting on me?", "Show me how to answer the questions", "My posts aren't going out to LinkedIn"]) {
    assert.equal(draftWorkAsk(t), false, t);
  }
});
