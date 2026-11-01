// Gate B for the cold Lead Journey (1 Nov 2026): the Senders page's Tour
// (Explain this page) and Self Guided (Do it with me) both reach the Set up
// your Lead Journey section under the Cold Emails card, by a selector the
// section really carries, and neither tells the owner to go somewhere else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = readFileSync(new URL("../src/journeys/content/sparkPages.ts", import.meta.url), "utf8");
const section = readFileSync(new URL("../src/components/spark/LeadJourneyWalkthrough.tsx", import.meta.url), "utf8");

function sendersBlock(part) {
  const start = pages.indexOf("  spark_senders: {");
  assert.ok(start > 0, "the Senders page has content");
  const end = pages.indexOf("\n  spark_signatures:", start);
  const block = pages.slice(start, end);
  const i = block.indexOf(`    ${part}: [`);
  assert.ok(i > 0, `Senders has ${part}`);
  const next = part === "onPage" ? block.indexOf("    doIt: [", i) : block.length;
  return block.slice(i, next);
}

test("the section carries the selector the stops point at", () => {
  assert.match(section, /data-tour="lead-journey-walkthrough"/);
});

for (const part of ["onPage", "doIt"]) {
  test(`Senders ${part} stops at Set up your Lead Journey`, () => {
    const b = sendersBlock(part);
    assert.match(b, /\[data-tour="lead-journey-walkthrough"\]/);
    assert.match(b, /Set up my Lead Journey/);
  });
}

test("the Self Guided no longer sends the owner to Journeys & Automations to set it up", () => {
  assert.doesNotMatch(sendersBlock("doIt"), /set up your Lead Journey under CRM & Marketing/i);
});
