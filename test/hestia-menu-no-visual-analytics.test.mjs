// test/hestia-menu-no-visual-analytics.test.mjs - N-HESTIA-OTHER-PRODUCT-IN-SETTINGS (walk 19 Nov 2026).
// Brandon, HESTIA step 2: "IDA Visual Analytics & Custom Reports, which is a seperate Custom software is showing
// under settings navigation in HESTIA." The 13 Nov nav decision (Option A) is the rule: the software is a picker
// at the top and the menu shows only the picked software's sections. Visual Analytics is its own software: a
// picker choice only for a business that has it, its group shown only when picked (or on its own addresses).
//
// MUTATION-TESTED 19 Nov 2026: the group losing its softwareKey, and forgeGroupShown listing it for any picked
// software, each turned a case red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { SUB_NAV_CONFIGS, forgeGroupShown, pickSoftware, VISUAL_ANALYTICS_KEY } = await import("../src/components/SubNav.tsx");
const groups = SUB_NAV_CONFIGS.forge.groups;
const va = groups.find((g) => g.sectionId === "forge_reports");
const hestiaGroups = groups.filter((g) => g.forgeSoftware === "hestia");
const owned = new Set(["forge_hestia"]);
const shown = (picked, onOwnAddress = false, own = owned) => groups.filter((g) => forgeGroupShown(g, { owned: own, pickedSlug: picked, onOwnAddress }));

test("the group is its own software, not a client's build, and keeps its five rows and routes", () => {
  assert.equal(va.softwareKey, VISUAL_ANALYTICS_KEY);
  assert.equal(va.forgeSoftware, undefined);
  assert.equal(va.items.length, 5);
  assert.ok(va.items.every((i) => i.route.startsWith("/app/services/forge/reports/")));
});

test("HESTIA picked: HESTIA's sections only, Settings included, no Visual Analytics under it", () => {
  const s = shown("hestia");
  assert.ok(hestiaGroups.length > 0 && hestiaGroups.every((g) => s.includes(g)));
  assert.equal(s.includes(va), false);
  assert.ok(hestiaGroups.some((g) => g.label === "Settings"));
});

test("Visual Analytics picked (a business that has it): its group only, no HESTIA sections", () => {
  const s = shown(VISUAL_ANALYTICS_KEY, false, new Set(["forge_hestia", VISUAL_ANALYTICS_KEY]));
  assert.deepEqual(s, [va]);
});

test("its own addresses (a link from STELLA's Reports) show its group and never HESTIA's", () => {
  assert.deepEqual(shown("hestia", true), [va]);
  assert.deepEqual(shown(null, true, new Set()), [va]);
});

test("the picker choice: HESTIA stays the first/only choice; Visual Analytics only on its own addresses", () => {
  const h = { slug: "hestia", name: "HESTIA", tagline: "Non-Profit", root: "/h", serviceKey: "forge_hestia" };
  const v = { slug: VISUAL_ANALYTICS_KEY, name: "x", tagline: "Reports", root: "/v", serviceKey: VISUAL_ANALYTICS_KEY };
  assert.equal(pickSoftware([h], null, false), h);
  assert.equal(pickSoftware([h, v], null, false), h, "a business with both opens on its build");
  assert.equal(pickSoftware([h, v], null, true), v);
  assert.equal(pickSoftware([h], null, true), null, "no entry for a business without it");
});

test("the picker lists Visual Analytics only for a business that has it, with the same picker markup", () => {
  const src = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");
  assert.match(src, /ownedProducts\.has\(VISUAL_ANALYTICS_KEY\) \? \[\{ slug: VISUAL_ANALYTICS_KEY/);
  assert.match(src, /\{ownedSoftware\.map\(\(sw\) => \(/);
});
