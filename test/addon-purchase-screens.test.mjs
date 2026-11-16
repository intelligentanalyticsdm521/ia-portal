// test/addon-purchase-screens.test.mjs - Plan & Pricing > Add-ons and Plan & Pricing > SPARK "Past your
// plan", built to walks/MOCKUP_ADDON_PURCHASE_2026-11-10.html (item 3.8, 16 Nov 2026):
//   section 1  a card per product with each add-on's price and its one control
//   section 2  adding one: the price before anything is charged, then the purchase with those numbers
//   section 3  removing one
//   section 4  a notice when the plan now includes an add-on (nothing removed for the business)
//   section 5  usage past the plan, the bill's own lines
// The example business is the mockup's: OLIVER Pro, ARION Free, SPARK Standard. Prices come from the fake
// /addons/offers answer only (the catalog's numbers), never from the Portal.
//
// The components run in React (jsdom) with the API handed in (AddonsSectionView, SparkUsagePastPlanView).
//
// GATE D (WORK_PROCESS section 9): AddonsSection replaces OliverAddonsPanel (deleted). The old panel's
// features, listed from its code (git show review/1111:src/pages/oliver/OliverAddonsPanel.tsx):
//   P1 the #oliver-addons address and its scroll         port  (id="oliver-addons", the hash effect)
//   P2 loading, "could not be read" with Try again        port
//   P3 the legacy list (GET /addons/catalog) + Subscribe   port  (Earlier add-ons; empty since SMS-6)
//   P4 a legacy subscription: renews, usage this period    port
//   P5 Cancel at period end (POST /addons/cancel/:key)     port
//   P6 "No add-ons available yet" when the list is empty   port  (the product cards say what each add-on is)
// The parity test below fails while any port row is missing.
//
// Mutation-checked by hand (16 Nov 2026), each turned this file red, then was put back:
//   * productCards showing products the business does not have        -> A1
//   * the buy call sending a number the quote did not show (expected)  -> A3
//   * a refused purchase not showing the new quote                     -> A4
//   * usageTotal saying "Added to your next bill" in a dry run         -> U1
//   * AddonsSection without id="oliver-addons"                         -> D1
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/settings/plan-pricing", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

