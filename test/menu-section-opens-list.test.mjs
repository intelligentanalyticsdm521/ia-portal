// Brandon, walk 11 Nov 2026 (step 3.3): "Menu>Digital Presence>Creative studio>automatically opens
// Social Studio ... it should open the drop down for creative studio and let me pick canvas or social
// or media. Also, the font is different sizes for the feature nav hub vs the feature nav."
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sectionLandingRoute } from "../src/components/SubNav.tsx";

const creative = { items: [{ route: "/app/services/social", label: "Social Studio" }, { route: "/app/services/canvas", label: "Canvas Studio" }] };
const website = { items: [{ route: "/app/services/arion_website_overview", label: "Overview" }, { route: "/app/services/arion_website_pages", label: "Pages" }] };

test("phone / tablet menu: a section header never navigates, it only opens its list", () => {
  assert.equal(sectionLandingRoute(creative, true), undefined);
  assert.equal(sectionLandingRoute(website, true), undefined);
  assert.equal(sectionLandingRoute({ ...website, landingRoute: "/x" }, true), undefined);
});

test("desktop: a header lands only on its own Overview or explicit landing page, never on its first feature", () => {
  assert.equal(sectionLandingRoute(creative, false), undefined, "Creative Studio must not open Social Studio");
  assert.equal(sectionLandingRoute(website, false), "/app/services/arion_website_overview");
  assert.equal(sectionLandingRoute({ ...creative, landingRoute: "/hub" }, false), "/hub");
});

test("the menu sheet and the icon overlay pass inMenu; the header text matches the items' size", () => {
  const shell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
  assert.match(shell, /data-subnav-host="sheet"[\s\S]{0,120}<SubNav config=\{subNavConfig\} inMenu \/>/);
  assert.match(shell, /<SubNav config=\{subNavConfig\} inMenu=\{isIconNav\} \/>/);
  const nav = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");
  assert.match(nav, /data-subnav-header=[\s\S]{0,600}text-\[13px\] font-semibold/);
  assert.doesNotMatch(nav, /landingRoute \?\? group\.items\[0\]\?\.route/);
});
