// test/upsell-card-phone-wraps.test.mjs - D-AGENCY-CARD-WORDS-SQUEEZED-ON-PHONE (page-by-page pre-walk,
// fourth pass, 27 Nov 2026): at 390 wide the dark agency card under Digital Presence > SEO > Search
// Performance (also Site Audit > Indexing, AI Search > Bing Copilot, Hosting > Backups) kept its button on
// one line ("Talk to Cardinal Digital Agency ->") and squeezed the words into a column about 90 px wide:
// "Low CTR / hurts your / traffic. / Cardinal / Digital / Agency's ...".
// Fix: on a phone the card wraps, and the words ask for 200 px, so the button drops under them. The rules are
// inside max-width: 640px, so 1366 is unchanged. jsdom draws no layout: this reads the real classes and CSS
// (same method as website-phone-tables-and-dns-row.test.mjs).
// MUTATION-TESTED: the flex-wrap rule removed -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
const css = read("src/styles/index.css");
const phone = css.slice(css.indexOf("Phone width only (26 Nov 2026 pre-walk)"));
const phoneBlock = phone.slice(0, phone.indexOf("}\n}") + 3);

test("on a phone the agency card wraps and its words keep a readable width", () => {
  assert.match(phoneBlock, /@media \(max-width: 640px\)/);
  assert.match(phoneBlock, /\.arion-page \.upsell-card \{ flex-wrap: wrap; \}/);
  assert.match(phoneBlock, /\.arion-page \.upsell-body \{ flex: 1 1 200px; min-width: 0; \}/);
});
test("the computer layout is unchanged: one row, the button on one line", () => {
  const outside = css.replace(/@media[^{]*\{[\s\S]*?\n\}\n/g, "");
  assert.match(outside, /\.arion-page \.upsell-card \{[^}]*display: flex; align-items: center; gap: 12px; \}/);
  assert.doesNotMatch(outside, /\.arion-page \.upsell-card \{[^}]*flex-wrap/);
  assert.match(outside, /\.arion-page \.upsell-btn \{[^}]*white-space: nowrap; flex-shrink: 0; \}/);
});
test("the card still uses these classes", () => {
  const ui = read("src/arion/components/Ui.tsx");
  assert.match(ui, /className="upsell-card"/);
  assert.match(ui, /className="upsell-body"/);
  assert.match(ui, /className="upsell-btn"/);
});
