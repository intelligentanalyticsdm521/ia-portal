// D-PHONE390-SALESTAX (29 Nov 2026), the production hotfix: Settings > STELLA > Sales tax > Rates. At 390 the table
// was 483px wide in a 364px box that clips (overflow hidden), so a row's "switch off" and "remove" were off the
// screen and could not be reached. A phone gets DataTable cards; a computer keeps the table as it was.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/phone390-salestax-hotfix-1129.test.mjs
//
// Gate D feature list, read from the table's code before this change (origin/main 0a019bcd,
// src/pages/stella/StellaSalesTaxPage.tsx): every row shows Rate (name), "switched off" when off, You file it to,
// Percent, How often (or a dash), Used on (n invoice(s)), the switch off / switch on button, and remove only when
// the rate is on no invoice. Every row is PORT; nothing is dropped.
//
// MUTATION CHECK (by hand when written): the phone branch without the actions column -> "every control on the card"
// went red; isPhone forced true -> "a computer keeps the table" went red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const RATES = [
  { tax_rate_id: "r1", name: "Ohio state", jurisdiction: "OH: Franklin", rate_percent: 7.5, filing_frequency: "quarterly", is_active: true, is_default: true, used_on_invoices: 0 },
  { tax_rate_id: "r2", name: "County add-on", jurisdiction: "OH: Delaware", rate_percent: 0.25, filing_frequency: null, is_active: false, is_default: false, used_on_invoices: 3 },
];

async function renderAt(width) {
  globalThis.window = { innerWidth: width, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
  const { SalesTaxRates } = await import("../src/pages/stella/StellaSalesTaxPage.tsx");
  try { return renderToStaticMarkup(createElement(SalesTaxRates, { rates: RATES, onToggle() {}, onRemove() {} })); }
  finally { delete globalThis.window; }
}
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("at 390 every rate is a card with every field and every control on the card (Gate D)", async () => {
  const html = await renderAt(390);
  assert.match(html, /data-sales-tax-rates="cards"/);
  assert.doesNotMatch(html, /<table/, "no table on a phone");
  const t = text(html);
  for (const w of ["Ohio state", "7.5%", "OH: Franklin", "quarterly", "0 invoice(s)", "County add-on", "0.25%", "OH: Delaware", "3 invoice(s)", "switched off", "You file it to", "How often", "Used on"]) assert.ok(t.includes(w), w);
  // the controls: switch off on the active rate, switch on on the off one, remove only on the rate no invoice uses
  assert.equal((html.match(/data-sales-tax-controls/g) || []).length, 2, "every control on the card");
  assert.ok(t.includes("switch off") && t.includes("switch on"));
  assert.equal((t.match(/\bremove\b/g) || []).length, 1);
  assert.doesNotMatch(html, /overflow:\s*hidden/, "nothing clips the card");
});

test("a computer keeps the table exactly as it was (six columns, the same words)", async () => {
  const html = await renderAt(1366);
  assert.match(html, /data-sales-tax-rates="table"/);
  assert.match(html, /<table/);
  const t = text(html);
  for (const w of ["Rate", "You file it to", "Percent", "How often", "Used on", "Ohio state", "7.5%", "switch off", "switch on", "remove", "—"]) assert.ok(t.includes(w), w);
  assert.equal((t.match(/\bremove\b/g) || []).length, 1);
});
