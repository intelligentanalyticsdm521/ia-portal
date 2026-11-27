// test/new-page-starts-at-top.test.mjs - D-PAGE-OPENS-SCROLLED (page-by-page pre-walk, third pass): Account
// menu > Business settings pages (seen on Plan & Pricing) opened scrolled to where the previous page was left.
// Cause: <main> in AppShell is the one scrolling box and stays mounted between pages; nothing reset it.
// Fix: AppShell sets main's scrollTop to 0 when location.pathname changes (not for ?tab= or #hash changes).
// MUTATION-TESTED: the effect's dependency changed to location.search -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
test("the shell scrolls main back to the top when the path changes", () => {
  assert.match(src, /useEffect\(\(\) => \{ if \(mainRef\.current\) mainRef\.current\.scrollTop = 0; \}, \[location\.pathname\]\);/);
});
test("the effect sits after mainRef and location are declared", () => {
  const eff = src.indexOf("mainRef.current.scrollTop = 0");
  assert.ok(src.indexOf("const mainRef = useRef") < eff);
  assert.ok(src.indexOf("const location = useLocation()") < eff);
});
