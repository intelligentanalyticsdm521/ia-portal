// pbp-s6-hotfix-1129.test.mjs - the three 29 Nov 2026 stage 6 pre-walk findings shipped to production direct
// (MASTER_DEFECT_REGISTER D-PBP-S6-CONSULT-PHONE, D-PBP-S6-TEAM-PHONE, D-PBP-S6-PLAN-FORGE). The review line's
// test/pbp-s6-fixes-1129.test.mjs holds these and the rest of stage 6.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s6-hotfix-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("D-PBP-S6-CONSULT-PHONE: the client's Consulting menu shows only while Consulting is picked, and for a client from any page", () => {
  const src = read("src/components/AppShell.tsx");
  const memo = src.slice(src.indexOf("const subNavConfig = useMemo(() => {"), src.indexOf("const mainRef = useRef<HTMLElement>(null);"));
  assert.match(memo, /if \(activeProduct === "consulting" && clientConsultingMenu\(onClientConsultingSurface, effectiveIsFounder, agencyWorkspace\)\) \{\s*return clientConsultingSubNav;/);
  assert.doesNotMatch(memo, /if \(onClientConsultingSurface\) return clientConsultingSubNav;/, "a Consulting page no longer holds the menu when another product is picked");
  // The rule itself, as defaultRouteFor sends people: IA as itself and an agency's own people get the agency menu.
  const fn = src.slice(src.indexOf("export function clientConsultingMenu("), src.indexOf("/** Quick add puts"));
  const clientConsultingMenu = new Function("onClientSurface", "effectiveIsFounder", "agencyWorkspace", fn.slice(fn.indexOf("{") + 1, fn.lastIndexOf("}")));
  assert.equal(clientConsultingMenu(false, false, false), true, "a client picking Consulting from Home gets Home, Requests, Projects, Files, Access");
  assert.equal(clientConsultingMenu(true, false, false), true);
  assert.equal(clientConsultingMenu(false, true, false), false, "IA as itself keeps Overview, Work, Projects ...");
  assert.equal(clientConsultingMenu(false, false, true), false, "an agency's own people keep their Clients menu");
});

test("D-PBP-S6-TEAM-PHONE: Team Members on a phone is the base structure's DataTable cards with Role, Product access and Remove on each card", () => {
  const src = read("src/pages/settings/PlatformTeamAccess.tsx");
  assert.match(src, /import \{ DataTable, type Column \} from "..\/..\/components\/oliver\/ui\/DataTable";/);
  assert.match(src, /users\.length > 0 && isPhone && \(\s*<div data-testid="team-members-cards">\s*<DataTable rows=\{users\} columns=\{phoneColumns\}/);
  assert.match(src, /users\.length > 0 && !isPhone && \(\s*<table/);
  const cols = src.slice(src.indexOf("const phoneColumns"), src.indexOf("];", src.indexOf("const phoneColumns")));
  for (const [key, cell] of [["role", "roleCell"], ["products", "productsCell"], ["remove", "removeCell"]]) {
    assert.match(cols, new RegExp(`key: "${key}"[^\\n]*phone: "full"[^\\n]*${cell}\\(u\\)`), key);
  }
  // The Self Guided's Remove stop still finds its button on both.
  assert.match(src.slice(src.indexOf("const removeCell"), src.indexOf("const phoneColumns")), /data-tour="team-remove"/);
});

test("D-PBP-S6-PLAN-FORGE: the FORGE card is HESTIA's when the business has HESTIA with no subscription row (Manage plan, the plan's name)", () => {
  const src = read("src/pages/settings/TenantSettings.tsx");
  assert.match(src, /const ownsHestia = !!ownedProducts\?\.has\?\.\('forge_hestia'\);/);
  assert.match(src, /const \{ plan: forgeHestiaPlan \} = useForgePlanState\(ownsHestia\);/);
  assert.match(src, /: hestiaOwnedOnly \? "active" : "never";/, "the badge says Active, not Not subscribed");
  assert.match(src, /\(hestiaLive \|\| ownsHestia\) && !isOwner \? \(/, "Manage plan, not See FORGE plans");
  assert.match(src, /\$\{hestiaPlanLabel\(forgeHestiaPlan\)\} is on your plan\./);
  assert.match(src, /\{canBill && hestiaLive && \(/, "Payment method & invoices only with a subscription to open");
});