const offer = (key, o) => ({
  key, name: o.name, product: o.product, sale: o.sale || "flat", unit_words: o.unit_words || null, unlocks: o.unlocks || `${o.name} unlocks.`,
  family: o.family || null, rung: o.rung || null, shared_with: o.shared_with || null, price_cents: o.price_cents ?? null, units: o.units || 1,
  availability: o.availability || "live", buyable_tiers: o.buyable_tiers || ["lite", "standard", "pro", "business"], included_from: o.included_from || null,
  on_sale: o.on_sale !== false && !o.refused, held: o.held || null, ...(o.refused ? { refused: o.refused } : {}),
});
// The mockup's example: OLIVER Pro, ARION Free, SPARK Standard; the catalog's prices (feature_catalog.json).
const OFFERS = () => ({
  items: [
    offer("oliver_additional_seats", { name: "Extra user", product: "oliver", sale: "quantity", unit_words: "user", price_cents: 1500, held: { quantity: 2, unit_cents: 1200 }, unlocks: "One more person on your team can sign in to OLIVER." }),
    offer("oliver_booking_pages_addon", { name: "Booking pages", product: "oliver", price_cents: 1499, refused: { code: "included", message: "Booking pages is included in your OLIVER Pro plan." }, buyable_tiers: ["lite", "standard"], held: { quantity: 1, unit_cents: 1499 } }),
    offer("oliver_extra_storage", { name: "Extra storage (OLIVER)", product: "oliver", sale: "quantity", unit_words: "100 GB block", price_cents: 499 }),
    offer("arion_extra_storage", { name: "Extra storage (ARION)", product: "arion", sale: "quantity", unit_words: "100 GB block", price_cents: 499, refused: { code: "coming_soon", message: "Extra storage (ARION) is coming soon." } }),
    offer("arion_custom_domain_addon", { name: "Custom domain", product: "arion", price_cents: 999, shared_with: "spark_sending_domain_addon", unlocks: "Your own domain on your website with the badge removed, your first business mailbox, and your own sending domain in SPARK." }),
    offer("spark_sending_domain_addon", { name: "Own sending domain", product: "spark", price_cents: 999, shared_with: "arion_custom_domain_addon", refused: { code: "included", message: "x" } }),
    offer("arion_extra_mailbox", { name: "Extra mailbox", product: "arion", sale: "quantity", unit_words: "mailbox", price_cents: 500, refused: { code: "needs_domain", message: "A mailbox needs your own domain." } }),
    offer("spark_extra_sender", { name: "Extra sender", product: "spark", sale: "quantity", unit_words: "mailbox", price_cents: 500 }),
    offer("arion_extra_website", { name: "Extra website", product: "arion", sale: "quantity", unit_words: "website", price_cents: 2999, buyable_tiers: ["standard", "pro", "business"], refused: { code: "needs_tier", message: "Extra website comes with ARION Standard and up." } }),
    offer("arion_online_store", { name: "IDA Shop", product: "arion", price_cents: 999, refused: { code: "coming_soon", message: "IDA Shop is coming soon." } }),
    offer("arion_digital_marketing_essentials", { name: "Digital Marketing Essentials", product: "arion", sale: "rung", family: "digital_marketing", rung: "essentials", price_cents: 4999, units: 1 }),
    offer("arion_digital_marketing_growth", { name: "Digital Marketing Growth", product: "arion", sale: "rung", family: "digital_marketing", rung: "growth", price_cents: 9999, units: 3 }),
    offer("arion_digital_marketing_authority", { name: "Digital Marketing Authority", product: "arion", sale: "rung", family: "digital_marketing", rung: "authority", price_cents: 14999, units: 10 }),
    offer("spark_newsletter_addon", { name: "Newsletter Studio", product: "spark", price_cents: 999, refused: { code: "included", message: "x" } }),
    offer("spark_texting_addon", { name: "Texts", product: "spark", sale: "quantity", unit_words: "pack of 1,000 texts", price_cents: 3000 }),
    offer("stella_bank_sync_addon", { name: "Automatic bank sync", product: "stella", sale: "quantity", price_cents: 999, refused: { code: "needs_product", message: "x" } }),
  ],
  products: { oliver: { owned: true, tier: "pro" }, arion: { owned: true, tier: "lite" }, spark: { owned: true, tier: "standard" }, stella: { owned: false, tier: null } },
  fit: [{ key: "oliver_booking_pages_addon", problem: "included", quantity: 1 }],
  billing_read: true,
  mode: "dry_run",
});

