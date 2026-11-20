// N-SPARK-PROPOSAL-NO-PREVIEW (Brandon, 20 Nov 2026): Quotes & Proposals has a Preview on a draft's row;
// SPARK's Sales > Proposals list had none. It must open the SAME review screen (ProposalFlow reviewProposalId).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const spark = readFileSync("src/pages/spark/SparkProposalsPage.tsx", "utf8");
const oliver = readFileSync("src/pages/oliver/OliverQuotesProposalsPage.tsx", "utf8");

test("SPARK Proposals has the same Preview as OLIVER's rows", () => {
  assert.match(oliver, /data-preview-proposal=\{r\.id\}/, "OLIVER reference");
  assert.match(spark, /data-preview-proposal=\{r\.id\}/);
  assert.match(spark, /data-tour="oliver-proposal-preview"/);
  assert.match(spark, /<ProposalFlow reviewProposalId=\{reviewId\} startWith=\{reviewStart\}/);
  assert.match(spark, /import \{ ProposalFlow \} from "\.\.\/\.\.\/components\/proposalFlow\/ProposalFlow"/);
});
test("the Preview click does not also open the builder row", () => {
  assert.match(spark, /onClick=\{\(e\) => e\.stopPropagation\(\)\}>\s*<span className="inline-flex gap-1\.5">/);
  assert.match(spark, /data-refresh-proposal=\{r\.id\}/);
});
