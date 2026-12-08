// Codex release check (7 Dec 2026): the "broken" findings that were real, and the coordinator's small fixes
// from Codex's improvements on the release designs. One check per fix, worded as what the owner now sees.
// MUTATION CHECK (7 Dec 2026): stepDay returning null -> "Next week takes the picked day" RED; money() back to
// maximumFractionDigits 0 -> "deal values keep their cents" RED; invoicePillCounts without the owed count ->
// "the Unpaid pill counts every invoice still owed" RED; confirmLabel always "Confirm the new time" -> "the save
// button says whether the customer is emailed" RED. All restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Next week takes the picked day with it (D-CODEX-PICKER-NEXT-WEEK-KEEPS-DAY)", async () => {
  const { stepDay } = await import("../src/components/oliver/scheduling/calendarLib.ts");
  const mon7 = new Date(2026, 11, 7);
  assert.equal(stepDay(mon7, "week", 1).toDateString(), new Date(2026, 11, 14).toDateString(), "Monday 7 Dec -> Monday 14 Dec");
  assert.equal(stepDay(mon7, "week", -1, new Date(2026, 11, 7)), null, "no earlier week to go to");
  assert.equal(stepDay(new Date(2027, 0, 31), "month", 1).toDateString(), new Date(2027, 1, 28).toDateString(), "31 Jan -> 28 Feb");
  // The last allowed day is inside the new week: the picked day is the nearest one that can be picked.
  assert.equal(stepDay(mon7, "week", 1, null, new Date(2026, 11, 12)), null);
  assert.equal(stepDay(mon7, "week", 1, null, new Date(2026, 11, 15)).toDateString(), new Date(2026, 11, 14).toDateString());
  const cal = read("src/components/oliver/scheduling/SchedulingCalendar.tsx");
  assert.match(cal, /onClick=\{\(\) => stepBy\(1\)\}/);
  assert.match(cal, /if \(noSelection\) return;/, "a calendar with nothing picked only moves");
});

test("deal values keep their cents, so the rows add up to Open (D-CODEX-DEALS-SUM-ROUNDING)", async () => {
  const { money } = await import("../src/lib/salesBoard.ts");
  assert.equal(money(9000), "$9,000");
  assert.equal(money(489.45), "$489.45");
  assert.equal(money(15450.12), "$15,450.12");
  assert.equal(money(1920), "$1,920");
});

test("the Unpaid pill counts every invoice still owed, and the list sorts on the server", async () => {
  const { invoiceListQuery, invoicePillCounts, SENT_PILL_STATUS, normalizeInvoiceSummary } = await import("../src/lib/invoiceList.ts");
  assert.equal(SENT_PILL_STATUS, "owed");
  const counts = invoicePillCounts(normalizeInvoiceSummary({ total: 196, counts: { sent: 13, past_due: 12 }, outstanding_count: 25 }));
  assert.equal(counts.owed, 25, "the same 25 as the Outstanding card");
  const q = new URLSearchParams(invoiceListQuery({ status: "owed", page: 2, sort: { key: "amount", direction: "desc" } }));
  assert.equal(q.get("sort"), "amount");
  assert.equal(q.get("dir"), "desc");
  assert.equal(q.get("page"), "2");
  const page = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(page, /\{ key: UNPAID_PILL_STATUS, label: "Unpaid" \}/);
  assert.match(page, /sort=\{sort\}\s*onSortChange=\{setSort\}/, "the table's sort is the page's, sent to the server");
});

test("the save button says whether the customer is emailed", async () => {
  const { confirmLabel } = await import("../src/components/oliver/ScheduleJobModal.tsx");
  assert.equal(confirmLabel(true, true), "Save and email the customer");
  assert.equal(confirmLabel(true, false), "Save, no email");
  assert.equal(confirmLabel(false, true), "Book and email the customer");
  assert.equal(confirmLabel(false, false), "Book, no email");
});

