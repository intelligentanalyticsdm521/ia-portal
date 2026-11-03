// salesBookingPage.ts — the words and checks for Deals > Sales settings > Your
// sales booking page (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, piece 9). PURE;
// test/sales-leads-menu.test.mjs executes it. Weekly hours are OLIVER's
// booking-page windows: { day_of_week 0 Sunday to 6 Saturday, "09:00", "17:00" }.
import type { AvailabilityWindow } from "./salesApi";

export const DAY_NAMES = Object.freeze(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
export const LENGTHS: readonly number[] = Object.freeze([15, 30, 45, 60, 90]);

/** Monday to Friday, 9:00 to 5:00: the hours a new page starts with. PURE. */
export function defaultHours(): AvailabilityWindow[] {
  return [1, 2, 3, 4, 5].map((d) => ({ day_of_week: d, start_time: "09:00", end_time: "17:00" }));
}

/** What stops a save, in a sentence, or null. PURE. */
export function hoursProblem(title: string, hours: AvailabilityWindow[]): string | null {
  if (!String(title || "").trim()) return "Give the page a title, for example Book a visit.";
  if (!hours.length) return "Pick at least one day it can be booked.";
  const bad = hours.find((h) => !(h.start_time < h.end_time));
  if (bad) return `${DAY_NAMES[bad.day_of_week]}: the end time must be after the start time.`;
  return null;
}

export const BOOKING_PAGE_WORDS = Object.freeze({
  title: "Your sales booking page",
  help: "Every SPARK Sales plan includes one booking page of its own, separate from your OLIVER booking pages. A deal card's Booking link sends it, and when they book through it the deal moves.",
  on: "On",
  loading: "Loading your sales booking page...",
  titleLabel: "Title",
  titlePlaceholder: "Book a visit",
  lengthLabel: "Length",
  minutes: (m: number) => (m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`),
  hoursLabel: "Weekly hours (when it can be booked)",
  closed: "Not bookable",
  introLabel: "Intro (shown above the times)",
  introPlaceholder: "Pick a time and we'll come walk the property with you.",
  linkLabel: "Your link:",
  copy: "Copy the link",
  copied: "The link is copied.",
  save: "Save",
  saved: "Saved.",
});
