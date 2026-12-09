// Codex phone r6 (9 Dec 2026): Search closes by a tap outside, picker options say when added, one New post line, plugin fallback names its snapshot, one-line Social Hub strip.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addedWords, optionText, pickerOptions } from "../src/arion/siteLabel.ts";
import { pluginFallbackWords, snapshotTime } from "../src/arion/pages/website/pluginFallbackWords.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 Search on a phone: a 70% sheet with the dimmed page under it, so a tap outside closes it (as Escape and the X do)", () => {
  const g = src("src/components/GlobalSearch.tsx");
  assert.match(g, /phoneSheetHeight="70dvh"/);
  const m = src("src/components/IadmModal.tsx");
  assert.match(m, /height: phoneSheetHeight \?\? "100dvh"/);
  assert.match(m, /sheet && phoneSheetHeight \? "items-start" : "items-center"/);
  assert.match(m, /aria-label="Close"/);
  assert.match(m, /e\.key === "Escape"/);
  // every other window is still the full-screen sheet
  assert.equal((src("src/components/IadmModal.tsx").match(/phoneSheetHeight=/g) || []).length, 0);
});

const NOW = Date.parse("2026-12-09T12:00:00Z");
test("2 Site picker: each option says when the site was added and its domain", () => {
  assert.equal(addedWords("2026-12-08T10:00:00Z", NOW), "Added Dec 8");
  assert.equal(addedWords("2025-11-03T10:00:00Z", NOW), "Added Nov 3, 2025");
  assert.equal(addedWords(null, NOW), "");
  const sites = [
    { siteId: "A", siteName: "Test site two", primaryDomain: "two.example.com", wpUrl: null, createdAt: "2026-12-08T10:00:00Z" },
    { siteId: "B", primaryDomain: "one.example.com", wpUrl: null, createdAt: "2026-11-01T10:00:00Z" },
  ];
  const o = pickerOptions(sites, "B", "B", "");
  const a = o.find((x) => x.siteId === "A");
  assert.match(optionText(a), /Test site two · Added Dec \d+ · two\.example\.com/);
  assert.match(optionText(o.find((x) => x.siteId === "B")), /one\.example\.com \(main website\) · Added Nov 1$/);
  assert.match(src("src/arion/components/ArionPageHeader.tsx"), /\{optionText\(o\)\}/);
});

test("3 New post on a phone: one line, no contradicting sentences", () => {
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /PHONE_POST_WORDS = "On a phone: write the title and text and save a draft with the standard post layout. Finishing the layout on a computer is optional, or ask IDA."/);
  assert.doesNotMatch(s, /Heads up: writing a post by hand/);
  assert.doesNotMatch(s, /the layout is finished on a bigger screen/);
});

test("4 IA Plugin warning: says what is not live and the snapshot it shows from", () => {
  assert.equal(snapshotTime("2026-12-07T15:10:00"), "Dec 7, 3:10 PM");
  assert.match(pluginFallbackWords("2026-12-07T15:10:00"), /Showing a snapshot from Dec 7, 3:10 PM for the speed scores and the site health score/);
  assert.match(pluginFallbackWords(null), /no speed snapshot has been saved yet/);
  assert.match(src("src/arion/pages/website/WebsiteOverview.tsx"), /pluginFallbackWords\(latestPsi\?\.timestamp\)/);
});

test("5 Social Hub on a phone: the month strip is one line, the list starts under it", () => {
  const s = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(s, /flex items-center gap-1\.5 overflow-x-auto whitespace-nowrap" data-social-month-strip/);
  assert.doesNotMatch(s, /flex-wrap gap-2">\s*\{\(\[\s*\["scheduled"/);
  assert.ok(s.includes("{hubTabs}\n      {monthStrip}\n      {monthEmpty}"));
});
