// A posted payroll run's day is the owner's day, not the UTC date of its timestamp: a paper extra check
// recorded at about 6 PM Central on 7 Dec 2026 read "Posted 8 Dec" (found clicking the payroll gaps build).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ownerDay, runSubtitle } from "../src/lib/payrollRuns.ts";

test("a timestamp is read on the owner's clock; a plain date is kept", () => {
  process.env.TZ = "America/Chicago";
  assert.equal(ownerDay("2026-12-08T00:30:00Z"), "2026-12-07");
  assert.equal(ownerDay("2026-12-08"), "2026-12-08");
});

test("the run subtitle says the owner's day", () => {
  process.env.TZ = "America/Chicago";
  const s = runSubtitle({ period_start: null, period_end: null, provider: "ida", source_label: "IDA", status: "posted", posted_at: "2026-12-08T00:30:00Z", processed_at: null });
  assert.match(s, /Posted 7 Dec\./);
});
