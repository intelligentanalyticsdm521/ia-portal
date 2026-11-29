// test/period-close-heading-true.test.mjs - D-PERIOD-CLOSE-HEADING-SAYS-CLOSED (page-by-page pre-walk, third
// pass): Settings > STELLA > Period Close headed its table "Closed periods" while its rows are open and closed
// periods (the Status column and the Reopen button only on closed ones).
// Fix: the heading is "Periods"; the Tour and How To lines that named the old heading say "Periods".
// MUTATION-TESTED: the heading put back to "Closed periods" -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
test("the table that lists open and closed periods is headed Periods", () => {
  const src = read("src/pages/stella/accounting/PeriodClosePage.tsx");
  // 28 Nov 2026 (RR-s4.2, his decision): the heading is "Periods you closed", and it is true now because the
  // reopened (open) ones sit behind their own Reopened pill instead of in the same list.
  assert.match(src, /<DbCard title=\{MONTH_END_WORDS\.periodsTitle\}>/);
  assert.match(src, /rows=\{periodsFor\(rows, filter\)\.map\(/, "the list shows one kind at a time");
  assert.doesNotMatch(src, /Closed periods/);
  assert.match(src, /p\.status === "closed" \? <Pill tone="good">closed<\/Pill> : <Pill tone="warn">open<\/Pill>/, "the table does hold both");
});
test("the Tour and How To do not send the owner to a heading that is gone", () => {
  assert.doesNotMatch(read("src/help/howto/reports-close-month.ts"), /Closed periods/);
  assert.doesNotMatch(read("src/journeys/content/stellaPages.ts"), /Closed periods lists/);
});
