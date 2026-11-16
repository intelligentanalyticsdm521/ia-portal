// "Add bookings to my calendar" on the OLIVER Booking > Calendar sync card
// (board 96E72404 / F8827D5E, 16 Nov 2026). One switch per connected row, OFF
// by default; turning it on over a read-only grant sends the owner to consent
// for the write permission. oliver-api: PUT /booking/calendar/:provider/write.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/calendar-write-switch.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  toRows, writeSwitchState, writeOutcomeMessage,
} from "../src/lib/calendarConnections.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const CARD = readFileSync(path.join(SRC, "pages", "oliver", "CalendarSyncCard.tsx"), "utf8");

const row = (over = {}) => ({
  provider: "google", provider_label: "Google Calendar", account_email: "o@x.com",
  status: "connected", last_refreshed_at: null, last_refresh_error: null, calendars: [],
  is_configured: true, ...over,
});

test("the switch is OFF unless the API says on; on without permission is not 'on'", () => {
  assert.equal(writeSwitchState(row()), "off", "an older API with no field reads as off");
  assert.equal(writeSwitchState(row({ write_bookings: false, write_permission: true })), "off");
  assert.equal(writeSwitchState(row({ write_bookings: true, write_permission: true })), "on");
  assert.equal(writeSwitchState(row({ write_bookings: true, write_permission: false })), "needs_permission");
});

test("toRows keeps the switch fields from the API", () => {
  const rows = toRows({ connections: [row({ write_bookings: true, write_permission: true, last_calendar_note: "n" })] });
  const g = rows.find((r) => r.provider === "google");
  assert.equal(g.write_bookings, true);
  assert.equal(g.last_calendar_note, "n");
});

test("coming back from consent: on, or a plain sentence that it is still off", () => {
  assert.deepEqual(writeOutcomeMessage("on", "Google Calendar"),
    { kind: "notice", text: "Bookings and jobs will now be added to Google Calendar." });
  const missing = writeOutcomeMessage("missing", "Microsoft 365");
  assert.equal(missing.kind, "error");
  assert.match(missing.text, /still off/);
  assert.equal(writeOutcomeMessage(null, "x"), null);
});

test("the card has the switch, calls the API route, and strips ?write after showing it", () => {
  assert.match(CARD, /Add bookings to my calendar<\/span>/);
  assert.match(CARD, /`\/booking\/calendar\/\$\{provider\}\/write`/);
  assert.match(CARD, /needs_permission && r\.auth_url/, "a read-only grant goes to consent, it is not switched on");
  assert.ok(CARD.includes('params.delete("write")'));
  assert.match(CARD, /data-tour="oliver-booking-calendar-sync"/, "the Tour stop needs its anchor");
  assert.match(CARD, /data-tour="oliver-booking-calendar-write"/);
});

test("needs permission: a click asks for it rather than switching it off", () => {
  assert.match(CARD, /setWrite\(row\.provider, ws === "needs_permission" \? true : !on\)/);
});

test("the switch's words: no dashes, no 'tenant', no 'credits', no AI vendor names", () => {
  const start = CARD.indexOf("Add bookings to my calendar: OFF by default");
  const block = CARD.slice(start, CARD.indexOf("The one-time Google console step", start));
  const visible = block.split("\n").filter((l) => !/^\s*(\/\/|\*|\{\/\*)/.test(l.trim())).join("\n");
  assert.doesNotMatch(visible, /[–—]/);
  assert.doesNotMatch(visible, /\btenant\b|\bcredits\b|Claude|Anthropic|OpenAI/i);
  for (const msg of [writeOutcomeMessage("on", "X").text, writeOutcomeMessage("missing", "X").text]) {
    assert.doesNotMatch(msg, /[–—]/);
  }
});
