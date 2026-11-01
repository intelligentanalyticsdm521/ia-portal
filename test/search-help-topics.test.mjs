// Brandon 1 Nov 2026 (Agents walk, step 2): in Search ("Where do you want to
// go?") he typed "agents" and found only pages, no tour. Search also lists the
// matching Help topics with Tour, Self Guided and How To.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchHelpTopics } from "../src/components/GlobalSearch.tsx";
import { HELP_TOPICS } from "../src/help/topics.ts";

test("agents finds the Agents, Playbook and Needs you topic", () => {
  const ids = matchHelpTopics("agents").map((t) => t.id);
  assert.ok(ids.includes("agents-playbook-needs-you"), ids.join(","));
});

test("cold email finds Set up Lead Gen", () => {
  const ids = matchHelpTopics("cold email").map((t) => t.id);
  assert.ok(ids.some((id) => /lead-gen|leadgen/.test(id)), ids.join(","));
});

test("nothing typed, nothing listed; at most three", () => {
  assert.equal(matchHelpTopics("").length, 0);
  assert.ok(matchHelpTopics("a").length <= 3);
});

test("each listed topic offers Tour, Self Guided and How To", () => {
  const src = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(src, /launchHelpTopic\(t\.id, "tour"\)/);
  assert.match(src, /launchHelpTopic\(t\.id, "self"\)/);
  assert.match(src, /\/app\/help\/\$\{t\.id\}/);
  assert.ok(HELP_TOPICS.length > 10);
});
