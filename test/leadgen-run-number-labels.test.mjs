// A lead search run is named by the business's own number (Brandon, 23 Oct
// 2026): "Run #1", "Run #2" (how many runs that business has made), never the
// global job id. LUMEN sends `tenant_run_no` (lumen.search_job.tenant_run_no,
// migration 214); the job id stays in links and, labeled "job", in the
// founder's view.
//
//   1. the words (lib/leadgenRunLabel.ts)
//   2. every screen that names a run reads tenant_run_no through them: the run
//      page, the "Run #N complete" banners (Lead Inbox and Leads), the Lead
//      Inbox runs table, the lead card's Run field, lead quality over time
//   3. no screen builds a run's name from the job id
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runLabel, runLabelOr, founderJobTag } from "../src/lib/leadgenRunLabel.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").split("\r\n").join("\n");

test("Run #N for a numbered run; the fallback words, never an id, for a run with no number", () => {
  assert.equal(runLabel(1), "Run #1");
  assert.equal(runLabel("12"), "Run #12");
  for (const none of [null, undefined, "", 0, -1, 2.5, "x"]) assert.equal(runLabel(none), null, String(none));
  assert.equal(runLabelOr(null, "Lead search"), "Lead search");
  assert.equal(runLabelOr(3, "Lead search"), "Run #3");
  assert.equal(founderJobTag(9588), "job 9588");
  assert.equal(founderJobTag(null), null);
});

test("the run page heads the run with its own number; the job id only for the founder, labeled job", () => {
  const src = read("src/pages/spark/SparkLeadGenJobPage.tsx");
  assert.doesNotMatch(src, />Job \{jobId\}</, "the old 'Job 9588' heading is gone");
  assert.match(src, /data-testid="job-run-label">\s*\{runLabelOr\(status\.tenant_run_no, "Lead search"\)\}/);
  assert.match(src, /\{isFounder && founderJobTag\(jobId\) && <span[^>]*>\{founderJobTag\(jobId\)\}<\/span>\}/);
  assert.match(src, /const isFounder = useIsFounder\(\);/);
  assert.match(src, /tenant_run_no: row\.tenant_run_no \?\? null,/, "the adapter carries the number from GET /leadgen/jobs/:id");
});

test("the Run complete banners say Run #N (Lead Inbox and Leads)", () => {
  for (const rel of ["src/pages/spark/SparkLeadInboxPage.tsx", "src/pages/spark/SparkLeadsPage.tsx"]) {
    const src = read(rel);
    assert.match(src, /\{runLabelOr\(recentRun\.tenant_run_no, "Your lead search"\)\} complete — /, rel);
    assert.doesNotMatch(src, /Run #\{recentRun\.run_id\}/, rel);
    assert.match(src, /interface RecentRun \{\n  run_id: number;\n[^\n]*\n  tenant_run_no\?: number \| null;/, rel);
  }
});

test("the Lead Inbox runs table links by job id and names the run by its number", () => {
  const src = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(src, /<a href=\{`\/app\/spark\/leadgen\/jobs\/\$\{r\.job_id\}`\}[^>]*>\{r\.run_name\}<\/a>/);
  assert.match(src, /\{runLabel\(r\.tenant_run_no\) && runLabel\(r\.tenant_run_no\) !== r\.run_name && \(\n\s+<div className="text-\[10px\] text-slate-500">\{runLabel\(r\.tenant_run_no\)\}<\/div>/);
  assert.doesNotMatch(src, /Run #\{r\.job_id\}/);
  assert.match(read("src/lib/leadgenBilling.ts"), /job_id: number;\n[^\n]*\n  tenant_run_no\?: number \| null;\n  run_name: string;/);
});

test("the lead card's Run field and lead quality over time use the run's number", () => {
  const modal = read("src/components/spark/SparkLeadModal.tsx");
  assert.match(modal, /<Field label="Run">\{runLabel\(lead\.search_job_run_no\) \?\? "—"\}<\/Field>/);
  assert.doesNotMatch(modal, /#\$\{lead\.search_job_id\}/);
  const trend = read("src/components/spark/LeadQualityTrend.tsx");
  assert.match(trend, /title=\{`\$\{runLabelOr\(r\.tenant_run_no, "A run"\)\}: /);
  assert.doesNotMatch(trend, /`Run \$\{r\.job_id\}/);
  assert.match(read("src/lib/leadgenQuality.ts"), /tenant_run_no\?: number \| null;/);
});

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

test("no screen builds a run's name from the job id", () => {
  const ID = String.raw`(?:job_?[iI]d|run_id|search_job_id|jobId|r\.id|row\.id)`;
  const bad = [
    new RegExp(String.raw`Run #?\{[^}]*\b${ID}\b`),         // JSX: Run #{r.job_id}
    new RegExp(String.raw`Run #?\$\{[^}]*\b${ID}\b`),       // template: `Run ${r.job_id}`
    new RegExp(String.raw`label="Run">[^<]*\b${ID}\b`),     // a Run field showing the id
  ];
  const offenders = [];
  for (const abs of walk(path.join(ROOT, "src"))) {
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    read(rel).split("\n").forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l)) return;
      if (bad.some((re) => re.test(l))) offenders.push(`${rel}:${i + 1}: ${l.trim()}`);
    });
  }
  assert.deepEqual(offenders, []);
});
