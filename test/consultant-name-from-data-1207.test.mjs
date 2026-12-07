// test/consultant-name-from-data-1207.test.mjs
// Brandon, 7 Dec 2026, on Ask IDA > Your plan > Who does what, the Consultant card's "Ask IA about this" (register T-6):
// "it should be from ida or the agency they are linked to if they are linked to an agency."
// The button, the column heading, the Asked line, the owner's reply bubble and the Track line all read the plan's
// consultantName (LUMEN reads it from the linked agency's row); IDA when there is none. No "IA" is written in code,
// and the eight files that carried it are out of the brand allowlist for good.
// MUTATION: consultantNameOf answering a fixed name -> test 1 red; an "IA" typed back into a file -> test 3 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COLUMN_LABEL, FLOW_WORDS, consultantNameOf, cardStatusWords } from "../src/lib/strategyFlow.ts";
import { cardButtons, cardReplyWords } from "../src/lib/planInterview.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the name is the plan's: the linked agency's when the server sent one, IDA otherwise", () => {
  assert.equal(consultantNameOf({ consultantName: "Northside Marketing" }), "Northside Marketing");
  for (const plan of [{ consultantName: null }, { consultantName: "  " }, {}, null, undefined]) assert.equal(consultantNameOf(plan), "IDA");
});

test("every place that named the consultant says the name it is given", () => {
  const n = "Northside Marketing";
  assert.equal(cardButtons({ column: "consultant" }, false, n)[0].label, "Ask Northside Marketing about this");
  assert.equal(cardButtons({ column: "consultant" }, false)[0].label, "Ask IDA about this");
  assert.equal(cardReplyWords({ status: "asked" }, n), "Ask Northside Marketing about this");
  assert.equal(COLUMN_LABEL("consultant", false, n), "Consultant: Northside Marketing can do this for you");
  assert.equal(COLUMN_LABEL("consultant", false), "Consultant: IDA can do this for you");
  assert.equal(COLUMN_LABEL("consultant", true, n), "Consultant: this is you", "an agency's own plan is unchanged");
  assert.equal(FLOW_WORDS.asked(n), "Asked. Northside Marketing sends a quote first; nothing is billed until you approve it.");
  assert.equal(FLOW_WORDS.sentTo(n), "sent to Northside Marketing");
  assert.equal(cardStatusWords("asked"), "Asked");
});

test("the screens pass the plan's name, and none of the eight files is on the brand allowlist any more", () => {
  const flow = read("../src/components/ida/StrategyFlow.tsx");
  assert.match(flow, /W\.askConsultant\(consultantNameOf\(plan\)\)/);
  assert.match(flow, /COLUMN_LABEL\(col, plan\.ownConsultant, consultantNameOf\(plan\)\)/);
  assert.match(flow, /W\.asked\(consultantNameOf\(plan\)\)/);
  assert.match(flow, /W\.sentTo\(consultantNameOf\(view\.plan\)\)/);
  const chat = read("../src/components/ida/PlanInterview.tsx");
  assert.match(chat, /cardButtons\(c, v\.plan\.ownConsultant, consultantNameOf\(v\.plan\)\)/);
  assert.match(chat, /cardReplyWords\(c, consultantNameOf\(v\.plan\)\)/);
  const allow = JSON.parse(read("./fixtures/brand-ia-word-allowlist.json"));
  const WORD = /(?<![A-Za-z0-9_$.\-/#@])IA(?:['’]s)?(?![A-Za-z0-9_$\-/])/;
  for (const f of ["src/components/ida/StrategyFlow.tsx", "src/help/howto/ask-ida.ts", "src/help/howto/manager-howto.ts", "src/help/howto/strategic-business-plan.ts",
    "src/journeys/askIdaJourney.ts", "src/lib/planInterview.ts", "src/lib/strategyFlow.ts", "src/journeys/content/arionPages.ts"]) {
    assert.equal(allow[f], undefined, `${f} is off the allowlist`);
    const code = read(`../${f}`).split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, WORD, `${f} writes IA in code`);
  }
});
