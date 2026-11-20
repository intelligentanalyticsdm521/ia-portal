// FORGE menu: platform > software > section > feature (13 Nov 2026).
//
// Brandon: "it needs to be platform>software>section>feature so one extra
// navigation piece so we can clean this up and make things easier to find."
// Approved: option A of walks/HESTIA_NAV_MOCKUP_2026-11-13.html - the software
// is a picker at the top, and below it that software's sections.
//
// WHAT IS PINNED
//   the sections   HESTIA's six sections hold exactly the approved pages, in
//                  the approved order, and every page (21 in the menu + the Board summary) has a section
//   the menu       SubNav builds one group per section, tagged with its
//                  software, and shows only the picked software's sections
//   the picker     lists only software this business owns; Integrations stays
//                  outside the software, under a line
//
// MUTATION-TESTED: a screen's section removed -> "every HESTIA page sits in
// one of the six sections"; the picked-software filter removed -> "shows only
// the picked software's sections".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FORGE_SOFTWARE, softwareSlugFromPath } from "../src/pages/forge/forgeSoftware.ts";

const hestia = FORGE_SOFTWARE.find((sw) => sw.slug === "hestia");
const APPROVED = {
  Home: ["Overview", "Reports"],
  Programs: ["Intake", "Clients", "Assistance", "Services", "Board review"],
  Fundraising: ["Donations", "Campaigns", "Pledges", "Recurring Gifts", "Funds", "Acknowledgements"],
  Grants: ["Funders", "Funding Applications"],
  Contacts: ["People", "Volunteers", "Providers"],
  Settings: ["Organization Setup", "Customize", "Roles"],
};

test("every HESTIA page sits in one of the six sections", () => {
  assert.deepEqual(hestia.sections, Object.keys(APPROVED));
  for (const sc of hestia.screens) assert.ok(hestia.sections.includes(sc.section), `${sc.label} has no section`);
  // 21 in the menu, plus the Board summary that opens from Reports: 22 pages.
  assert.equal(hestia.screens.filter((sc) => !sc.hidden).length, 21);
  assert.equal(hestia.screens.length, 22);
});

test("each section holds exactly the approved pages, in the approved order", () => {
  for (const [sec, pages] of Object.entries(APPROVED)) {
    const got = hestia.screens.filter((sc) => !sc.hidden && sc.section === sec).map((sc) => sc.label);
    assert.deepEqual(got, pages, sec);
  }
});

test("the software is read from the address", () => {
  assert.equal(softwareSlugFromPath("/app/services/forge/hestia/pledges"), "hestia");
  assert.equal(softwareSlugFromPath("/app/services/forge/hestia"), "hestia");
  assert.equal(softwareSlugFromPath("/app/services/forge_integrations"), null);
  assert.equal(softwareSlugFromPath("/app/services/forge/nobody/x"), null);
});

test("the menu shows only the picked software's sections, with a picker of owned software", () => {
  const nav = readFileSync(path.resolve("src/components/SubNav.tsx"), "utf8");
  assert.match(nav, /FORGE_SOFTWARE\.flatMap\(\(sw\) => softwareSections\(sw\)\.map\(\(sec\) => \(\{/);
  assert.match(nav, /forgeSoftware: sw\.slug,/);
  // 19 Nov 2026 (N-HESTIA-OTHER-PRODUCT-IN-SETTINGS): the rule is forgeGroupShown, with the picked software's slug;
  // the picker lists the owned builds (and IDA Visual Analytics & Custom Reports only for a business that has it).
  assert.match(nav, /&& \(!g\.forgeSoftware \|\| g\.forgeSoftware === o\.pickedSlug\)/);
  assert.match(nav, /forgeGroupShown\(g, \{ owned: ownedProducts, pickedSlug: pickedSoftware\?\.slug \?\? null, onOwnAddress \}\)/);
  assert.match(nav, /FORGE_SOFTWARE\.filter\(\(sw\) => ownedProducts\.has\(sw\.serviceKey\)\)/);
  assert.match(nav, /const pickedSoftware = pickSoftware\(ownedSoftware, pathSoftware, onOwnAddress\);/);
  // 11 Nov 2026: Integrations and Webhook connections moved from FORGE to ARGUS > Connections.
  assert.doesNotMatch(nav, /sectionId: "forge_line_integrations"/);
  // 17 Nov 2026 (review/1117): the row also lights up on ARGUS > Payroll (activeRoutes), so it may carry more fields.
  assert.match(nav, /\{ key: "forge_integrations", label: "Integrations", route: "\/app\/services\/forge_integrations"[ ,}]/);
});