const NOW = 1_763_300_000;
const QUOTES = {
  oliver_booking_pages_addon: { action: "buy", key: "oliver_booking_pages_addon", name: "Booking pages", product: "oliver", quantity: 1, quantity_after: 1, unit_cents: 1499, monthly_before_cents: 0, monthly_after_cents: 1499, due_now_cents: 750, due_now_charge_cents: 750, due_now_credit_cents: 0, next_bill_at: "2026-12-10T00:00:00.000Z", where: "existing_subscription", proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
  arion_custom_domain_addon: { action: "buy", key: "arion_custom_domain_addon", name: "Custom domain", product: "arion", quantity: 1, quantity_after: 1, unit_cents: 999, monthly_before_cents: 0, monthly_after_cents: 999, due_now_cents: 999, due_now_charge_cents: 999, due_now_credit_cents: 0, next_bill_at: null, where: "checkout", proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
  oliver_additional_seats: { action: "buy", key: "oliver_additional_seats", name: "Extra user", product: "oliver", quantity: 1, quantity_after: 3, unit_cents: 1200, grandfathered: true, monthly_before_cents: 2400, monthly_after_cents: 3600, due_now_cents: 600, next_bill_at: "2026-12-10T00:00:00.000Z", where: "existing_item", proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
  arion_digital_marketing_authority: { action: "buy", key: "arion_digital_marketing_authority", name: "Digital Marketing Authority", product: "arion", quantity: 1, quantity_after: 1, unit_cents: 14999, monthly_before_cents: 9999, monthly_after_cents: 14999, due_now_cents: 2500, due_now_charge_cents: 7500, due_now_credit_cents: 5000, next_bill_at: "2026-12-10T00:00:00.000Z", where: "existing_item", replaces: "arion_digital_marketing_growth", proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
  remove_seats: { action: "remove", key: "oliver_additional_seats", name: "Extra user", product: "oliver", quantity: 1, quantity_after: 1, unit_cents: 1200, monthly_before_cents: 2400, monthly_after_cents: 1200, next_bill_credit_cents: 600, ends: "now", ends_at: null, proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
  remove_booking: { action: "remove", key: "oliver_booking_pages_addon", name: "Booking pages", product: "oliver", quantity: 1, quantity_after: 0, unit_cents: 1499, monthly_before_cents: 1499, monthly_after_cents: 0, next_bill_credit_cents: 0, ends: "period_end", ends_at: "2026-12-10T00:00:00.000Z", proration_date: NOW, good_until: NOW + 900, mode: "dry_run" },
};

const calls = [];
let offersAnswer = OFFERS;
let buyAnswer = () => ({ dry_run: true });
const api = {
  async get(p) {
    calls.push({ m: "GET", p });
    if (p === "/addons/offers") return offersAnswer();
    if (p === "/addons/catalog") return [];
    if (p === "/addons/subscriptions") return [{ addon_key: "sms_essentials", is_active: true, current_period_end: "2026-12-01T00:00:00Z", included_units: 1000, used_units_this_period: 12 }];
    if (p.startsWith("/addons/usage")) return usageAnswer();
    throw new Error(`not taught ${p}`);
  },
  async post(p, body) {
    calls.push({ m: "POST", p, body });
    if (p === "/addons/quote") {
      if (body.action === "remove") return { quote: body.key === "oliver_additional_seats" ? QUOTES.remove_seats : QUOTES.remove_booking };
      return { quote: QUOTES[body.key] };
    }
    if (p === "/addons/buy" || p === "/addons/remove") return buyAnswer(body);
    if (p.startsWith("/addons/cancel/")) return { ok: true };
    throw new Error(`not taught ${p}`);
  },
};
const USAGE = (o = {}) => ({
  period: "2026-11", mode: "dry_run", any_live: false, all_live: false, read: { spark: "read", property_maps: null },
  lines: [
    { meter: "spark_extra_emails", name: "Extra emails", block_words: "1,000 emails", per_unit: false, used: 12001, included: 10000, over: 2001, quantity: 3, units: 1000, unit_price_cents: 100, amount_cents: 300, live: false, billable: false },
    { meter: "spark_extra_contacts", name: "Extra contacts", block_words: "1,000 contacts", per_unit: false, used: 3600, included: 2500, over: 1100, quantity: 2, units: 1000, unit_price_cents: 200, amount_cents: 400, live: false, billable: false },
    { meter: "spark_postcards", name: "Postcards", block_words: "postcard", per_unit: true, used: 120, included: 0, over: 120, quantity: 120, units: 1, unit_price_cents: 129, amount_cents: 15480, live: false, billable: false },
  ],
  billable_cents: 0, counted_cents: 16180, ...o,
});
let usageAnswer = USAGE;

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { AddonsSectionView } from "./src/components/billing/AddonsSection.tsx";
        import { SparkUsagePastPlanView } from "./src/components/spark/SparkUsagePastPlan.tsx";
        export * as lib from "./src/lib/addonOffers.ts";
        export { act };
        export function mount(C, props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, null, createElement(C, props))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export const Addons = AddonsSectionView;
        export const PastPlan = SparkUsagePastPlanView;
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "addon-screens-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async (n = 10) => { for (let i = 0; i < n; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the control is there"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const rowOf = (host, key) => host.querySelector(`[data-addon-row="${key}"]`);
const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
// A table row read the way a person reads it: its cells with a space between.
const cells = (tr) => [...tr.children].map(text).filter(Boolean).join(" ");

/* ── Section 1: the cards ─────────────────────────────────────────────────── */

test("A1 one card per product the business has (OLIVER, ARION, SPARK; no STELLA card), rows in the mockup's order", async () => {
  calls.length = 0;
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    assert.deepEqual([...m.host.querySelectorAll("[data-addons-card]")].map((e) => e.getAttribute("data-addons-card")), ["oliver", "arion", "spark"]);
    const keys = (p) => [...m.host.querySelectorAll(`[data-addons-card="${p}"] [data-addon-row]`)].map((e) => e.getAttribute("data-addon-row"));
    assert.deepEqual(keys("oliver"), ["oliver_additional_seats", "oliver_booking_pages_addon", "oliver_extra_storage"]);
    assert.deepEqual(keys("arion"), ["arion_custom_domain_addon", "arion_extra_mailbox", "digital_marketing", "arion_extra_website", "arion_online_store", "arion_extra_storage"]);
    assert.deepEqual(keys("spark"), ["spark_texting_addon", "spark_extra_sender", "spark_newsletter_addon"], "the sending domain is ARION's custom domain row when ARION is there");
    assert.ok(m.host.querySelector("#oliver-addons[data-addons]"));
  } finally { m.unmount(); }
  // No SPARK: no SPARK card, and the custom domain stays on ARION's card.
  offersAnswer = () => { const o = OFFERS(); o.products.spark = { owned: false, tier: null }; return o; };
  const n = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    assert.deepEqual([...n.host.querySelectorAll("[data-addons-card]")].map((e) => e.getAttribute("data-addons-card")), ["oliver", "arion"]);
  } finally { n.unmount(); offersAnswer = OFFERS; }
});

test("A2 each row says what the mockup says: price, Change / Add / Choose, Included in Pro, Comes with, the custom domain first", async () => {
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    const users = rowOf(m.host, "oliver_additional_seats");
    assert.match(text(users), /You have 2\./);
    assert.match(text(users.querySelector("[data-addon-price]")), /^\$12\.00 a month each$/, "the price the business pays (its own, kept)");
    assert.equal(text(users.querySelector("button")), "Change");
    assert.equal(text(rowOf(m.host, "oliver_booking_pages_addon").querySelector("[data-addon-pill]")), "On your plan");
    assert.equal(text(rowOf(m.host, "oliver_extra_storage").querySelector("[data-addon-price]")), "$4.99 a month per 100 GB");
    const dom1 = rowOf(m.host, "arion_custom_domain_addon");
    assert.match(text(dom1), /One purchase covers both\./);
    assert.equal(text(dom1.querySelector("[data-addon-price]")), "$9.99 a month");
    const mail = rowOf(m.host, "arion_extra_mailbox").querySelector("button");
    assert.deepEqual([text(mail), mail.disabled], ["Add the custom domain first", true]);
    const dm = rowOf(m.host, "digital_marketing");
    assert.match(text(dm), /Essentials 1 campaign, Growth 3, Authority 10\. Your ad budget stays on your own ad account\./);
    assert.equal(text(dm.querySelector("[data-addon-price]")), "$49.99 / $99.99 / $149.99 a month");
    assert.equal(text(dm.querySelector("button")), "Choose");
    assert.equal(text(rowOf(m.host, "arion_extra_website").querySelector("[data-addon-pill]")), "Not on Free", "the mockup, updated 16 Nov");
    const shop = rowOf(m.host, "arion_online_store");
    assert.deepEqual([text(shop.querySelector("[data-addon-pill]")), text(shop.querySelector("[data-addon-price]"))], ["Coming soon", "$9.99 a month"], "pricing v5: Coming soon shows its price");
    assert.equal(text(rowOf(m.host, "spark_texting_addon").querySelector("[data-addon-price]")), "$30.00 a month per pack");
    assert.equal(text(rowOf(m.host, "spark_newsletter_addon").querySelector("[data-addon-pill]")), "Included in Standard");
    // Section 4: the plan now includes Booking pages; nothing removed for the business.
    const n = m.host.querySelector('[data-addon-notice="oliver_booking_pages_addon"]');
    assert.match(text(n), /^Booking pages are now included in your OLIVER Pro plan\. You're still paying \$14\.99 a month for the add-on\.\s?Remove the add-on$/);
  } finally { m.unmount(); }
});

/* ── Section 2: adding one ────────────────────────────────────────────────── */

test("A3 Add Booking pages: the quote first, then the purchase sends exactly the numbers shown; a dry run says nothing was charged", async () => {
  offersAnswer = () => { const o = OFFERS(); o.products.oliver.tier = "standard"; o.fit = []; const b = o.items.find((x) => x.key === "oliver_booking_pages_addon"); b.held = null; delete b.refused; b.on_sale = true; return o; };
  calls.length = 0;
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    await click(rowOf(m.host, "oliver_booking_pages_addon").querySelector("button"));
    const d = m.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Add Booking pages");
    assert.equal(text(d.querySelector("[data-addon-lead]")), "$14.99 a month, on your OLIVER bill.");
    assert.deepEqual([...d.querySelectorAll("[data-addon-lines] tr")].map(cells), ["Today, for the rest of this billing period (to Dec 10) $7.50", "Booking pages from Dec 10 $14.99 a month"]);
    assert.match(text(d), /Charged to the card on your plan now\. If the card is declined, nothing changes\./);
    assert.ok(d.querySelector("[data-addon-dry-run]"), "the dry run is said before the click");
    const btn = d.querySelector("[data-addon-confirm]");
    assert.equal(text(btn), "Add for $7.50 today");
    await click(btn);
    const buy = calls.find((c) => c.p === "/addons/buy");
    assert.deepEqual(buy.body, { key: "oliver_booking_pages_addon", quantity: 1, proration_date: NOW, expected: { due_now_cents: 750, monthly_after_cents: 1499 } });
    assert.match(text(m.host.querySelector("[data-addon-done]")), /^Nothing was charged and nothing changed/);
  } finally { m.unmount(); offersAnswer = OFFERS; }
});

test("A4 the price changed: the refusal's new quote shows, and nothing was charged", async () => {
  offersAnswer = () => { const o = OFFERS(); o.products.oliver.tier = "standard"; o.fit = []; const b = o.items.find((x) => x.key === "oliver_booking_pages_addon"); b.held = null; delete b.refused; b.on_sale = true; return o; };
  buyAnswer = () => { const e = new Error("OLIVER API 409"); e.body = { error: { code: "price_changed", message: "The price changed since you looked. Here is the new one." }, quote: { ...QUOTES.oliver_booking_pages_addon, due_now_cents: 800, proration_date: NOW + 60 } }; throw e; };
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    await click(rowOf(m.host, "oliver_booking_pages_addon").querySelector("button"));
    await click(m.host.querySelector("[data-addon-confirm]"));
    assert.equal(text(m.host.querySelector("[data-addon-msg]")), "The price changed since you looked. Here is the new one.");
    assert.equal(text(m.host.querySelector("[data-addon-confirm]")), "Add for $8.00 today");
  } finally { m.unmount(); offersAnswer = OFFERS; buyAnswer = () => ({ dry_run: true }); }
});

test("A5 the custom domain on Free: Continue to payment, your first month, covers both; a Checkout opens the payment page", async () => {
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    await click(rowOf(m.host, "arion_custom_domain_addon").querySelector("button"));
    const d = m.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Add the custom domain");
    assert.equal(text(d.querySelector("[data-addon-lead]")), "$9.99 a month. Covers your website domain and your SPARK sending domain.");
    assert.deepEqual([...d.querySelectorAll("[data-addon-lines] tr")].map(cells), ["Today (your first month) $9.99"]);
    assert.match(text(d), /You'll enter your card on the next page\./);
    assert.equal(text(d.querySelector("[data-addon-confirm]")), "Continue to payment");
  } finally { m.unmount(); }
});

test("A6 more extra users keep the price; a level switch shows both halves", async () => {
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    await click(rowOf(m.host, "oliver_additional_seats").querySelector("button"));
    let d = m.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Extra users");
    assert.match(text(d.querySelector("[data-addon-stepper]")), /You have 2\. Add-1\+/);
    assert.deepEqual([...d.querySelectorAll("[data-addon-lines] tr")].map(cells), ["Today, for the rest of this period $6.00", "Extra users from Dec 10 (3 x $12.00) $36.00 a month"]);
    assert.equal(text(d.querySelector("[data-addon-keep-price]")), "You keep your price of $12.00 a user.");
    assert.equal(text(d.querySelector("[data-addon-confirm]")), "Add for $6.00 today");
    // Remove some instead: the mockup's section 3.
    await click(byText(d, "button", /Remove some instead/));
    d = m.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Remove 1 extra user");
    assert.deepEqual([...d.querySelectorAll("[data-addon-lines] tr")].map(cells), ["Your extra users from now $12.00 a month", "Unused time that comes off your next bill $6.00"]);
    assert.equal(text(d.querySelector("[data-addon-confirm]")), "Remove");
    assert.ok(byText(d, "button", /^Keep$/));
  } finally { m.unmount(); }
  offersAnswer = () => { const o = OFFERS(); o.items.find((x) => x.key === "arion_digital_marketing_growth").held = { quantity: 1, unit_cents: 9999 }; return o; };
  const g = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    assert.match(text(rowOf(g.host, "digital_marketing")), /You're on Growth\./);
    await click(rowOf(g.host, "digital_marketing").querySelector("button"));
    await click(g.host.querySelector('[data-addon-rung="authority"]'));
    const d = g.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Digital Marketing: Growth to Authority");
    assert.deepEqual([...d.querySelectorAll("[data-addon-lines] tr")].map(cells), ["Authority for the rest of this period $75.00", "Growth you won't use -$50.00", "Today $25.00", "From Dec 10 $149.99 a month"]);
    assert.equal(text(d.querySelector("[data-addon-confirm]")), "Switch for $25.00 today");
  } finally { g.unmount(); offersAnswer = OFFERS; }
});

