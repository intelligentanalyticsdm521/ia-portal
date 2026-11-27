// test/error-boundary-clears-on-route-change.test.mjs - D-ERROR-BOX-STAYS-AFTER-LEAVING-PAGE (page-by-page
// pre-walk, third pass): after a page crashed, opening another menu page still showed the crash box until
// "Reload page", because the boundary kept its error while React reused it for the next page.
// Fix: PageErrorBoundary clears its error when its scope (one per page) changes, and on back/forward.
// MUTATION-TESTED: the componentDidUpdate scope check removed -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/PageErrorBoundary.tsx", import.meta.url), "utf8");

test("the boundary clears its error when the scope changes", () => {
  assert.match(src, /componentDidUpdate\(prev: Props\)/);
  assert.match(src, /this\.state\.error && prev\.scope !== this\.props\.scope\) this\.setState\(\{ error: null \}\)/);
});
test("the boundary also clears on back / forward", () => {
  assert.match(src, /addEventListener\("popstate"/);
  assert.match(src, /removeEventListener\("popstate"/);
});
test("the router gives each Spark page its own scope", () => {
  const router = readFileSync(new URL("../src/pages/ServiceRouter.tsx", import.meta.url), "utf8");
  assert.match(router, /scope=\{`spark\/\$\{service\.key\}`\}/);
});
