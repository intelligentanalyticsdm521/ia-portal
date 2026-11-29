// test/sales-signals.test.mjs — SPARK Sales Essentials on the deal card and the
// Deals list (23 Oct 2026): proposal tracking, "Quiet N days", booking links and
// their settings. The release copy keeps production's SPARK menu (Sales: Lead Inbox,
// Call list, Conversations, Lead sources, Pipelines, Deals); dev's "Sales & Leads"
// rename and the Outreach move are not released (2 Nov 2026). The pure half (src/lib/salesSignals.ts) is executed; the
// page and the menu are source-pinned.
//
// MUTATIONS RUN (edit -> this test -> restore), each RED:
//   M1 SparkDealsPage: drop `signals?.features?.booking_links?.allowed &&` before the Booking link button
//        -> "the Booking link button shows only when the plan says yes" RED
//   M2 SubNav: move Call list out of Sales -> "production's Sales menu" RED
//   M3 salesSignals quoteChip: gone_quiet tone "amber" -> "blue" -> "the chips" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  quoteChip, quietChip, signalIds, readDaysInput, bookingLinkWords, shortDate, SIGNAL_WORDS,
} from "../src/lib/salesSignals.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the chips: sent, opened (first opened), viewed again (count, last viewed), gone quiet", () => {
  assert.deepEqual(quoteChip({ state: "sent", words: "", sent_at: "2026-10-20T12:00:00Z" }), { label: "Sent", detail: "Sent Oct 20, not opened yet", tone: "slate" });
  assert.deepEqual(quoteChip({ state: "opened", words: "", first_viewed_at: "2026-10-21T12:00:00Z" }), { label: "Opened", detail: "First opened Oct 21", tone: "blue" });
  assert.deepEqual(quoteChip({ state: "viewed_again", words: "", view_count: 3, last_viewed_at: "2026-10-22T12:00:00Z" }), { label: "Viewed again", detail: "3 views, last Oct 22", tone: "blue" });
  assert.deepEqual(quoteChip({ state: "gone_quiet", words: "", quiet_days: 6, view_count: 1, last_viewed_at: "2026-10-17T12:00:00Z" }), { label: "Gone quiet", detail: "No view or reply in 6 days (1 view, last Oct 17)", tone: "amber" });
  assert.equal(quoteChip({ state: "accepted", words: "" })?.label, "Accepted");
  assert.equal(quoteChip(null), null);
  assert.equal(quietChip({ is_quiet: true, days: 9, last_activity_at: null, words: null }), "Quiet 9 days");
  assert.equal(quietChip({ is_quiet: true, days: 1, last_activity_at: null, words: null }), "Quiet 1 day");
  assert.equal(quietChip({ is_quiet: false, days: 3, last_activity_at: null, words: null }), null);
  assert.equal(shortDate("bad"), "");
});

test("one signals call per board; days 1-90; a booking link's line", () => {
  assert.equal(signalIds([{ id: 3 }, { id: 4 }, { id: 3 }]), "3,4");
  assert.equal(readDaysInput("5"), 5);
  assert.ok(typeof readDaysInput("0") === "object");
  assert.ok(typeof readDaysInput("91") === "object");
  const l = { id: 1, booking_page_id: "x", booking_title: "Estimate visit", booking_url: "u", person_email: "ada@x.test", sent_stage_id: null, booked_stage_id: null, sent_at: "2026-10-23T12:00:00Z", booked_at: null, created_at: "2026-10-23T12:00:00Z" };
  assert.equal(bookingLinkWords(l), "Estimate visit: sent Oct 23 to ada@x.test, not booked yet");
  assert.equal(bookingLinkWords({ ...l, booked_at: "2026-10-24T12:00:00Z" }), "Estimate visit: booked Oct 24");
});

