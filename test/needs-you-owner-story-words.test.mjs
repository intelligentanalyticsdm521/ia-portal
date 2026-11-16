// test/needs-you-owner-story-words.test.mjs
//
// D-AI-INVENTED-FIRST-PERSON (16 Nov 2026), Gate B: ARION now leaves the slot
// "[<name>: add your story here]" where only the owner can tell their own story and
// refuses Approve while it is there (arion lib/contentAgent/ownerVoice.js). The How To,
// the Tour stop and the Self Guided step for Needs you say so.
// MUTATION: each sentence removed in turn -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("Needs you: How To, Tour and Self Guided say IDA never writes your story and Approve waits for the slot", () => {
  const howto = read("../src/help/howto/agents-playbook-needs-you.ts");
  assert.match(howto, /IDA never writes your own memories, opinions or stories\./);
  assert.match(howto, /\[Your name: add your story here\] and waits in Needs you; Approve stays refused/);
  const journey = read("../src/journeys/content/argusPages.ts");
  assert.equal((journey.match(/\[Your name: add your story here\]/g) || []).length, 2, "the Tour stop and the Self Guided step");
  for (const t of [howto, journey]) assert.doesNotMatch(t.slice(t.indexOf("add your story here") - 300, t.indexOf("add your story here") + 200), /[–—]/);
});
