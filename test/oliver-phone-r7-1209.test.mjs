// Codex OLIVER phone r12 (9 Dec 2026): booked chip prompt, Who to chase from Home, quotes waiting one tap from Home.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const pr = await import("../src/lib/oliver/phoneRows.ts").catch(() => ({}));

test("1. a booked time asks inline: who has it, Book anyway at <time>? Yes, closest open", () => {
  assert.equal(typeof pr.bookedPromptLine, "function");
  assert.equal(pr.bookedPromptLine("10:00 AM", "Kim lawn weekly"), "10:00 AM is booked (Kim lawn weekly). Book anyway at 10:00 AM?");
  assert.equal(pr.bookedPromptLine("10:00 AM", null), "10:00 AM is booked. Book anyway at 10:00 AM?");
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /data-slot-picker-book-anyway-yes/);
  assert.match(sp, /overridden: true/);
  assert.match(sp, /bookedPromptLine\(/);
  assert.match(sp, /Closest open:/);
});

test("1b. phone times are a 4-per-row grid", () => {
  const sp = rd("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /grid grid-cols-4 gap-1\.5 pb-1/);
});

test("2. Customers owe you opens Who to chase; the paid list shows every row up to 10", () => {
  const home = rd("src/pages/command/CommandDashboard.tsx");
  assert.match(home, /label="Customers owe you"[^\n]*href="\/app\/services\/oliver_invoices\?view=chase"/);
  assert.equal(typeof pr.paidRowCap, "function");
  assert.equal(pr.paidRowCap(8), 10);
  assert.equal(pr.PHONE_PAID_ALL_UP_TO, 10);
  const cm = rd("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(cm, /paidRowCap\(g\.paid\.length\)/);
});

test("3. Home phone has a Quotes waiting for answer link; Quotes opens on that filter", () => {
  assert.equal(typeof pr.homeQuotesWaitingLabel, "function");
  assert.equal(pr.homeQuotesWaitingLabel(null), "Quotes waiting for answer");
  const home = rd("src/pages/command/CommandDashboard.tsx");
  assert.match(home, /key: "quotes"[^\n]*oliver_quotes\?status=waiting/);
  const q = rd("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(q, /linkParams\.get\("status"\)/);
});
