// test/arion-crumb-menu-words.test.mjs - D-ARION-BAR-LOWER-CASE-KEY-WORDS (page-by-page pre-walk, fourth pass,
// 27 Nov 2026): the bar at the top of three Digital Presence pages read the address key's own words in lower
// case: Settings > ARION > Service Area "ARION > service > area", Plugin Provisioning "ARION > plugin >
// provisioning", Website Analytics > Audience "... > audience"; the sweep below found Website > Menus ("menus")
// and Business Profile > Locations ("locations") too. They now say the menu's words.
// The sweep: every Digital Presence menu row whose address is /app/services/arion_* gets a section and a page
// that start with a capital letter (or a digit), so a new page with no name cannot show its key again.
// MUTATION-TESTED: the arion_service_area row taken out -> tests 1 and 2 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
const src = read("src/arion/ArionPageWrapper.tsx");

// The names tables and deriveNames are plain data and string work: run them without the React imports.
function load() {
  const body = src
    .slice(src.indexOf("const SECTION_MAP"), src.indexOf("// Every Website page carries"))
    .replace(/: Record<string, [^=]+>? =/g, " =")
    .replace(/export function deriveNames\(pathname: string\): \{ section: string; page: string \}/, "function deriveNames(pathname)");
  return new Function("BRAND", "MANAGER_NAMES", `${body}; return deriveNames;`)(
    { platformShortName: "IA" }, { arion: { plan: "Digital Brand Strategy" } });
}
const deriveNames = load();

test("the three pages say the menu's words", () => {
  assert.deepEqual(deriveNames("/app/services/arion_service_area"), { section: "Settings", page: "Service Area" });
  assert.deepEqual(deriveNames("/app/services/arion_plugin_provisioning"), { section: "Settings", page: "Plugin Provisioning" });
  assert.deepEqual(deriveNames("/app/services/arion_analytics_audience"), { section: "Website Analytics", page: "Audience" });
});

test("no Digital Presence menu row shows its address key in the bar", () => {
  const nav = read("src/components/SubNav.tsx");
  const keys = [...new Set([...nav.matchAll(/route: "\/app\/services\/(arion_[a-z0-9_]+)"/g)].map((m) => m[1]))];
  assert.ok(keys.length > 25, `menu rows read: ${keys.length}`);
  const bad = [];
  for (const k of keys) {
    const { section, page } = deriveNames(`/app/services/${k}`);
    if (!/^[A-Z0-9]/.test(section) || !/^[A-Z0-9]/.test(page)) bad.push(`${k}: ${section} > ${page}`);
  }
  assert.deepEqual(bad, []);
});

test("earlier fixes stay: the strategy page and Mailboxes", () => {
  assert.deepEqual(deriveNames("/app/services/arion_ia_insights_presence_plan"), { section: "Insights", page: "Digital Brand Strategy" });
  assert.deepEqual(deriveNames("/app/services/arion_mailboxes"), { section: "Hosting", page: "Mailboxes" });
});
