// 13 Nov 2026 (clicked on review): "How can I increase sales?" was answered by the help-page finder
// ("Sales tax", "Pipelines"). Advice about the business goes to IDA; finding a page still goes to help.
import test from "node:test";
import assert from "node:assert/strict";
import { routeLocally, ADVICE } from "../src/lib/askArgus.ts";

const deps = {
  matchIntent: () => ({ intent: null, score: 0 }),
  searchSteps: () => [],
  help: { index: { entries: [], topics: [] }, features: null, flowNames: [] },
};

test("advice questions are not page hunts", () => {
  for (const q of ["How can I increase sales?", "How do I get more leads?", "how can I grow revenue this quarter", "How do I win more jobs?", "How can I reduce my costs?"]) {
    assert.ok(ADVICE.test(q), q);
    assert.equal(routeLocally(q, false, deps).kind, "research", q);
  }
});

test("finding a page is still a help question", () => {
  for (const q of ["Where is sales tax?", "How do I add a user?", "How do I change my logo?"]) {
    assert.ok(!ADVICE.test(q), q);
  }
});

test("in the Ask IDA panel, advice goes to IDA (the doer), not the free help finder", async () => {
  const { doRoute } = await import("../src/lib/argusDo.ts");
  const deps = { help: { index: { entries: [], topics: [] }, features: null, flowNames: [] }, matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [] };
  assert.equal(doRoute("How can I increase sales?", "/app/overview", deps).kind, "do");
  assert.equal(doRoute("How do I get more leads?", "/app/overview", deps).kind, "do");
});
