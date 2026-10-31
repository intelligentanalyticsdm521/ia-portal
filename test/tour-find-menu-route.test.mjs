// D-TOUR-FIND-MENU-NOT-SHOWN (31 Oct 2026): the Find your way around Tour starts
// from Help or Home, where no product menu is open, so its product-menu step
// said "This one isn't visible on your screen right now". The step must open a
// product page (a real Dashboard route from SubNav) before it highlights the menu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const journey = readFileSync(new URL("../src/journeys/startJourney.ts", import.meta.url), "utf8");
const subnav = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");

test("the product-menu step of Find your way around opens a product Dashboard first", () => {
  const i = journey.indexOf('id: "platform.find_menu"');
  assert.ok(i > 0, "the step exists");
  const block = journey.slice(i, journey.indexOf("\n  },\n", i));
  const m = block.match(/route: "([^"]+)"/);
  assert.ok(m, "the step has a route");
  assert.ok(subnav.includes(`label: "Dashboard", route: "${m[1]}"`), `${m[1]} is a product Dashboard in SubNav`);
  assert.match(block, /targetSelector: '\[data-tour="sub-nav"\]'/);
});

test("the other Find your way around steps still never move you", () => {
  const routes = journey.match(/route: "/g) || [];
  assert.equal(routes.length, 1, "only the product-menu step has a route");
});