test("Open it on an Already a customer match opens that customer's record", () => {
  const page = read("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(page, /const focus = linkParams\.get\("focus"\);/);
  assert.match(page, /if \(focus\) \{ setPickedId\(focus\);/);
  assert.match(page, /next\.delete\("focus"\)/, "read once, so Back does not re-open it");
});

test("the customer window names the due date, with how late beside it, and the reminder says what it covers", () => {
  const cm = read("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(cm, /\{ key: "due_date", header: "Due date"/);
  assert.match(cm, /\{ key: "created_at", header: "Issued"/);
  assert.match(cm, /label: `Remind about \$\{lateRows\.length\} late invoice/);
});

test("Needs scheduling has Schedule it on a computer too, and the month says each day's open times", () => {
  const page = read("src/pages/oliver/OliverSchedulePage.tsx");
  assert.match(page, /<NeedsSchedulingRail reloadKey=\{reloadKey\} locationId=\{loc\.selectedLocationId\} onScheduled=\{railScheduled\} \/>/);
  assert.match(page, /openCountOf=\{\(k\) => \(k in openCounts \? openCounts\[k\] : undefined\)\}/);
  assert.match(page, /\/schedule\/slots\?date=\$\{k\}&duration_minutes=\$\{OPEN_COUNT_MINUTES\}/, "the same engine and count as Schedule job, asked by OLIVER's page");
  const grid = read("src/components/UnifiedCalendarGrid.tsx");
  assert.doesNotMatch(grid, /\/schedule\/slots/, "the shared grid never asks for slots");
  assert.match(grid, /countWord\(openCountOf\(dayKey\)\)/);
  assert.match(read("src/components/oliver/NeedsSchedulingRail.tsx"), /Schedule it\s*<\/button>/);
});

test("the month's open-time days run from today to the month's end", async () => {
  const { monthDaysFromToday, OPEN_COUNT_MINUTES } = await import("../src/lib/oliver/monthOpenDays.ts");
  assert.equal(OPEN_COUNT_MINUTES, 60, "Schedule job's default length");
  const days = monthDaysFromToday(new Date(2026, 11, 1), new Date(2026, 11, 7, 15));
  assert.equal(days[0], "2026-12-07");
  assert.equal(days.at(-1), "2026-12-31");
  assert.equal(days.length, 25);
  assert.deepEqual(monthDaysFromToday(new Date(2026, 10, 1), new Date(2026, 11, 7)), [], "a month already over asks for nothing");
});

test("Website > Posts names its own panel; search finds Site speed for 'page speed'; Import names its headings when Export is grey", () => {
  const wp = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(wp, /<Card title=\{words\.many\}>/);
  assert.doesNotMatch(wp, /if \(loadError\) \{\s*return \(\s*<Card title="Pages">/);
  const gs = read("src/components/GlobalSearch.tsx");
  assert.match(gs, /const inLabel = words\.filter\(\(w\) => w\.length >= 4 && label\.includes\(w\)\)/);
  const im = read("src/pages/forge/ForgeImportModal.tsx");
  assert.match(im, /canExport \? \(/);
  assert.match(im, /Headings to use:/);
  assert.match(read("src/pages/forge/ForgeEntityPage.tsx"), /canExport=\{!!result && result\.total > 0\}/);
});

test("a new page hands the keyboard to the page, so Page Down scrolls it", () => {
  const shell = read("src/components/AppShell.tsx");
  assert.match(shell, /tabIndex=\{-1\}/);
  assert.match(shell, /if \(free\) el\.focus\(\{ preventScroll: true \}\);/);
});

test("Ask IDA describes SPARK Overview by what the page shows", () => {
  const terms = read("src/help/helpTerms.ts");
  assert.doesNotMatch(terms, /spark_overview: T\("Your marketing week at a glance: new contacts, campaigns sent, opens and clicks/);
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(!JSON.stringify(idx).includes("Your marketing week at a glance"), "the help index is rebuilt");
});
