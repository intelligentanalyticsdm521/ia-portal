// test/addon-banner-phone-wraps.test.mjs - D-ADDON-BANNER-WORDS-SQUEEZED-ON-PHONE (27 Nov 2026 re-click of the
// fourth pre-walk pass): at 375 wide Digital Presence > SEO > Site Audit showed "SEO Tools: Add-on not active"
// with its words in a 141 px column beside the price and Activate button (the fourth pass fixed the agency card,
// a different component). Fix: on a phone the banner wraps and its words ask for 200 px, so the price and button
// drop under them. Rules sit inside max-width: 640px, so 1366 is unchanged. jsdom draws no layout: this reads
// the real classes and CSS (same method as upsell-card-phone-wraps.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
const css = read("src/styles/index.css");
const phone = css.slice(css.indexOf("Phone width only (26 Nov 2026 pre-walk)"));
const phoneBlock = phone.slice(0, phone.indexOf("}\n}") + 3);

test("on a phone the add-on banner wraps and its words keep a readable width", () => {
  assert.match(phoneBlock, /@media \(max-width: 640px\)/);
  assert.match(phoneBlock, /\.arion-page \.addon-banner \{ flex-wrap: wrap; \}/);
  assert.match(phoneBlock, /\.arion-page \.addon-body \{ flex: 1 1 200px; min-width: 0; \}/);
  // Once the price and button sit under the words they line up on the left with them.
  assert.match(phoneBlock, /\.arion-page \.addon-right \{ text-align: left; \}/);
});
test("the computer layout is unchanged: one row", () => {
  // The base rules are top-level lines (no indent); the phone rules are indented inside the media block.
  assert.match(css, /\n\.arion-page \.addon-banner \{[^}]*display: flex; align-items: center; gap: 18px;/);
  assert.doesNotMatch(css, /\n\.arion-page \.addon-banner \{[^}]*flex-wrap/);
  assert.match(css, /\n\.arion-page \.addon-body \{ flex: 1; \}/);
  assert.equal((css.match(/\.addon-banner \{ flex-wrap: wrap; \}/g) || []).length, 1);
});
test("the banner still uses these classes", () => {
  const ui = read("src/arion/components/Ui.tsx");
  assert.match(ui, /className="addon-banner"/);
  assert.match(ui, /className="addon-body"/);
});
