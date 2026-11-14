// HESTIA - a gift pays down a pledge, on screen (13 Nov 2026).
//
// THE DEFECT. The database could tie a gift to a pledge, but no screen did,
// so a pledge never said what had come in or what was still owed (clicked
// 13 Nov before Brandon's walk).
//
// WHAT IS PINNED (read from the source, as forge-program does: the config
// reads Vite's environment, which plain node has not got)
//   the gift      has a "Toward pledge" box offering only its donor's pledges,
//                 and with no donor it says "Pick the donor first"
//   the pledge    shows Paid so far and Still owed (never typed), and a
//                 "Gifts toward it" tab whose Add a gift starts from the
//                 pledge's donor, today
//
// MUTATION-TESTED: the pickerFilter removed -> "only the donor's pledges";
// newDefaults ignoring the parent -> "Add a gift starts from the pledge's donor".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.resolve(p), "utf8");
const cfg = read("src/pages/forge/forgeConfig.ts");
const block = (key) => {
  const i = cfg.indexOf(`  ${key}: {\n    key: '${key}',`);
  assert.ok(i > -1, `${key} config`);
  const j = cfg.indexOf("\n  },\n", i);
  return cfg.slice(i, j);
};

test("a gift's Toward pledge box offers only its donor's pledges", () => {
  assert.match(block("donations"),
    /f\('pledge_id', 'Toward pledge', 'entity', \{\s*entity: 'pledges', displayKey: 'pledge_label', inList: false,\s*pickerFilter: \{ column: 'person_id', from: 'person_id', fromLabel: 'donor' \},/);
});

test("with no donor the box says to pick the donor first", () => {
  assert.match(read("src/pages/forge/ForgeEntityPage.tsx"), /const first = field\.pickerFilter\.fromLabel \?\?/);
});

test("a pledge shows what is paid and still owed, never typed", () => {
  const b = block("pledges");
  assert.match(b, /f\('paid_amount', 'Paid so far', 'money', \{ inForm: false \}\)/);
  assert.match(b, /f\('outstanding_amount', 'Still owed', 'money', \{ inForm: false \}\)/);
  assert.match(b, /pickerChosen: \['pledge_label'\]/);
});

test("Add a gift starts from the pledge's donor, today", () => {
  const b = block("pledges");
  assert.match(b, /related: \[\{ entity: 'donations', foreignKey: 'pledge_id', title: 'Gifts toward it', addLabel: 'Add a gift',/);
  assert.match(b, /newDefaults: \(parent\) => \(\{ person_id: parent\?\.person_id, received_on: todayIso\(\)/);
  assert.match(read("src/pages/forge/ForgeRecordModal.tsx"), /def\.newDefaults\?\.\(row\)/);
});
