// test/booking-link-pro.test.mjs — the public booking link is Pro and up
// (Brandon, 3 Nov 2026): "Bookings through the portal work as they do now ...
// if they want a booking link that's included in the upgrade for Pro+".
//
// The catalog key is oliver_booking_link (platform-api migration 113). On a
// plan without it the Booking screen keeps its pages (the customer portal's
// "Book a visit" books them) but offers no link, website button, embed code,
// QR or share, and says why; the Portals hub and the domains page follow.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const page = read("src/pages/oliver/OliverBookingPage.tsx");

test("the Booking screen asks the catalog about the public link", () => {
  assert.match(page, /export const BOOKING_LINK_FEATURE = "oliver_booking_link";/);
  assert.match(page, /const linkLocked = gate\.locked\(BOOKING_LINK_FEATURE\);/);
  assert.match(page, /const linkNeeds = gate\.needs\(BOOKING_LINK_FEATURE\);/);
});

test("the note names the portal and the plan that adds the link, in the catalog's words", () => {
  assert.match(page, /Customers book these pages from your customer portal, and you confirm each booking\. A public booking link for your website, with its button, embed code and QR code, comes with \$\{needs\}\./);
  assert.equal((page.match(/data-booking-link-locked/g) || []).length, 2, "the library and the editor each say it");
});

test("without the link: no URL, Copy link or Open on a card; the editor's link block is replaced", () => {
  assert.match(page, /\{page\.url && !linkLocked && \(/);
  assert.match(page, /\{!linkLocked && \(\s*<button type="button" className=\{btn\} onClick=\{onCopy\}/);
  assert.match(page, /\{page\.url && !linkLocked \? \(/);
  assert.match(page, /\{linkLocked \? \(\s*<div data-booking-link-locked/);
  assert.match(page, /\{businessLink && !linkLocked && \(/);
});

test("the Portals hub drops the booking row and the domains page asks the link key", () => {
  const links = read("src/components/oliver/AppLinksCard.tsx");
  assert.match(links, /APPS\.filter\(\(a\) => a\.kind !== "booking" \|\| !gate\.locked\("oliver_booking_link"\)\)/);
  const domains = read("src/pages/oliver/OliverPortalDomainsPage.tsx");
  assert.match(domains, /booking: +\{ label: "Booking",[^\n]*featureKey: "oliver_booking_link"/);
});

// 10 Nov 2026 (SCOPE_OLIVER_CATALOG_2026-11-10): booking pages (the public link) are an add-on on
// Payments and Standard and included from Pro.
test("the tour and the how-to say Standard books from the portal, and Pro or the add-on adds the link", () => {
  const tour = read("src/journeys/content/oliverPages.ts");
  assert.match(tour, /On Standard, customers book from your customer portal and you confirm each one\. Pro and up, or the booking pages add-on on Payments and Standard, adds the public link/);
  const howto = read("src/help/howto/booking-customer-portal.ts");
  assert.match(howto, /Booking pages come with Pro and Business\. On Payments and Standard they are an add-on\. On Standard without the add-on, customers book your page from the customer portal \(Book a visit\), and you confirm each booking\./);
});

test("the new on-screen words have no em dash", () => {
  for (const s of [
    "Customers book these pages from your customer portal",
    "Published. Customers can book this page from your customer portal.",
    "Customers book this page from your customer portal.",
  ]) {
    const i = page.indexOf(s);
    assert.ok(i >= 0, s);
    assert.doesNotMatch(page.slice(i, page.indexOf("\n", i)), /—/);
  }
});
