import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreTip } from "../src/lib/leadScoreParts.ts";
const page = readFileSync(new URL("../src/pages/spark/SparkCampaignsPage.tsx", import.meta.url), "utf8");
// 8 Dec 2026 (Brandon Q answers build, codex-answers-spark-1208): the badge itself now says Sent with the date under it,
// so the old "Ready + Sent <date>" line is gone; the rule lives in lib/campaignListRow statusBadgeOf.
test("a sent campaign's badge says Sent with its date under it", () => {
  assert.match(page, /statusBadgeOf\(/);
  assert.match(readFileSync(new URL("../src/lib/campaignListRow.ts", import.meta.url), "utf8"), /label: "Sent", note: inFlightNote \|\| at, sent: true/);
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
