// A lead run stopped for diminishing returns (LUMEN tailStop.js, Brandon 23 Oct
// 2026): the run page's stop box, the Lead Inbox banner and the Leads page
// banner show the server's one sentence (LUMEN runMessages.js
// diminishingReturnsMessage), the same as the completion email. Never a widened
// search, never a count of the pool.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stopReasonWords } from "../src/lib/leadgenStopReason.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

test("the stop reason has its own words, never the safety-limit fallback", () => {
  const w = stopReasonWords("diminishing_returns");
  assert.equal(w.title, "most matching businesses are found");
  assert.equal(w.body, "The businesses that match this search's area and topics are mostly found. To find more, widen the location or add related services or business types.");
});

test("the run page's stop box shows the server's sentence first", () => {
  const job = read("src/pages/spark/SparkLeadGenJobPage.tsx");
  assert.match(job, /stop_message: row\.stop_message \?\? null,/);
  assert.match(job, /\{status\.stop_message \|\| stopReasonWords\(status\.budget_stop_reason\)\.body\}/);
});

test("both banners show the sentence in place of the generic under-delivered line", () => {
  for (const f of ["src/pages/spark/SparkLeadInboxPage.tsx", "src/pages/spark/SparkLeadsPage.tsx"]) {
    const src = read(f);
    assert.match(src, /recentRun\.summary\?\.diminishing_returns_message \? \(\s*<div className="mt-1 text-xs text-emerald-800" data-testid="run-diminishing-returns">\{recentRun\.summary\.diminishing_returns_message\}<\/div>\s*\) : /, f);
  }
});