test("A7 removing Booking pages from the notice: on until Dec 10, then ends", async () => {
  calls.length = 0;
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    await click(byText(m.host.querySelector('[data-addon-notice="oliver_booking_pages_addon"]'), "button", /Remove the add-on/));
    const d = m.host.querySelector("[data-addon-dialog]");
    assert.equal(text(d.querySelector("[data-addon-dialog-title]")), "Remove Booking pages");
    assert.equal(text(d.querySelector("[data-addon-lead]")), "Booking pages stay on until Dec 10, then end. Nothing more is charged.");
    assert.equal(text(d.querySelector("[data-addon-confirm]")), "Remove on Dec 10");
    await click(d.querySelector("[data-addon-confirm]"));
    assert.deepEqual(calls.find((c) => c.p === "/addons/remove").body, { key: "oliver_booking_pages_addon", quantity: 1, proration_date: NOW, expected: { monthly_after_cents: 0, next_bill_credit_cents: 0 } });
  } finally { m.unmount(); }
});

test("A8 a team member (or the founder viewing a client) sees the prices and no buttons", async () => {
  const m = ui.mount(ui.Addons, { api, canBill: false, viewer: "viewing_client" });
  await settle();
  try {
    assert.equal(m.host.querySelectorAll("[data-addon-action]").length, 1, "only the disabled 'custom domain first' stays, it does nothing");
    assert.match(text(m.host.querySelector("[data-addons-viewer-note]")), /Switch to your own business/);
  } finally { m.unmount(); }
});

