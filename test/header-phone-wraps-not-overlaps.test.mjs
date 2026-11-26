// test/header-phone-wraps-not-overlaps.test.mjs - pre-walk 26 Nov 2026: at 390 px the header's right side
// (search, AI usage, business pill, account) was wider than the room, so the business pill was squeezed to
// nothing and the account menu ran off the screen. On a phone the header is two rows: logo, search, account
// on top; AI usage and the business pill below. Nothing overlaps (one row if it fits, else one column).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync("src/styles/index.css", "utf8").replace(/\r\n/g, "\n");
const bar = readFileSync("src/components/HeaderBar.tsx", "utf8");
const phone = css.slice(css.indexOf("The header is a slim strip on a phone"));

test("the header bar names its right cluster and wraps the account menu", () => {
  assert.match(bar, /iadm-header-right/);
  assert.match(bar, /iadm-header-account/);
});
test("on a phone the header wraps and the business pill takes the second row", () => {
  assert.match(phone, /\.iadm-header-inner\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(phone, /\.iadm-header-right\s*\{[^}]*display:\s*contents/);
  assert.match(phone, /\.iadm-header-right\s*>\s*\*\s*\{[^}]*order:\s*3/);
  assert.match(phone, /\.iadm-header-account\s*\{[^}]*order:\s*2/);
});
test("the business pill takes the rest of the second row and truncates inside it", () => {
  assert.equal((bar.match(/iadm-header-pill/g) || []).length, 2);
  assert.match(phone, /\.iadm-header-right\s*>\s*\.iadm-header-pill\s*\{[^}]*flex:\s*1 1 0/);
  assert.match(phone, /text-overflow:\s*ellipsis/);
});
