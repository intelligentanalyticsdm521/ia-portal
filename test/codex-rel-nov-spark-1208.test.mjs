import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreTip } from "../src/lib/leadScoreParts.ts";
const page = readFileSync(new URL("../src/pages/spark/SparkCampaignsPage.tsx", import.meta.url), "utf8");
test("a sent Ready campaign says Sent with its date under the badge", () => {
  assert.match(page, /`Sent \$\{new Date\(c\.nums\.lastSentAt\)\.toLocaleDateString\(\)\}`/);
});
test("?campaign=<id> waits for the list and opens a sent campaign's window, a draft's composer", () => {
  assert.match(page, /if \(!loadedOnce\) return;/);
  assert.match(page, /lifecycleOf\(row\) !== "draft"/);
  assert.match(page, /setWindowId\(id\)/);
});
test("a stored Fit: Not checked line never sits beside a Strong fit", () => {
  const tip = scoreTip({ composite_score: 88, fit_verdict: "strong", score_reasons_json: JSON.stringify(["Fit: Not checked. The score does not count the fit."]) });
  assert.ok(!/Not checked/.test(tip));
  assert.match(tip, /Strong fit/);
  const keep = scoreTip({ composite_score: 50, fit_verdict: "not_checked", score_reasons_json: JSON.stringify(["Fit: Not checked. x"]) });
  assert.match(keep, /Not checked/);
});