test("the Deals page asks LUMEN for the signals and shows them on the card and in the list", () => {
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /get<SignalsAnswer>\(`\/api\/v1\/deals\/signals\?ids=\$\{ids\}`\)/);
  assert.match(page, /<DealSignalChips signal=\{signals\?\.data\?\.\[String\(d\.id\)\]\} dealId=\{d\.id\} \/>/);
  assert.match(page, /data-deals-list/);
  assert.match(page, /data-list-quote=\{d\.id\}/);
  assert.match(page, /data-list-quiet=\{d\.id\}/);
  assert.match(page, /<SalesSettingsCard api=\{\{ put \}\}/);
});

test("the Booking link button shows only when the plan says yes", () => {
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  // Wave 5 (28 Nov 2026): the card's ... menu shows Booking link only when the plan says yes.
  assert.match(page, /booking: !!signals\?\.features\?\.booking_links\?\.allowed/);
  assert.match(read("src/lib/dealCard.ts"), /a === "booking_link" \? gates\.booking/);
  assert.match(page, /case "booking_link": setBookingFor\(d\); break;/);
  const drawer = read("src/components/spark/sales/BookingLinkDrawer.tsx");
  assert.match(drawer, /api\.get<\{ data: \{ pages: BookingPage\[\] \} \}>\("\/api\/v1\/deals\/booking-pages"\)/);
  assert.match(drawer, /api\.post\(`\/api\/v1\/deals\/\$\{deal\.id\}\/booking-link`/);
  assert.match(drawer, /sent_stage_id: sentStage \? Number\(sentStage\) : null/);
  assert.match(drawer, /booked_stage_id: bookedStage \? Number\(bookedStage\) : null/);
});

test("plain words on screen: no 'tenant', American spelling", () => {
  const files = ["src/lib/salesSignals.ts", "src/components/spark/sales/BookingLinkDrawer.tsx", "src/components/spark/sales/DealSignalChips.tsx", "src/components/spark/sales/SalesSettingsCard.tsx"];
  for (const f of files) {
    const words = read(f).split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.doesNotMatch(words, /\btenant/i, f);
    assert.doesNotMatch(words, /\b(colour|organis|centre|cancelled)/i, f);
  }
  assert.equal(SIGNAL_WORDS.bookingButton, "Booking link");
});

test("the Sales & Leads menu (approved 2 Nov 2026): Leads and Sales sections; Call list and Conversations in Outreach", () => {
  const groups = readMenus().spark.groups;
  const keys = (g) => g.items.filter((i) => !i.merged).map((i) => i.key);
  const labels = (g) => g.items.filter((i) => !i.merged).map((i) => i.label);
  const leads = groups.find((g) => g.label === "Leads");
  const sales = groups.find((g) => g.label === "Sales");
  assert.ok(leads && sales, "two sections");
  assert.equal(groups.some((g) => g.label === "Sales & Leads"), false, "not one merged section");
  assert.deepEqual(labels(leads), ["Lead Inbox", "Find leads", "Lead sources"]);
  assert.deepEqual(keys(leads), ["spark_lead_inbox", "spark_leadgen_new", "spark_lead_sources"]);
  // Property Maps after Proposals (Brandon approved the mockup, 3 Nov 2026).
  assert.deepEqual(labels(sales), ["Deals", "Pipelines", "Proposals", "Property Maps"]);
  assert.deepEqual(keys(sales), ["spark_deals", "spark_pipelines", "spark_sales_quote_tracking", "spark_sales_property_measure"]);
  const names = groups.map((g) => g.label);
  assert.equal(names.indexOf("Sales"), names.indexOf("Leads") + 1, "Sales right under Leads");
  const outreach = groups.find((g) => g.label === "Outreach");
  assert.deepEqual(keys(outreach).slice(-2), ["spark_call_list", "spark_conversations"], "Call list and Conversations moved up to Outreach");
  assert.equal(groups.flatMap((g) => g.items).some((i) => /forecast|sequence/i.test(i.label)), false, "no Forecast or Sequences menu item");
});
