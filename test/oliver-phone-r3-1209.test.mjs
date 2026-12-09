// Codex OLIVER phone r8 regrade (9 Dec 2026). Each test goes red without its fix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { savedOpenLink } = await import("../src/lib/customers/addCustomerModel.ts").catch(() => ({}));
const { isSentUnanswered, QUOTE_STATUS_PILLS, statusGroupOf } = await import("../src/lib/oliver/quoteValidity.ts").catch(() => ({}));
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SP = "src/components/oliver/scheduling/SlotPicker.tsx";

test("1. Open Casey after 'make Casey a homeowner customer too' opens the PERSON as a Homeowner (works at Example), not the business", () => {
  const door = { product: "oliver" };
  const uuid = "11111111-2222-3333-4444-555555555555";
  assert.equal(savedOpenLink(door, { kind: "person", legacy_oliver_uuid: uuid, as_homeowner: true }, "Casey Testperson").to, `/app/services/oliver_contacts?focus=${uuid}&as=homeowner`);
  assert.equal(savedOpenLink(door, { kind: "person", legacy_oliver_uuid: uuid }, "Casey Testperson").to, `/app/services/oliver_contacts?focus=${uuid}`);
  const c = src("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(c, /setPickedViewAs\(linkParams\.get\("as"\) === "homeowner" \? "homeowner" : null\)/);
  assert.match(c, /<CustomerModal customerId=\{pickedId\} viewAs=\{pickedViewAs\}/);
  assert.match(src("src/components/oliver/customer/CustomerModal.tsx"), /=== "Homeowner" \? `Works at \$\{detail\.person_company\}`/);
});

test("2. Quotes & Proposals has a Sent filter: sent or viewed with no answer, expired included", () => {
  assert.ok(QUOTE_STATUS_PILLS.some((p) => p.key === "sent" && p.label === "Sent"));
  const past = "2020-01-01T00:00:00Z", future = "2999-01-01T00:00:00Z";
  assert.equal(isSentUnanswered("sent", future), true);
  assert.equal(isSentUnanswered("sent", past), true);
  assert.equal(isSentUnanswered("viewed", future), true);
  assert.equal(isSentUnanswered("expired", null), true);
  assert.equal(isSentUnanswered("draft", future), false);
  assert.equal(isSentUnanswered("accepted", future), false);
  assert.equal(isSentUnanswered("declined", future), false);
  assert.equal(statusGroupOf("sent", past), "expired");
  const p = src("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(p, /statusFilter === "sent"\) all = all\.filter\(\(r\) => isSentUnanswered/);
  assert.match(p, /counts\.sent = \(counts\.waiting \|\| 0\) \+ \(counts\.expired \|\| 0\)/);
});

test("3. On a phone every FilterBar list opens with its search box, then ONE Filters (N) button holding the rest", () => {
  const f = src("src/components/oliver/ui/FilterBar.tsx");
  assert.match(f, /const phone = useIsPhone\(\)/);
  assert.match(f, /if \(phone && hasFilters\)/);
  assert.match(f, /data-filter-bar-toggle/);
  assert.match(f, /Filters \(\{n\}\)/);
  assert.match(f, /data-filter-bar-panel/);
  // the search box comes before the toggle in the phone layout
  const ph = f.slice(f.indexOf("data-filter-bar-phone"));
  assert.ok(ph.indexOf("<input") < ph.indexOf("data-filter-bar-toggle"));
});

test("4. Schedule dialog on a phone: week strip + one sideways row of times; a Booked time offers 'Book anyway at <time>' in the same row", () => {
  const p = src(SP);
  assert.match(p, /const phone = useIsPhone\(\);\s+const strip = compact \|\| phone;/);
  assert.match(p, /\{!strip && <SchedulingCalendar/);
  assert.match(p, /\{strip && \(\s+<div className="grid gap-1" style=\{\{ order: compact \? 2 : 1 \}\} data-slot-picker-week-strip>/);
  assert.match(p, /data-slot-picker-time-chip-booked onClick=\{\(\) => setAskedTaken\(t\.startUtc\)\}/);
  assert.match(p, /data-slot-picker-book-anyway-at/);
  assert.match(p, /Book anyway at \{label\(askedTaken\)\}/);
  assert.match(p, /pendingAnyway\.current = true;\s+setTyped\(true\);\s+applyTyped\(localInput\(askedTaken\)/);
  assert.match(p, /if \(!compact\) \{ cal\.setDay\(d\); if \(!typed && value/);
});

test("5. D-OLIVER-NEWJOB-SCHEDULE-DROPPED: a day tapped on the strip fills Start and End; an empty Start says Not scheduled and why; Create job's note is plain", () => {
  const p = src(SP);
  assert.match(p, /const first = r1 && r1 !== "error" \? openTimes\(r1\.slots\)\[0\] : undefined;/);
  assert.match(p, /applyTyped\(localInput\(ns\.toISOString\(\)\), localInput\(ne\.toISOString\(\)\)\);\s+setShowWeek\(true\);/);
  assert.match(p, /Not scheduled: no date and time yet\./);
  assert.match(p, /compact && touchedWhen && !typedStart/);
  assert.match(p, /setTouchedWhen\(true\); applyTyped\(e\.target\.value, typedEnd\)/);
  assert.match(src("src/components/oliver/customer/CreatePanels.tsx"), /Not scheduled: no date and time picked above/);
});
