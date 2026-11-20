// STELLA's "today" on the BUSINESS's calendar (D-DATE-UTC-STELLA, 20 Nov 2026). The clock is fixed at
// 2026-12-01T01:30Z = 7:30 PM Monday 30 Nov in America/Chicago, the last evening of the month: the
// Overview, Run depreciation through, the Period close form, the opening-balance date and an
// exported file's name all read December (or 1 Dec, or next year on 31 Dec) on the UTC day.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { businessDayIso, addDaysIso, monthEndIso, setBusinessTimeZone } from "../src/lib/businessDates.ts";

const AT = "2026-12-01T01:30:00.000Z";
const src = (f) => fs.readFileSync(f, "utf8");

test("the business's today, this month and last month at 7:30 PM Central on 30 Nov", () => {
  mock.timers.enable({ apis: ["Date"], now: new Date(AT).getTime() });
  try {
    setBusinessTimeZone("America/Chicago");
    assert.equal(businessDayIso(), "2026-11-30", "not the UTC 1 Dec");
    assert.equal(businessDayIso().slice(0, 7), "2026-11", "this month is November");
    // PeriodClosePage lastMonth: the day before the 1st of this month, and that month's first and last day.
    const end = addDaysIso(`${businessDayIso().slice(0, 7)}-01`, -1);
    assert.deepEqual({ start: `${end.slice(0, 7)}-01`, end: monthEndIso(end) }, { start: "2026-10-01", end: "2026-10-31" });
    // 31 Dec, 7:30 PM Central: still this year.
    mock.timers.setTime(new Date("2027-01-01T01:30:00.000Z").getTime());
    assert.equal(businessDayIso().slice(0, 4), "2026");
  } finally {
    setBusinessTimeZone(null);
    mock.timers.reset();
  }
});

test("the STELLA screens read the business's day, never the UTC one", () => {
  const files = {
    "src/pages/stella/StellaOverviewPage.tsx": /return businessDayIso\(\)\.slice\(0, 7\);/,
    "src/pages/stella/StellaAssetsPage.tsx": /const thisMonth = \(\) => businessDayIso\(\)\.slice\(0, 7\);/,
    "src/pages/stella/StatementExportBar.tsx": /`\$\{fileBase\}-\$\{businessDayIso\(\)\}\.\$\{format\}`/,
    "src/pages/stella/accounting/PeriodClosePage.tsx": /const end = addDaysIso\(`\$\{today\.slice\(0, 7\)\}-01`, -1\);/,
    "src/pages/stella/accounting/OpeningBalances.tsx": /`\$\{businessDayIso\(\)\.slice\(0, 4\)\}-01-01`/,
  };
  for (const [f, re] of Object.entries(files)) {
    const s = src(f);
    assert.match(s, re, f);
    assert.doesNotMatch(s, /new Date\(\)\.toISOString\(\)\.slice\(0, (7|10)\)/, `${f}: the UTC day or month`);
    assert.doesNotMatch(s, /new Date\(\)\.getUTCFullYear\(\)/, `${f}: the UTC year`);
    assert.doesNotMatch(s, /getUTCMonth\(\) - 1/, `${f}: last month on the UTC calendar`);
  }
});
