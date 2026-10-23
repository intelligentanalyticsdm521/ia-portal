// The lead runs table (Lead Inbox -> Your lead runs): a run that is still going
// shows the leads saved so far, not "..." until it ends (Brandon, 23 Oct 2026:
// a run looked stuck while leads were landing). LUMEN's billing list returns
// leads_so_far from search_job.leads_found, which the run now writes with its
// progress; the billed count (delivered_count) is unchanged.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

test("a run still going shows its leads saved so far in the Delivered column; a settled run shows the billed count", () => {
  const page = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(page, /\{settled \? \(r\.delivered_count \?\? 0\) : typeof r\.leads_so_far === "number" && r\.leads_so_far > 0 \? <span title="Saved so far; the run is still going">\{r\.leads_so_far\} so far<\/span> : "…"\}/);
  const types = read("src/lib/leadgenBilling.ts");
  assert.match(types, /leads_so_far\?: number \| null;/);
});

test("the run page reads the live count while the run is going", () => {
  const job = read("src/pages/spark/SparkLeadGenJobPage.tsx");
  assert.match(job, /delivered_count: row\.delivered_so_far \?\? row\.leads_found \?\? 0,/);
});
