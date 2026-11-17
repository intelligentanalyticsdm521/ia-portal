// test/profit-plan-gate-d.test.mjs - Gate D for IDA Ultra's Profit Analyst (approved by Brandon 17 Nov 2026:
// walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, scope SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17 section 8).
//
// No screen is replaced. Question 7 adds ONE line to two existing profit screens; every tile, table, column,
// the period picker and the losing-services note stay. The expected lists below were read from the code
// BEFORE the change (feat/profit-analyst-1117 at 1e61c82d):
//   src/pages/stella/StellaUnitEconomicsPages.tsx  StellaMarginsPage
//   src/pages/oliver/OliverInsightsPage.tsx        the Service profitability card
// and are hard-coded here on purpose: a later edit that drops one turns this red.
//
// MUTATION CHECKS (broken on purpose, seen red, restored):
//   G1 the Margins jobs table's "Allocated overhead" column deleted        -> "Margins: every column" RED
//   G2 the "Total direct cost" tile deleted                                -> "Margins: every tile" RED
//   G3 the Service profitability "Labor cost" header deleted               -> "Service profitability: every column" RED
//   G4 the losing-services note deleted                                    -> "Service profitability: the note" RED
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

/** The text of one exported function, up to the next top-level export. */
function fnBody(src, name) {
  const at = src.indexOf(`export function ${name}(`);
  assert.ok(at >= 0, `${name} is still exported`);
  const next = src.indexOf("\nexport ", at + 10);
  return src.slice(at, next < 0 ? undefined : next);
}

/** The headers of a `const <name>: Column<...>[] = [ ... ];` block, in order. */
function columnHeaders(body, name) {
  const at = body.indexOf(`const ${name}`);
  assert.ok(at >= 0, `${name} is still declared`);
  const end = body.indexOf("\n  ];", at);
  return [...body.slice(at, end).matchAll(/header: "([^"]+)"/g)].map((m) => m[1]);
}

const MARGINS = () => fnBody(read("src/pages/stella/StellaUnitEconomicsPages.tsx"), "StellaMarginsPage");

test("Margins: every column of the jobs and customers tables, in order (G1)", () => {
  const b = MARGINS();
  assert.deepEqual(columnHeaders(b, "jobColumns"), ["Job", "Revenue", "Direct cost", "Allocated overhead", "Margin $", "Margin %"]);
  assert.deepEqual(columnHeaders(b, "customerColumns"), ["Customer", "Revenue", "Cost (direct + allocated)", "Margin $", "Margin %"]);
  for (const t of ["columns={jobColumns}", "columns={customerColumns}", ">Jobs</div>", ">Customers</div>", "No customer margins yet", "No jobs with revenue or cost in this period."]) {
    assert.ok(b.includes(t), `Margins keeps ${t}`);
  }
});

test("Margins: every tile, the margin-by-job chart and the period picker (G2)", () => {
  const b = MARGINS();
  for (const [label, sub] of [["Total revenue", "collected in the period"], ["Total direct cost", "job-tagged expenses"], ["Total overhead", "allocated to jobs"]]) {
    assert.ok(b.includes(`{ label: "${label}", value: data.totals.`) && b.includes(`sub: "${sub}"`), `tile ${label}`);
  }
  assert.ok(b.includes(`label: "Total margin"`), "tile Total margin");
  assert.ok(b.includes(">Margin by job</div>"), "the margin-by-job chart");
  assert.ok(b.includes(`data-tour="stella-margins-period"`) && b.includes(">Period</span>") && b.includes("<PeriodPicker from={period.from} to={period.to}"), "the period picker");
  assert.ok(b.includes("No allocation run matches this exact period"), "the no-run note");
  assert.ok(b.includes(`title="No margin data for this period"`), "the empty state");
  assert.ok(b.includes(`title="Margins"`) && b.includes(`subtitle="Profitability per job and per customer: revenue minus direct (job-tagged) cost minus allocated overhead."`), "the title and its line");
});

const SERVICE = () => {
  const src = read("src/pages/oliver/OliverInsightsPage.tsx");
  const at = src.indexOf("{/* ── Service profitability");
  assert.ok(at >= 0, "the Service profitability card is still there");
  return src.slice(at, src.indexOf("{/* ── Cash flow forecast", at));
};

test("Service profitability: every column and every cell, in order (G3)", () => {
  const b = SERVICE();
  const heads = [...b.matchAll(/<th style=\{\{ textAlign: "(?:left|right)" \}\}>([^<]+)<\/th>/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["Service", "Jobs", "Revenue", "Labor cost", "Profit", "Margin"]);
  for (const cell of ["{o.offering_name}</td>", "{o.job_count}</td>", "{fmtMoney(o.revenue, 2)}</td>", "{fmtMoney(o.labor_cost, 2)}</td>", "{fmtMoney(o.profit, 2)}", "Number(o.margin_pct).toFixed(0)"]) {
    assert.ok(b.includes(cell), `cell ${cell}`);
  }
  for (const t of [">Service profitability</div>", ">Where your margin actually lives</div>", "Full reports →", "<BarChart data={topOfferings}", `domainLabel="Service Profitability Intelligence"`, "No completed jobs in this range yet."]) {
    assert.ok(b.includes(t), `the card keeps ${t}`);
  }
});

test("Service profitability: the losing-services note (G4)", () => {
  const b = SERVICE();
  assert.ok(b.includes("{losingOfferings.length > 0 && ("), "the note shows when a service loses money");
  assert.ok(b.includes(`offering{losingOfferings.length === 1 ? "" : "s"} losing money:</strong>`), "its count");
  assert.ok(b.includes("Consider raising the price or reviewing the labor cost."), "its words");
});
