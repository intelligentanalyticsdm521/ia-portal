// HESTIA - a gift's Fund on New / Edit Donation (13 Nov 2026).
//
// Brandon, walk A3/B3: "I don't see an add fund button" and "I went back to
// edit the donation and I don't even see where I'm supposed to assign this to
// building fund." The fund lived only on the opened gift's Funds tab.
//
// WHAT IS PINNED: the gift form has a Fund box (whole gift to one fund); a gift
// split across funds shows a sentence instead of the box, pointing at its
// Funds tab; the form gives lockedWhen the record's values (fund_count), not
// only what is typed.
//
// MUTATION-TESTED: lockedWhen not consulted in FormField -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.resolve(p), "utf8");

test("New / Edit Donation has a Fund box", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /f\('fund_id', 'Fund', 'entity', \{\s*entity: 'funds', displayKey: 'fund_name', inList: false,/);
});

test("a split gift says so and points at its Funds tab, instead of offering one fund", () => {
  const cfg = read("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /lockedWhen: \(v\) => Number\(v\.fund_count \?\? 0\) > 1\s*\? `\$\{String\(v\.fund_name \?\? 'Split across funds'\)\}\. Change the split on the gift's Funds tab\.`\s*: null,/);
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(page, /const locked = field\.lockedWhen\?\.\(formValues \?\? \{\}\) \?\? null;/);
  assert.match(page, /formValues=\{row \? \{ \.\.\.row, \.\.\.values \} : values\}/, "the record's fund_count reaches the rule");
});