/* ── Section 5: usage past the plan ───────────────────────────────────────── */

test("U1 Past your plan in November: the bill's own lines; coming soon (pricing v5) reads Not billed yet, never 'Added to your next bill'", async () => {
  const m = ui.mount(ui.PastPlan, { api });
  await settle();
  try {
    const t = m.host.querySelector("[data-spark-past-plan]");
    assert.match(text(t), /^Past your plan in November/);
    assert.equal(cells(t.querySelector('[data-spark-past-plan-row="Emails"]')), "Emails 12,001 10,000 3 x 1,000 at $1.00 = $3.00");
    assert.equal(cells(t.querySelector('[data-spark-past-plan-row="Contacts"]')), "Contacts 3,600 2,500 2 x 1,000 at $2.00 = $4.00");
    assert.equal(cells(t.querySelector('[data-spark-past-plan-row="Postcards"]')), "Postcards 120 - 120 at $1.29 = $154.80");
    assert.equal(cells(t.querySelector("[data-spark-past-plan-total]")), "Not billed yet $161.80");
    assert.match(text(t.querySelector("[data-spark-past-plan-note]")), /coming soon/);
    assert.match(text(t), /Counted in blocks: 1 to 1,000 over is one block\. Contacts: the highest count in the month\./);
  } finally { m.unmount(); }
  usageAnswer = () => USAGE({ mode: "apply", all_live: true, any_live: true, lines: USAGE().lines.map((l) => ({ ...l, live: true, billable: true })), billable_cents: 16180 });
  const a = ui.mount(ui.PastPlan, { api });
  await settle();
  try {
    assert.equal(cells(a.host.querySelector("[data-spark-past-plan-total]")), "Added to your next bill $161.80");
  } finally { a.unmount(); }
  usageAnswer = () => USAGE({ mode: "dry_run", lines: USAGE().lines.map((l) => ({ ...l, live: true, billable: true })) });
  const dry = ui.mount(ui.PastPlan, { api });
  await settle();
  try {
    assert.equal(cells(dry.host.querySelector("[data-spark-past-plan-total]")), "Not billed yet $161.80", "usage billing switched off: never on the next bill");
  } finally { dry.unmount(); usageAnswer = USAGE; }
  usageAnswer = () => USAGE({ lines: [] });
  const none = ui.mount(ui.PastPlan, { api });
  await settle();
  try { assert.equal(text(none.host.querySelector("[data-spark-past-plan-none]")), "Nothing past your plan so far in November."); }
  finally { none.unmount(); usageAnswer = USAGE; }
});

