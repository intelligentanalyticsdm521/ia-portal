// Dates on the BUSINESS's clock (13 Nov 2026, recording IDA's videos in the Central evening): a
// quote accepted at 8:30 PM on Friday the 13th read "Accepted Nov 14, 2026", because the quote page
// read every date in UTC. lib/businessDates.ts: an instant on the business's clock; a day picked on
// the calendar (stored as midnight UTC) is that day.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  formatBusinessDate, formatBusinessDateTime, formatDeadlineDay, isCalendarDayValue,
  businessDayIso, businessYesterdayIso, setBusinessTimeZone, businessTimeZone, knownZone,
} from "../src/lib/businessDates.ts";
import { yesterdayIso } from "../src/lib/argusDo.ts";

const CHICAGO = "America/Chicago";
const EVENING = "2026-11-14T02:30:00.000Z"; // 8:30 PM Friday 13 Nov 2026, Central (CST)
const PICKED = "2026-09-01T00:00:00.000Z";  // "Valid until 09/01/2026" from the date box

test("an instant reads on the business's clock: accepted at 8:30 PM Central on the 13th is the 13th", () => {
  assert.equal(formatBusinessDate(EVENING, undefined, CHICAGO), "Nov 13, 2026");
  assert.equal(formatBusinessDate(EVENING, undefined, "Europe/Berlin"), "Nov 14, 2026");
  assert.equal(formatBusinessDateTime(EVENING, CHICAGO), "Nov 13, 2026, 8:30 PM");
  assert.equal(formatBusinessDate(null, undefined, CHICAGO), "—");
  assert.equal(formatBusinessDate("nonsense", undefined, CHICAGO), "—");
});

test("a deadline day picked on the calendar is that day everywhere; any other instant is the business's day", () => {
  assert.equal(isCalendarDayValue(PICKED), true);
  assert.equal(isCalendarDayValue(EVENING), false);
  assert.equal(formatDeadlineDay(PICKED, undefined, CHICAGO), "Sep 1, 2026", "not Aug 31 on the Central clock");
  assert.equal(formatDeadlineDay("2026-12-24", undefined, CHICAGO), "Dec 24, 2026");
  assert.equal(formatDeadlineDay(EVENING, undefined, CHICAGO), "Nov 13, 2026");
});

test("the morning note's yesterday is the business's", () => {
  const at = new Date(EVENING);
  assert.equal(businessDayIso(at, CHICAGO), "2026-11-13");
  assert.equal(businessYesterdayIso(at, CHICAGO), "2026-11-12");
  assert.equal(yesterdayIso(at, CHICAGO), "2026-11-12");
  assert.equal(yesterdayIso(new Date(2026, 10, 1, 8)), "2026-10-31", "no zone: the browser's, as before");
});

test("the zone store: an unknown zone is no zone (the browser's clock, never UTC)", () => {
  assert.equal(knownZone("Not/AZone"), null);
  setBusinessTimeZone(CHICAGO);
  assert.equal(businessTimeZone(), CHICAGO);
  assert.equal(formatBusinessDate(EVENING), "Nov 13, 2026", "the default zone is the business's");
  setBusinessTimeZone("Not/AZone");
  assert.equal(businessTimeZone(), undefined);
});

test("GUARD: the quote, proposal and invoice pages read instants on the business's clock, not UTC", () => {
  for (const f of ["src/pages/oliver/OliverQuotesPage.tsx", "src/pages/oliver/OliverProposalsPage.tsx", "src/pages/oliver/OliverInvoicesPage.tsx"]) {
    const src = fs.readFileSync(f, "utf8");
    const fmt = src.slice(src.indexOf("function fmtDate("), src.indexOf("function fmtDate(") + 200);
    assert.match(fmt, /formatBusinessDate\(d\)/, `${f}: fmtDate is the business's clock`);
    assert.doesNotMatch(fmt, /timeZone: "UTC"/, `${f}: an instant is never read in UTC`);
    assert.match(src, /useBusinessTimeZone\(\);/, `${f}: re-renders when the zone arrives`);
  }
  const quotes = fs.readFileSync("src/pages/oliver/OliverQuotesPage.tsx", "utf8");
  assert.match(quotes, /Accepted \{fmtDate\(q\.accepted_at\)\}/);
  assert.match(quotes, /Valid until \$\{fmtDay\(q\.valid_until\)\}/);
  assert.match(fs.readFileSync("src/components/AppShell.tsx", "utf8"), /useLoadBusinessTimeZone\(\);/, "the zone is read once for every page");
});
