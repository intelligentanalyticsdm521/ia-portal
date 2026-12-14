// Home > Calendar with the owner's own calendars (build step 6 of the Home redesign, HOME_TEAM, 12 Dec 2026):
// the connection line says connected / reconnect / not connected / could not be read, the chips filter, the link
// goes to the Microsoft 365 calendar connection, and only Home asks oliver-api for the owner's meetings.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/home-calendar.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const {
  outlookLine, visibleEvents, filterKeyOf, CALENDAR_SYNC_ROUTE, googleConnected, PRODUCTS_FILTER, OUTLOOK_COLOR,
} = await import("../src/lib/homeCalendar.ts");

const MS = { provider: "microsoft365", provider_label: "Microsoft 365", account_email: "owner@example.com", status: "connected", last_refreshed_at: null, last_refresh_error: null, calendars: [], is_configured: true };

test("the line: checking, could not check, not connected, connected, reconnect, not readable", () => {
  assert.equal(outlookLine(undefined).state, "checking");
  assert.equal(outlookLine(undefined).linkLabel, null);
  assert.equal(outlookLine(null).state, "unknown");
  const none = outlookLine({ connections: [] });
  assert.equal(none.state, "not_connected");
  assert.equal(none.linkLabel, "Connect Microsoft 365 calendar");
  const ok = outlookLine({ connections: [MS] }, [{ provider: "microsoft365", status: "connected", read: "ok" }]);
  assert.equal(ok.state, "connected");
  assert.match(ok.text, /owner@example\.com/);
  assert.match(ok.text, /marked Free in Outlook show pale here and stay open for bookings/);
  assert.equal(outlookLine({ connections: [{ ...MS, status: "needs_reconnect" }] }).linkLabel, "Reconnect");
  // The live read found the token dead before the status row knew.
  assert.equal(outlookLine({ connections: [MS] }, [{ provider: "microsoft365", status: "needs_reconnect", read: "failed" }]).state, "reconnect");
  assert.equal(outlookLine({ connections: [MS] }, [{ provider: "microsoft365", status: "connected", read: "failed" }]).state, "unreadable");
  // An older API answers the legacy single-connection shape.
  assert.equal(outlookLine({ connected: true, status: "connected", account_email: "a@b.c" }).state, "connected");
  // An older oliver-api has no external_calendars: the status alone decides.
  assert.equal(outlookLine({ connections: [MS] }, null).state, "connected");
});

test("the chips filter whole groups: your products, Outlook, Google busy", () => {
  const ev = [{ kind: "job" }, { kind: "booking" }, { kind: "outlook" }, { kind: "google" }];
  assert.equal(filterKeyOf("job"), PRODUCTS_FILTER);
  assert.equal(filterKeyOf("outlook"), "outlook");
  assert.deepEqual(visibleEvents(ev, new Set()).map((e) => e.kind), ["job", "booking", "outlook", "google"]);
  assert.deepEqual(visibleEvents(ev, new Set(["outlook"])).map((e) => e.kind), ["job", "booking", "google"]);
  assert.deepEqual(visibleEvents(ev, new Set([PRODUCTS_FILTER])).map((e) => e.kind), ["outlook", "google"]);
  assert.equal(googleConnected({ connections: [{ ...MS, provider: "google" }] }), true);
  assert.equal(googleConnected({ connections: [MS] }), false);
});

test("the link opens the Calendar sync window (where Automations & Integrations' Microsoft 365 calendar row leads)", () => {
  assert.equal(CALENDAR_SYNC_ROUTE, "/app/services/oliver_booking?calendar=open");
  assert.match(read("src/lib/integrationsHub.ts"), /key: "ms_calendar", name: "Microsoft 365 calendar".*to: BOOKING/);
  assert.match(read("src/lib/integrationsHub.ts"), /const BOOKING = "\/app\/services\/oliver_booking";/);
  // The booking page opens the window on any ?calendar= word; the card shows nothing for "open" and clears it.
  assert.match(read("src/pages/oliver/OliverBookingPage.tsx"), /new URLSearchParams\(window\.location\.search\)\.has\("calendar"\)/);
  assert.match(read("src/pages/command/CommandCalendar.tsx"), /<Link to=\{CALENDAR_SYNC_ROUTE\}/);
});

test("the colours match oliver-api's (lib/calendarEvents.js EXTERNAL_COLORS)", () => {
  assert.equal(OUTLOOK_COLOR, "#0F6CBD");
});

test("only Home asks for the owner's meetings: the grid's external prop is off unless passed", () => {
  const grid = read("src/components/UnifiedCalendarGrid.tsx");
  assert.match(grid, /if \(external\) qs\.set\("external", "1"\);/);
  const cal = read("src/pages/command/CommandCalendar.tsx");
  assert.match(cal, /withOutlook = false/);
  assert.match(cal, /<UnifiedCalendarGrid external hidden=\{hidden\} onExternalRead=\{onExternalRead\} \/>/);
  assert.match(read("src/components/home/CalendarTab.tsx"), /<CommandCalendar withOutlook \/>/);
  for (const other of ["src/pages/oliver/OliverSchedulePage.tsx", "src/pages/consulting/ConsultingCalendarPage.tsx", "src/pages/OverviewPage.tsx"]) {
    assert.doesNotMatch(read(other), /external=1|\bexternal\b[^:]*=\{?true|withOutlook/, other);
  }
  // Home's Today card asks for today's meetings too.
  assert.match(read("src/components/home/OverviewBriefing.tsx"), /\/calendar\/unified\?start=\$\{\w+\}&end=\$\{\w+\}&external=1/);
});
