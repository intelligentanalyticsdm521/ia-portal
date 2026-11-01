// 1 Nov 2026 click pass (Settings > SPARK > Senders): a step's fallback list
// '[data-tour="sending-domain-ok"], [data-tour="sending-domain-card"]' lit the
// whole card, because querySelector answers in page order and the card holds
// the button. The tour runners try each selector in the order written; the
// Reply-to stop, which had no target ("isn't visible on your screen"), points
// at Your sending addresses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitSelectorList, findTourTarget } from "../src/lib/tourTarget.ts";

test("a selector list splits on its top-level commas only", () => {
  assert.deepEqual(splitSelectorList('[data-tour="a"], [data-tour="b,c"], div:is(.x, .y)'), ['[data-tour="a"]', '[data-tour="b,c"]', "div:is(.x, .y)"]);
});

test("the first selector in the order written wins, even when a later one comes first in the page", () => {
  const card = { id: "card" }, ok = { id: "ok" };
  const root = { querySelector: (s) => (s === '[data-tour="ok"]' ? ok : s === '[data-tour="card"]' ? card : null) };
  assert.equal(findTourTarget('[data-tour="ok"], [data-tour="card"]', root), ok);
  assert.equal(findTourTarget('[data-tour="missing"], [data-tour="card"]', root), card);
  assert.equal(findTourTarget('[data-tour="missing"]', root), null);
});

test("both runners find targets through findTourTarget, never a bare querySelector", () => {
  for (const f of ["../src/components/GuidedTour.tsx", "../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.doesNotMatch(src, /document\.querySelector\(step\.targetSelector\)/, f);
    assert.match(src, /findTourTarget\(step\.targetSelector\)/, f);
  }
});

test("the Reply-to stop on Senders points at Your sending addresses, which carries the hook", () => {
  const pages = readFileSync(new URL("../src/journeys/content/sparkPages.ts", import.meta.url), "utf8");
  const i = pages.indexOf('title: "Reply-to is the one people forget"');
  assert.match(pages.slice(i, i + 600), /targetSelector: '\[data-tour="sender-list"\]'/);
  const page = readFileSync(new URL("../src/pages/spark/SparkSenderDomainsPage.tsx", import.meta.url), "utf8");
  assert.match(page, /data-tour="sender-list"/);
});
