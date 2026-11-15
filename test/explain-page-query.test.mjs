// test/explain-page-query.test.mjs: Explain this page finds the page's own stop when
// the page's address has a query.
//
// Found 14 Nov 2026 clicking Settings > IDA > How IDA works for you > Explain this page
// on review: it opened the ARGUS settings stop ("This one isn't visible on your screen
// right now"). findStepForPath matched the path only, so a step routed at
// "/app/services/argus_settings?view=ida&tab=about" (and the agent role pages, Account >
// Notifications, Ask IDA's views) never matched.
//
// MUTATION CHECK (run by hand when written): routeMatch ignoring the query again (path
// equality only) turns "every step with a query" red.
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { findStepForPath, routeMatch } from "../src/components/PageHelpButton.tsx";

describe("routeMatch", () => {
  test("a plain route matches its path and the pages under it", () => {
    assert.ok(routeMatch("/app/a", "/app/a") > 0);
    assert.ok(routeMatch("/app/a", "/app/a/b") > 0);
    assert.equal(routeMatch("/app/a", "/app/ab"), -1);
  });
  test("a route with a query matches only with its query values", () => {
    assert.ok(routeMatch("/app/s?view=ida&tab=about", "/app/s", "?view=ida&tab=about") > 0);
    assert.ok(routeMatch("/app/s?view=ida&tab=about", "/app/s", "?tab=about&view=ida&x=1") > 0, "order and extra values do not matter");
    assert.equal(routeMatch("/app/s?view=ida&tab=about", "/app/s", "?view=ida&tab=do"), -1);
    assert.equal(routeMatch("/app/s?view=ida&tab=about", "/app/s", ""), -1);
    assert.ok(routeMatch("/app/s?tab=x", "/app/s", "?tab=x") > routeMatch("/app/s", "/app/s", "?tab=x"), "the query step beats the bare path");
  });
});

describe("Explain this page on pages with a query", () => {
  const withQuery = ALL_JOURNEYS.flatMap((j) => j.steps).filter((s) => s.route && s.route.includes("?"));
  test("there are such steps", () => assert.ok(withQuery.length > 0));
  test("every step with a query is what its own page explains (or a step on the same address)", () => {
    const wrong = [];
    for (const s of withQuery) {
      const [p, q] = s.route.split("?");
      const got = findStepForPath(p, "?" + q);
      if (!got || got.route !== s.route) wrong.push(`${s.id} -> ${got ? got.id : "nothing"}`);
    }
    assert.deepEqual(wrong, []);
  });
  test("plain pages are unchanged", () => {
    assert.equal(findStepForPath("/app/services/spark_lead_inbox")?.id, "spark.spark_lead_inbox");
  });
});
