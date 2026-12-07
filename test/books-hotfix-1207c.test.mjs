// Hotfix 7 Dec 2026 (hf1207c): the two small LIVE defects from Brandon's money-loop walk.
//   4  the Dashboard's "Open the full P&L" opens the Net profit report
//   7  Pay estimate opens on the pay period that includes today, labelled "This pay period"
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { periodHeading } from "../src/pages/oliver/PayEstimateParts.tsx";

const read = (rel) => readFileSync(path.join(process.cwd(), "src", rel), "utf8").replace(/\r\n/g, "\n");
describe("4 the Dashboard link", () => {
  test("Open the full P&L opens Net profit", () => {
    assert.match(read("pages/stella/StellaGlanceCards.tsx"), /stella_ledger_reports\?report=stella_net_profit/);
  });
});
describe("7 Pay estimate opens on this pay period", () => {
  test("the heading says This pay period when the period includes today", () => {
    const p = { start: "2026-12-01", end: "2026-12-14", label: "Dec 1 to Dec 14" };
    assert.equal(periodHeading(p, "2026-12-07"), "This pay period: Dec 1 to Dec 14");
    assert.equal(periodHeading(p, "2026-12-15"), "Dec 1 to Dec 14");
    assert.match(read("pages/stella/StellaPayEstimatePage.tsx"), /useState<string \| null>\(\(\) => businessDayIso\(\)\)/);
    assert.match(read("pages/oliver/OliverPayEstimatePage.tsx"), /\|\| businessDayIso\(\)/);
  });
});
