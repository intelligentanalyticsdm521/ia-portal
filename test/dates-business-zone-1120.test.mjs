// Dates people read are the BUSINESS's day, not UTC's and not a day shifted west (systemic sweep,
// 20 Nov 2026; OLIVER found it twice on 19 Nov). The clock is fixed at 2026-11-20T00:30Z = 6:30 PM
// Thursday 19 Nov in America/Chicago: every screen below must say the 19th. Two shapes of the bug:
//   - "today" cut from toISOString() (the UTC day: tomorrow, every evening from 6 PM Central);
//   - a day the business picked (stored as midnight UTC, or "YYYY-MM-DD") read by new Date() on a
//     clock west of Greenwich (the day before).
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  businessDayIso, calendarDayIso, addDaysIso, monthEndIso, businessYesterdayIso, formatDeadlineDay, setBusinessTimeZone,
} from "../src/lib/businessDates.ts";

const AT = "2026-11-20T00:30:00.000Z";
const CHICAGO = "America/Chicago";
const PICKED = "2026-11-19T00:00:00.000Z"; // a DATE column as JSON: the 19th
const NUM = { year: "numeric", month: "numeric", day: "numeric" };
const src = (f) => fs.readFileSync(f, "utf8");

test("the shared helpers on a fixed clock: the business's today, a picked day, days added, a month's end", () => {
  mock.timers.enable({ apis: ["Date"], now: new Date(AT).getTime() });
  try {
    setBusinessTimeZone(CHICAGO);
    assert.equal(businessDayIso(), "2026-11-19", "not the UTC 20th");
    assert.equal(businessYesterdayIso(), "2026-11-18");
    assert.equal(calendarDayIso(AT), "2026-11-19", "an instant: its day on the business's clock");
    assert.equal(calendarDayIso(PICKED), "2026-11-19", "a picked day is that day, not the 18th");
    assert.equal(calendarDayIso("2026-11-19"), "2026-11-19");
    assert.equal(calendarDayIso(null), "");
    assert.equal(addDaysIso(businessDayIso(), 30), "2026-12-19", "a quote good for 30 days from the 19th");
    assert.equal(monthEndIso("2026-11-30"), "2026-11-30");
    assert.equal(monthEndIso(businessDayIso(new Date("2026-12-01T00:30:00Z"))), "2026-11-30", "the last evening of November is November");
    assert.equal(formatDeadlineDay(PICKED, NUM), "11/19/2026");
    assert.equal(formatDeadlineDay("2026-11-19", { weekday: "long", year: "numeric", month: "short", day: "numeric" }), "Thursday, Nov 19, 2026");
  } finally {
    setBusinessTimeZone(null);
    mock.timers.reset();
  }
});

// Each screen: the helper is used (presence) and the UTC / west-shift form is gone (absence).
const SCREENS = [
  ["D-DATE-UTC-PORTAL-SPARK-CALENDAR", "src/pages/spark/SparkCalendarPage.tsx",
    [/const day = calendarDayIso\(f\.at\);/, /const today = businessDayIso\(\);/, /formatDeadlineDay\(day, \{ weekday: "long"/, /\}, \[filteredFeed, zone\]\);/],
    [/\.toISOString\(\)\.slice\(0, 10\)/, /new Date\(day\)\.toLocaleDateString/]],
  ["D-DATE-UTC-PORTAL-TASK-OVERDUE", "src/components/consulting/ProjectTasksTab.tsx",
    [/calendarDayIso\(t\.due_at\) < businessDayIso\(\)/], [/new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/]],
  ["D-DATE-UTC-PORTAL-COST-DATE", "src/pages/oliver/OliverJobCostingPage.tsx",
    [/useState\(\(\) => businessDayIso\(\)\)/], [/new Date\(\)\.toISOString\(\)\.split\("T"\)/]],
  ["D-DATE-UTC-PORTAL-QUOTE-VALID-UNTIL", "src/pages/oliver/QuoteCreateForm.tsx",
    [/setValidUntil\(addDaysIso\(businessDayIso\(\), b\.valid_until_days\)\)/], [/d\.toISOString\(\)\.slice\(0, 10\)/]],
  ["D-DATE-UTC-PORTAL-MONTH-END", "src/pages/oliver/ReadyToInvoicePanel.tsx",
    [/return monthEndIso\(businessDayIso\(\)\);/], [/getUTCMonth\(\) \+ 1, 0/]],
  ["D-DATE-UTC-PORTAL-NEEDS-YOU", "src/hooks/useIdaNeedsYou.ts",
    [/doApi\.summary\(businessDayIso\(\)\)/], [/doApi\.summary\(new Date\(\)\.toISOString/]],
  ["D-DATE-UTC-PORTAL-BIRTHDAY", "src/components/spark/SparkContactModal.tsx",
    [/formatDeadlineDay\(contact\.date_of_birth, /], [/new Date\(contact\.date_of_birth\)/]],
  ["D-DATE-UTC-PORTAL-CLIENT-TARGET", "src/components/consulting/ClientConsultingProjectModal.tsx",
    [/Target completion: \{formatDeadlineDay\(p\.target_completion_date, /, /formatDeadlineDay\(m\.target_completion_date!, /, /formatDeadlineDay\(ph\.target_completion_date!, /],
    [/new Date\((p|m|ph)\.target_completion_date!?\)/]],
  ["D-DATE-UTC-PORTAL-CLIENT-TARGET", "src/pages/consulting/ClientConsultingProjectsPage.tsx",
    [/Target: \{formatDeadlineDay\(p\.target_completion_date, /], [/new Date\(p\.target_completion_date\)/]],
  ["D-DATE-UTC-PORTAL-TICKET-DUE", "src/pages/consulting/ConsultingTicketsBoardPage.tsx",
    [/formatDeadlineDay\(ticket\.due_date, /, /formatDeadlineDay\(t\.due_date, /], [/new Date\((ticket|t)\.due_date\)/]],
  ["D-DATE-UTC-PORTAL-PAYOUT-ARRIVAL", "src/pages/oliver/OliverPayoutsPage.tsx",
    [/formatDeadlineDay\(p\.arrival_date, /], [/new Date\(p\.arrival_date\)/]],
  ["D-DATE-UTC-PORTAL-AI-SEARCH-DAY", "src/arion/pages/seo/SeoAiSearch.tsx",
    [/formatDeadlineDay\(p\.latestDate, /], [/new Date\(p\.latestDate\)/]],
];

for (const [id, file, has, hasNot] of SCREENS) {
  test(`${id}: ${file} reads the business's day`, () => {
    const s = src(file);
    assert.match(s, /from "(\.\.\/)+lib\/businessDates"/, "the one helper");
    for (const re of has) assert.match(s, re);
    for (const re of hasNot) assert.doesNotMatch(s, re);
  });
}
