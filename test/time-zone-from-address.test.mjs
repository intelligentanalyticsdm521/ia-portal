// The Time zone question on Settings -> Your business, and the workflow
// builder's line about its clock (13 Nov 2026; Brandon: "fix the time zone
// default too", "we want to sell this nation wide"). Both used to say a
// business with no zone ran on "the platform's default time zone (Central
// time)"; the servers now run it on its address's zone, and the screen says so.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { timeZoneHint, flowZoneWords, LAST_RESORT_TIME_ZONE } from "../src/lib/businessProfileForm.ts";

const denver = { zone: "America/Denver", words: "Mountain (America/Denver)", state: "CO" };

test("MUTATION guard: no zone saved, a Denver address: the line says Mountain, from your address (not Central)", () => {
  const line = timeZoneHint("", denver);
  assert.equal(line, "Time zone: Mountain (America/Denver), from your address, until you pick one.");
  assert.doesNotMatch(line, /Central/);
});

test("saved and the same as the address's: from your address, with the way to change it", () => {
  assert.equal(timeZoneHint("America/Denver", denver), "Time zone: Mountain (America/Denver), from your address. Pick another if your business keeps a different clock.");
});

test("a zone the owner picked that is not the address's: no line (the select says it)", () => {
  assert.equal(timeZoneHint("America/New_York", denver), "");
});

test("no zone and no address: the NAMED last resort, and how to leave it", () => {
  const line = timeZoneHint("", null);
  assert.match(line, /last-resort default, Central \(America\/Chicago\)/);
  assert.match(line, /add your address on Business Profile/);
  assert.equal(LAST_RESORT_TIME_ZONE, "America/Chicago");
});

test("the workflow builder says the same", () => {
  assert.equal(flowZoneWords("America/New_York", denver), "Times are in your business time zone, America/New_York.");
  assert.equal(flowZoneWords(null, denver), "Times are in Mountain (America/Denver), from your business address. Set yours in Settings, Your business.");
  assert.match(flowZoneWords(null, null), /last-resort default, Central \(America\/Chicago\)/);
});

test("the pages use the words, and no page says 'the platform's default (Central time)' any more", () => {
  const page = fs.readFileSync(new URL("../src/pages/settings/YourBusinessPage.tsx", import.meta.url), "utf8");
  assert.match(page, /hint=\{timeZoneHint\(draft\.timeZone, data\?\.timeZoneFromAddress\) \|\| undefined\}/);
  const builder = fs.readFileSync(new URL("../src/components/flows/FlowBuilderModal.tsx", import.meta.url), "utf8");
  assert.match(builder, /const zoneWords = flowZoneWords\(timeZone, addressZone\);/);
  for (const src of [page, builder]) assert.doesNotMatch(src, /platform's default (time zone )?\(Central time\)/);
});
