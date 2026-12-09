// test/agent-writing-1209.test.mjs - one brand verdict per draft, said once (9 Dec 2026, Codex r7 needs-you-review).
// The draft's page said "Off brand (0.17)" and, under it, "Sounds like your approved posts; nothing left to fix" (the
// reasons shown were filtered to the network tab, the verdict is the worst network's); the list said "On brand because:
// 1 hashtag; you use 0". whyWords is the one place the words under a verdict are made, for the list and the page.
// MUTATION-CHECKED: whyWords put back to joining every reason / the panel's old network filter -> these go red.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as H from "../src/lib/handoffBatches.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("Off brand never says what the draft does right, and never says nothing is left to fix", () => {
  const w = H.whyWords("off", [{ words: "Sounds like your approved posts", down: false }], { nets: 2 });
  assert.ok(!/approved posts|nothing left to fix/i.test(w.lead), w.lead);
  assert.match(w.lead, /no single thing stands out/);
  const none = H.whyWords("off", [], { nets: 1 });
  assert.match(none.lead, /Lower than your usual posts overall/);
});

test("Off brand says every network's reasons (the verdict is the worst network's), each with its network", () => {
  const w = H.whyWords("off", [{ words: "5 hashtags; you use 0", network: "instagram", down: true }], { nets: 2 });
  assert.equal(w.lead, "Instagram: 5 hashtags; you use 0");
  assert.equal(w.small, null);
});

test("On brand says what it does right; a hashtag difference is a small difference, not a flag", () => {
  const w = H.whyWords("on", [{ words: "1 hashtag; you use 0", down: true }, { words: "Sounds like your approved posts", down: false }], { nets: 1 });
  assert.equal(w.lead, "Sounds like your approved posts");
  assert.match(w.small || "", /^Small differences, not a flag on the verdict: 1 hashtag; you use 0\.$/);
  const plain = H.whyWords("on", [{ words: "1 hashtag; you use 0", down: true }], { nets: 1 });
  assert.equal(plain.lead, "Nothing stands out from your usual posts.");
});

test("a check that does not mark its reasons: all of them are the band's reasons", () => {
  assert.equal(H.whyWords("drift", [{ words: "612 characters; your LinkedIn posts run about 300" }], { nets: 1 }).lead, "612 characters; your LinkedIn posts run about 300");
  assert.equal(H.whyWords("on", [{ words: "Short, like your posts" }], { nets: 1 }).small, null);
});

test("the list row reads the detailed reasons the server sends", () => {
  const row = H.readRow({ itemId: "i", score: 0.91, band: "on", reasons: ["1 hashtag; you use 0"], reasonDetail: [{ key: "hashtags", words: "1 hashtag; you use 0", down: true }] });
  assert.equal(row.reasonDetail?.[0].down, true);
});

test("the panel and the list both use whyWords; neither keeps its own 'nothing left to fix' or per-tab filter", () => {
  const panel = read("src/components/myBrand/HandoffDraftPanel.tsx");
  const list = read("src/components/myBrand/HandoffDraftsList.tsx");
  assert.match(panel, /whyWords\(d\.band, d\.reasons/);
  assert.doesNotMatch(panel, /Sounds like your approved posts; nothing left to fix/);
  assert.doesNotMatch(panel, /r\.network === net/);
  assert.match(list, /whyWords\(row\.band/);
});

test("the owner's mark is named as theirs, apart from IDA's verdict", () => {
  assert.match(read("src/components/myBrand/HandoffDraftPanel.tsx"), /Your mark \(IDA learns from it\)/);
});