/* ── Gate D, the words, and where it lives ───────────────────────────────── */

test("D1 parity with the retired OliverAddonsPanel: every port row is in AddonsSection", async () => {
  assert.equal(fs.existsSync(new URL("src/pages/oliver/OliverAddonsPanel.tsx", ROOT)), false, "replace means delete");
  const src = read("src/components/billing/AddonsSection.tsx");
  const PORT = {
    P1: [/id="oliver-addons"/, /#oliver-addons/, /scrollIntoView/],
    P2: [/Loading your add-ons/, /could not be read/, /Try again/],
    P3: [/"\/addons\/catalog"/, /"\/addons\/subscribe"/, /Subscribe/],
    P4: [/"\/addons\/subscriptions"/, /Renews /, /Used this period/],
    P5: [/`\/addons\/cancel\/\$\{key\}`/, /Cancel at period end/],
    P6: [/data-addons-card/],
  };
  for (const [row, res] of Object.entries(PORT)) for (const re of res) assert.match(src, re, `${row} missing: ${re}`);
  // The legacy subscription renders with Cancel at period end (the fake answers one).
  const m = ui.mount(ui.Addons, { api, canBill: true });
  await settle();
  try {
    const s = m.host.querySelector('[data-addon-legacy-sub="sms_essentials"]');
    assert.match(text(s), /Used this period: 12 of 1,000\. Renews .*Cancel at period end/);
  } finally { m.unmount(); }
  assert.match(read("src/pages/settings/SettingsRoutes.tsx"), /<AddonsSection \/>/);
  assert.match(read("src/pages/spark/SparkUsagePage.tsx"), /<SparkUsagePastPlan \/>/);
});

test("W1 screen words: no em or en dashes, never tenant or credits, no AI vendor", () => {
  const files = ["src/lib/addonOffers.ts", "src/components/billing/AddonsSection.tsx", "src/components/spark/SparkUsagePastPlan.tsx"];
  for (const f of files) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    // Quoted strings and JSX text only (comments may name the code).
    const shown = [...s.matchAll(/"([^"\n]{3,})"|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((m) => m[1] || m[2] || m[3]).join("\n");
    assert.doesNotMatch(shown, /[—–]/, `${f}: a dash on screen`);
    assert.doesNotMatch(shown, /\btenant\b|\bcredits?\b|anthropic|claude|openai/i, `${f}: a forbidden word`);
  }
});
