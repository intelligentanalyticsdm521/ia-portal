// Jobs > Coverage: clicking Coverage in the menu while already on Coverage reads the list again.
// N-COVERAGE-NO-REFRESH-ON-SAME-ROUTE (walk pre-flight, WALK_OLIVER_APP_VERSIONS_P1 on review/1117
// :5173, 19 Nov 2026): a call-off made in the crew app showed only after leaving and coming back.
// The menu row is a NavLink: a click is a new navigation with a NEW location key even to the same
// address (react-router 6), so the page's load runs on the key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the Coverage page reloads on a new navigation key", () => {
  const src = read("src/pages/oliver/OliverCoveragePage.tsx");
  assert.match(src, /import \{ useLocation \} from "react-router-dom";/);
  assert.match(src, /const \{ key: navKey \} = useLocation\(\);/);
  assert.match(src, /useEffect\(\(\) => \{ if \(ready\) load\(\); \}, \[ready, load, navKey\]\);/);
});

test("the menu's Coverage row is a link (a click is a navigation, so the key changes)", () => {
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /\{ key: "oliver_coverage", label: "Coverage", route: "\/app\/services\/oliver_coverage" \}/);
  assert.match(nav, /<NavLink/);
});
