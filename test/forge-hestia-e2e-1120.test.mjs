// HESTIA end-to-end job walk (20 Nov 2026): a small nonprofit set up from the left rail as its owner
// (walks/WALK_HESTIA_END_TO_END.html). Each test is the check for one defect the walk found.
//
//   D-HESTIA-SECTION-LANDS-ON-LOCKED  a HESTIA menu section header opened its FIRST screen even when
//                                     that row was locked or not in the menu: Programs -> the Intake
//                                     lock card (Standard, Pro), Contacts -> the People lock card
//                                     (Standard). It now opens the first row the business can use.
//   D-HESTIA-MERGE-LABEL-PAREN        Merge... read "Keep Dan Okafor (#69565, the record you are
//                                     looking at" with no closing parenthesis.
//
// MUTATION-TESTED: sectionOpenLanding returning the group's own landingRoute unchanged -> "Programs
// opens Clients when Intake is locked" and "Contacts opens Volunteers on Standard" go red; SubNav not
// calling it -> "the menu uses it" goes red; the parenthesis taken out again -> the label test goes red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sectionOpenLanding } from "../src/pages/forge/forgeNavLanding.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const R = (p) => `/app/services/forge/hestia/${p}`;
const programs = (locks = {}, shown = ["intake", "clients", "assistance", "services"]) => ({
  landingRoute: R("intake"),
  items: shown.map((k) => ({ route: R(k), label: k, locked: Boolean(locks[k]) })),
});

test("Programs opens Clients when Intake is locked (Standard and Pro)", () => {
  assert.equal(sectionOpenLanding(programs({ intake: true })), R("clients"));
});

test("Programs opens Clients when Intake is not in the menu (Premium with Intake off)", () => {
  assert.equal(sectionOpenLanding(programs({}, ["clients", "assistance", "services"])), R("clients"));
});

test("Programs still opens Intake when the business has it", () => {
  assert.equal(sectionOpenLanding(programs({})), R("intake"));
});

test("Contacts opens Volunteers on Standard (People is HESTIA Pro)", () => {
  const contacts = {
    landingRoute: R("people"),
    items: [
      { route: R("people"), label: "People", locked: true },
      { route: R("volunteers"), label: "Volunteers" },
      { route: R("providers"), label: "Providers" },
    ],
  };
  assert.equal(sectionOpenLanding(contacts), R("volunteers"));
});

test("a section where every row is locked still opens its first page (the lock card is the upgrade path)", () => {
  const fundraising = {
    landingRoute: R("donations"),
    items: [
      { route: R("donations"), label: "Donations", locked: true },
      { route: R("campaigns"), label: "Campaigns", locked: true },
    ],
  };
  assert.equal(sectionOpenLanding(fundraising), R("donations"));
});

test("a section with no landing route keeps none (the header only opens its list)", () => {
  assert.equal(sectionOpenLanding({ items: [{ route: R("x"), label: "X" }] }), undefined);
});

test("the menu uses it for FORGE sections", () => {
  const src = read("src/components/SubNav.tsx");
  assert.match(src, /import \{ sectionOpenLanding \} from "\.\.\/pages\/forge\/forgeNavLanding"/);
  assert.match(src, /productKey === "forge" \? \{ \.\.\.g, landingRoute: sectionOpenLanding\(g\) \} : g/);
});

test("the merge choice closes its parenthesis", () => {
  const src = read("src/pages/forge/ForgePersonMerge.tsx");
  assert.match(src, /Keep \{personName\} \(#\{personId\}, the record you are looking at\)/);
});
