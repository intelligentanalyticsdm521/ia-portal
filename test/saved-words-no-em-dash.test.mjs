// The Save confirmations never use an em dash on screen (rule: no em dashes in UI text; dev click 7 Nov 2026:
// "Saved — version 18" on Settings > Your business).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
test("Save confirmations have no em dash", () => {
  for (const f of ["src/pages/settings/YourBusinessPage.tsx", "src/pages/settings/BrandIdentityPage.tsx", "src/pages/spark/SparkReviewsPage.tsx"]) {
    assert.doesNotMatch(read(f), /Saved — /, f);
  }
  assert.match(read("src/pages/settings/YourBusinessPage.tsx"), /`Saved, version \$\{res\.version\}`/);
});
