// test/nps-score-hint.test.mjs - D-NPS-HINT-DETRACTOR-RANGE (page-by-page pre-walk, third pass): the score
// slider hint on CRM & Marketing > Customer Success > NPS read "0 detractor / 7-8 passive / 9-10 promoter",
// leaving 1-6 unnamed. NPS detractors are 0 to 6.
// MUTATION-TESTED: hint put back to "0 detractor" -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/spark/SparkNpsPage.tsx", import.meta.url), "utf8");
test("the score hint names 0-6 detractor, 7-8 passive, 9-10 promoter", () => {
  assert.match(src, /<span>0-6 detractor<\/span><span>7-8 passive<\/span><span>9-10 promoter<\/span>/);
  assert.doesNotMatch(src, /<span>0 detractor<\/span>/);
});
