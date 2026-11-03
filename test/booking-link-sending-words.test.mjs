// test/booking-link-sending-words.test.mjs — the deal card's Booking link says
// Sending… while it sends (3 Nov 2026: the send took 16 seconds on production
// with a grey button and no words). Mutation check: put the button back to
// SIGNAL_WORDS.send alone and this goes red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src", p), "utf8");

test("Send it reads Sending… while busy", () => {
  assert.match(read("lib/salesSignals.ts"), /sending: "Sending…"/);
  assert.match(read("components/spark/sales/BookingLinkDrawer.tsx"), /\{busy \? SIGNAL_WORDS\.sending : SIGNAL_WORDS\.send\}/);
});
