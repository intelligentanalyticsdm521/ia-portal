// test/stripe-not-connected-1211.test.mjs
//
// D-OLIVER-STRIPE-PLATFORM-FALLBACK (11 Dec 2026, Brandon: GUARD ON). oliver-api answers
// 412 { error: "stripe_not_connected", message, settings_path } when a business with no Stripe
// account of its own tries to take a card payment. The Portal shows the server's sentence with a
// link to Settings > Connected Accounts, never "OLIVER API 412: {...}" and never the old wrong path
// ("Settings → Payments").
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/stripe-not-connected-1211.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  stripeNotConnectedFromText, isStripeNotConnected, STRIPE_CONNECT_PATH, STRIPE_NOT_CONNECTED_SENTENCE,
} from "../src/lib/stripeNotConnected.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const SENTENCE = "Connect your Stripe account in Settings > Connected Accounts to take card payments.";
const body412 = JSON.stringify({ error: "stripe_not_connected", message: SENTENCE, settings_path: "/app/settings/integrations" });

test("a 412 stripe_not_connected becomes an error whose message IS the server's sentence", () => {
  const e = stripeNotConnectedFromText(body412, 412);
  assert.ok(e);
  assert.equal(e.message, SENTENCE);
  assert.equal(e.status, 412);
  assert.equal(e.code, "stripe_not_connected");
  assert.equal(e.settingsPath, "/app/settings/integrations");
  assert.equal(isStripeNotConnected(e), true);
  assert.doesNotMatch(e.message, /OLIVER API|412|\{/);
});

test("anything else is not read as it: another 412, another status, not JSON", () => {
  assert.equal(stripeNotConnectedFromText(JSON.stringify({ error: "stripe_charges_disabled", message: "x" }), 412), null);
  assert.equal(stripeNotConnectedFromText(body412, 400), null);
  assert.equal(stripeNotConnectedFromText("not json", 412), null);
  assert.equal(isStripeNotConnected(new Error("OLIVER API 500: boom")), false);
});

test("no sentence or a foreign settings path from the server: the Portal's own words and page", () => {
  const e = stripeNotConnectedFromText(JSON.stringify({ error: "stripe_not_connected", settings_path: "https://evil.example/x" }), 412);
  assert.equal(e.message, STRIPE_NOT_CONNECTED_SENTENCE);
  assert.equal(e.settingsPath, STRIPE_CONNECT_PATH);
  assert.equal(STRIPE_CONNECT_PATH, "/app/settings/integrations", "where OLIVER's Connect Stripe card is (ConnectedAccountsTab)");
});

test("oliverFetch throws it, so every screen that prints err.message prints the sentence", () => {
  const src = read("src/lib/oliverApi.ts");
  assert.match(src, /const noStripe = stripeNotConnectedFromText\(text, res\.status\);\n\s+if \(noStripe\) throw noStripe;/);
  assert.ok(src.indexOf("stripeNotConnectedFromText(text") < src.indexOf("const apiErr = new Error(`OLIVER API"), "before the raw OLIVER API error");
});

test("the screens: invoice Send (single + bulk), Charge now and Send payment link show the sentence with the link", () => {
  const inv = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.doesNotMatch(inv, /Settings → Payments/, "the old, wrong place");
  assert.match(inv, /if \(isStripeNotConnected\(e\)\) \{\n\s+setNoStripe\(e\);/);
  assert.match(inv, /\{noStripe && <div className="mb-4"><StripeNotConnectedNotice message=\{noStripe\.message\} settingsPath=\{noStripe\.settingsPath\} \/><\/div>\}/);
  assert.match(inv, /catch \(e\) \{ failed\+\+; if \(isStripeNotConnected\(e\)\) noStripe = e; \}/);
  assert.match(inv, /bulkResult\.noStripe && \(/);

  const cm = read("src/components/oliver/customer/CustomerModal.tsx");
  assert.equal((cm.match(/setNoStripe\(e\)/g) || []).length, 2, "Charge now and Send payment link");
  assert.match(cm, /<StripeNotConnectedNotice message=\{noStripe\.message\} settingsPath=\{noStripe\.settingsPath\} compact \/>/);

  const form = read("src/pages/oliver/InvoiceCreateForm.tsx");
  assert.match(form, /if \(isStripeNotConnected\(e\)\) \{\n\s+setError\(e\.message\);/);
  assert.doesNotMatch(form, /Organization Settings → Connected Accounts → Stripe/);

  const notice = read("src/components/oliver/StripeNotConnectedNotice.tsx");
  assert.match(notice, /Open Connected Accounts/);
  assert.doesNotMatch(notice + SENTENCE, /—|–|tenant/);
});
