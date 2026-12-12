// s4-phone-tours-1129.test.mjs - Gate B for the 29 Nov 2026 phone changes: the Call list's one Filters button and
// Lead sources' three parts behind one row of buttons. Tour (onPage) and Self Guided (doIt) stops land on what a
// phone draws, and the words are true at both widths and fit the 60-word card.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/s4-phone-tours-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";
import { tourCardWords } from "../src/lib/tourWords.ts";
import { splitSelectorList } from "../src/lib/tourTarget.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const callList = SPARK_PAGES.spark_call_list;
const sources = SPARK_PAGES.spark_lead_sources;

test("Call list Tour and Self Guided: the Filters button is lit first (a phone folds the panel away), the panel on a computer", () => {
  const tour = callList.onPage.find((s) => s.title === "Filters and Sort by");
  const doit = callList.doIt.find((s) => s.title === "Narrow the list");
  for (const s of [tour, doit]) {
    assert.deepEqual(splitSelectorList(s.targetSelector), ["[data-call-filters-button]", "[data-call-filters]"]);
    assert.match(s.body, /Filters/);
    assert.match(s.body, /phone/);
  }
  const page = read("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /data-call-filters-button/);
  assert.match(page, /data-call-filters>/);
});

test("Lead sources Tour and Self Guided: a stop names the three parts and lights the row of part buttons on a phone", () => {
  const tour = sources.onPage[0];
  const doit = sources.doIt[0];
  assert.match(tour.title, /Three parts/);
  for (const s of [tour, doit]) {
    assert.deepEqual(splitSelectorList(s.targetSelector), ["[data-lead-sources-panes]", ".spark-page"]);
    for (const w of ["Website chat", "Texts & calls", "Platforms you connect"]) assert.ok(s === doit || tour.body.includes(w), `${s.title}: ${w}`);
    assert.match(s.body, /phone/);
  }
  assert.match(read("src/pages/spark/SparkLeadSourcesPage.tsx"), /data-lead-sources-panes/);
  assert.match(doit.body, /Leave Website chat selected/, "the later steps need the Website chat part open");
});

test("the new and changed stops fit a Tour card whole (60 words)", () => {
  for (const s of [callList.onPage.find((x) => x.title === "Filters and Sort by"), callList.doIt.find((x) => x.title === "Narrow the list"), sources.onPage[0], sources.doIt[0]]) {
    assert.equal(tourCardWords(s.body), s.body, `${s.title}: the whole body shows on the card`);
    assert.ok(s.body.split(/\s+/).length <= 60, `${s.title}: 60 words or fewer`);
  }
});

test("the How To already teaches both phone layouts (Filters button, three part buttons)", () => {
  assert.match(read("src/help/howto/set-up-lead-gen.ts"), /On a phone the filters are folded behind one Filters button/);
  assert.match(read("src/help/howto/first-lead-run.ts"), /On a phone the page has three buttons at the top, Website chat, Texts & calls and Platforms you connect/);
});
