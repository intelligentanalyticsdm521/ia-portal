// Brandon 1 Nov 2026 (Agents walk, step 2): in Search ("Where do you want to
// go?") he typed "agents" and found only pages, no tour. Later that day: Help and
// Search are "literally the same thing", and "The search I should be able to search
// and find the god damn walkthrough as well". So Search lists, under the pages, the
// Help tree's matches (help/helpTree.ts searchHelpTree): the walkthroughs and their
// sections, each with Tour | Self Guided | Read it. help-tree.test.mjs holds
// the tree itself; this file holds what Search shows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildHelpTree, searchHelpTree } from "../src/help/helpTree.ts";

const TREE = buildHelpTree();
const words = (r) => [...r.groups.map((g) => g.label), ...r.sections.map((x) => `${x.group.label} > ${x.section.label}`)];

// 11 Nov 2026 (approved Settings > IDA): the agents are in Settings > IDA.
test("agents finds Settings and its IDA section", () => {
  const w = words(searchHelpTree("agents", TREE));
  assert.ok(w.includes("Settings > IDA"), w.join(","));
});

test("cold email finds the Lead Gen sections of CRM & Marketing", () => {
  const w = words(searchHelpTree("cold email", TREE));
  assert.ok(w.includes("CRM & Marketing > Create your cold email sender"), w.join(","));
});

test("words people ask with (the old topics' asks) still find their section", () => {
  const w = words(searchHelpTree("what is the lead journey", TREE));
  assert.ok(w.some((x) => /^CRM & Marketing > /.test(x)), w.join(","));
});

test("nothing typed, nothing listed; at most three walkthroughs and six sections", () => {
  assert.deepEqual(searchHelpTree("", TREE), { groups: [], sections: [], words: [] });
  const r = searchHelpTree("a", TREE);
  assert.ok(r.groups.length <= 3 && r.sections.length <= 6);
});

test("mutation: a section renamed away from its words is no longer found by them", () => {
  const renamed = TREE.map((g) => (g.key === "arion" ? { ...g, sections: g.sections.map((s) => (s.label === "Website" ? { ...s, label: "Pages", pages: ["Pages"], howTos: [] } : s)) } : g));
  assert.equal(searchHelpTree("website", TREE).sections[0].section.label, "Website");
  assert.notEqual(searchHelpTree("website", renamed).sections[0]?.section.label, "Website");
});

test("each listed walkthrough and section offers Tour, Self Guided and Read it", () => {
  const src = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(src, /run\(g\.tourStepId, "explain"\)/);
  assert.match(src, /run\(g\.selfStepId, "doIt"\)/);
  // A section's Tour and Self Guided end at that section (A-TOUR-STOPS-AT-SECTION, 19 Nov 2026: the "section" scope).
  assert.match(src, /run\(s\.tourStepId, "explain"(, "section")?\)/);
  assert.match(src, /run\(s\.selfStepId, "doIt"(, "section")?\)/);
  assert.match(src, />Read it</);
  assert.doesNotMatch(src, /Read it instead/);
  assert.match(src, /searchHelpTree\(query, helpTree\)/);
});
