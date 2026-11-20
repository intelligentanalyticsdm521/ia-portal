// test/spark-plans-picker.test.mjs - SPARK sold as Free + volume slider + flat feature tiers
// (Brandon approved 12 Nov 2026: knowledge-base/scopes-and-research/SCOPE_SPARK_PLANS_SIGNUP_2026-11-12.md,
// mockup walks/MOCKUP_SPARK_PLANS_SIGNUP_2026-11-12.html), with his one change, verbatim:
// "I don't like the leads options. I like the add-ons to be like the cards we have currently. None
// are selected and then they can select a card and then it adjusts their price. Then they can see
// the 3 tiers and what comes with them. ... just remove the leads drop down and replace it with the
// cards and continue".
//
// Pure parts (lib/sparkPlans.ts, lib/signupCart.ts, lib/tierLabels.ts) are imported directly; the
// sign-up SPARK step is rendered in React (jsdom) at /pricing?platform=spark with only fetch faked,
// as test/signup-page-words.test.mjs does, and clicked: Free, the tier cards, the Leads cards.
//
// Mutation-checked (12 Nov 2026): putting the Leads <select> back on the SPARK step turns L1 red;
// a Leads card picked by default turns L1 red; dropping a card's price from the total turns L2 red;
// sending a Free pick as a volume (no plan "lite") turns F2 red; giving the tier cards amounts
// (contacts / emails) turns P3 red. Red on the base (rel/ida-candidate-1112 54199961): the pure
// modules do not exist there and the old step has the dropdown and no Free card.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import {
  sparkPlanTotal, sparkVolumeRows, sparkTierPrice, sparkPlanLabel, SPARK_TIER_CARDS, SPARK_FREE_CARD, money,
} from "../src/lib/sparkPlans.ts";
import { isFreeCartItem, isFreePlanItem, bundleDiscountPercent } from "../src/lib/signupCart.ts";
import { tierDisplayName, planDisplayName } from "../src/lib/tierLabels.ts";
import { LEAD_GEN_TIERS } from "../src/lib/sparkLeadsTiers.ts";

const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8");
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const EM = String.fromCharCode(0x2014);

// The catalog as oliver-api serves it (prices = the scope's section 1).
const env = (m, y) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: y == null ? null : Math.round(y / 12 * 100) / 100, annual_savings_pct: 10 });
const VOLS = [
  ["5k", 5000, 1000, 100, 19.99, 215.89], ["10k", 10000, 2500, 150, 29.99, 323.89], ["15k", 15000, 5000, 200, 39.99, 431.89],
  ["25k", 25000, 10000, 300, 59.99, 647.89], ["50k", 50000, 20000, 500, 89.99, 971.89], ["100k", 100000, 40000, 1000, 129.99, 1403.89],
  ["150k", 150000, 60000, 1500, 169.99, 1835.89], ["250k", 250000, 100000, 2500, 229.99, 2483.89], ["350k", 350000, 140000, 3500, 299.99, 3239.89],
  ["500k", 500000, 200000, 5000, 399.99, 4319.89],
];
const SPARK_CATALOG = {
  product: "spark",
  free: { key: "lite", name: "Free", free: true, contacts: 500, emails: 1000, texts: 0, monthly_usd: 0, pricing: env(0, 0) },
  volumes: VOLS.map(([v, e, c, t, m, y]) => ({ key: `standard_${v}`, volume: v, name: `Standard ${v}`, emails: e, contacts: c, texts: t, pricing: env(m, y), monthly_usd: m })),
  featureAddons: {
    pro: { name: "SPARK Pro", pricing: env(49.99, 539.89), monthly_usd: 49.99 },
    business: { name: "SPARK Business", pricing: env(99.99, 1079.89), monthly_usd: 99.99 },
  },
  leads: {
    essentials: { name: "Leads Essentials", pricing: env(49.99, 539.89), monthly_usd: 49.99, included: 50, increment: 5, addon_unit_usd: 6.25, addon_pricing: env(6.25, 67.5) },
    growth: { name: "Leads Growth", pricing: env(99.99, 1079.89), monthly_usd: 99.99, included: 100, increment: 10, addon_unit_usd: 11.5, addon_pricing: env(11.5, 124.2) },
    authority: { name: "Leads Authority", pricing: env(149.99, 1619.89), monthly_usd: 149.99, included: 150, increment: 10, addon_unit_usd: 10, addon_pricing: env(10, 108) },
  },
};

/* ── the prices (pure) ───────────────────────────────────────────────────── */

test("P1 the mockup's price examples: volume price + the tier's flat fee, monthly and yearly", () => {
  const cases = [
    [{ free: true, volume: "5k", tier: "pro" }, 0, 0],
    [{ free: false, volume: "5k", tier: "standard" }, 19.99, 215.89],
    [{ free: false, volume: "5k", tier: "pro" }, 69.98, 755.78],
    [{ free: false, volume: "25k", tier: "pro" }, 109.98, 1187.78],
    [{ free: false, volume: "50k", tier: "business" }, 189.98, 2051.78],
    [{ free: false, volume: "500k", tier: "business" }, 499.98, 5399.78],
  ];
  for (const [choice, m, y] of cases) {
    assert.equal(Math.round(sparkPlanTotal(SPARK_CATALOG, choice, "monthly").total * 100) / 100, m, `${JSON.stringify(choice)} monthly`);
    assert.equal(Math.round(sparkPlanTotal(SPARK_CATALOG, choice, "annual").total * 100) / 100, y, `${JSON.stringify(choice)} yearly`);
  }
  const t = sparkPlanTotal(SPARK_CATALOG, { free: false, volume: "5k", tier: "pro" }, "annual");
  assert.equal(t.yearlyNote, "That is $62.98 a month. Monthly would be $69.98 a month.");
  assert.deepEqual(t.lines.map((l) => l.label), ["Volume: 5k (5,000 emails, 1,000 contacts)", "Features: Pro"]);
});

test("P2 the slider's amounts come from the catalog; a missing yearly price makes that tier unavailable, not the step", () => {
  const rows = sparkVolumeRows(SPARK_CATALOG);
  assert.deepEqual(rows.find((r) => r.key === "25k"), { key: "25k", emails: 25000, contacts: 10000, texts: 300, monthly: 59.99, annual: 647.89 });
  assert.equal(sparkTierPrice(SPARK_CATALOG, "standard", "annual"), 0);
  const noYear = { ...SPARK_CATALOG, featureAddons: { pro: { name: "SPARK Pro", pricing: env(49.99, null), monthly_usd: 49.99 } } };
  assert.equal(sparkTierPrice(noYear, "pro", "monthly"), 49.99);
  assert.equal(sparkTierPrice(noYear, "pro", "annual"), null);
  assert.equal(sparkTierPrice(noYear, "business", "monthly"), null, "no Business price: the Business card is unavailable");
  assert.equal(sparkPlanTotal(noYear, { free: false, volume: "5k", tier: "pro" }, "annual").available, false);
  assert.equal(sparkPlanTotal(noYear, { free: true, volume: "5k", tier: "pro" }, "annual").available, true, "Free never needs a price");
});

test("P3 the tier cards list features only (never contacts or emails); Free has no inbox; Manage plan's own sentences", () => {
  for (const k of ["standard", "pro", "business"]) {
    for (const f of SPARK_TIER_CARDS[k].features) assert.doesNotMatch(f, /\d[\d,]*\s*(contacts|emails)/i, `${k}: ${f}`);
  }
  assert.ok(SPARK_FREE_CARD.no.includes("No inbox and no texts"));
  assert.ok(SPARK_FREE_CARD.features.includes("Replies go straight to your own email"));
  const cur = { free: false, volume: "25k", tier: "pro", monthly: 109.98 };
  const same = sparkPlanTotal(SPARK_CATALOG, { free: false, volume: "25k", tier: "pro" }, "monthly", null, cur);
  assert.equal(same.same, true);
  assert.equal(same.nowNote, "This is your plan now.");
  assert.equal(same.totalLabel, "Your new price, each month");
  const up = sparkPlanTotal(SPARK_CATALOG, { free: false, volume: "50k", tier: "pro" }, "monthly", null, cur);
  assert.equal(up.nowNote, "Now: $109.98 a month. The difference is prorated on your next bill.");
  const toFree = sparkPlanTotal(SPARK_CATALOG, { free: true, volume: "25k", tier: "pro" }, "monthly", null, cur);
  assert.equal(toFree.nowNote, "Now: $109.98 a month. Moves to Free when this period ends.");
});

test("C1 the cart: SPARK Free is a free plan (no bundle discount); with a Leads card it is paid at Checkout", () => {
  assert.equal(isFreeCartItem({ product: "spark", plan: "lite", volume: "" }), true);
  assert.equal(isFreeCartItem({ product: "spark", plan: "lite", volume: "", leads: "growth" }), false);
  assert.equal(isFreePlanItem({ product: "spark", plan: "lite", volume: "", leads: "growth" }), true);
  assert.equal(isFreeCartItem({ product: "spark", volume: "5k" }), false);
  assert.equal(isFreeCartItem({ product: "oliver", plan: "lite" }), true, "OLIVER Payments unchanged");
  assert.equal(bundleDiscountPercent([{ product: "spark", plan: "lite", volume: "" }, { product: "oliver", plan: "pro" }]), 0);
  assert.equal(bundleDiscountPercent([{ product: "spark", volume: "5k" }, { product: "oliver", plan: "pro" }]), 5);
  assert.equal(tierDisplayName("spark", "lite"), "Free");
  assert.equal(planDisplayName("spark", "lite"), "SPARK Free");
  assert.equal(tierDisplayName("arion", "lite"), "Lite");
  assert.equal(tierDisplayName("oliver", "lite"), "Free"); // 20 Nov 2026 (Brandon's Pricing walk): named Free
  assert.equal(sparkPlanLabel("pro", "25k"), "Pro, 25k");
  assert.equal(sparkPlanLabel("lite", "25k"), "Free");
});

test("W1 the new screens' words: no em dash, no vendor names, never 'tenant' or 'credits'", async () => {
  const files = [
    "src/lib/sparkPlans.ts", "src/lib/sparkLeadsTiers.ts", "src/components/spark/SparkPlanPicker.tsx",
    "src/components/spark/SparkLeadsCards.tsx", "src/components/billing/SparkPlanCardDetails.tsx",
  ];
  for (const f of files) {
    const { code } = await esbuild.transform(read(f), { loader: "tsx", jsx: "automatic", charset: "utf8", legalComments: "none" });
    const strings = (code.match(/"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|'(?:[^'\\]|\\.)*'/g) || []).join("\n");
    assert.ok(!strings.includes(EM), `${f} draws an em dash`);
    assert.doesNotMatch(strings, /\b(Stripe|Hunter\.io|Google|Bing|Yellow Pages|Facebook|LinkedIn|AWS|Twilio)\b/, `${f} names a vendor`);
    assert.doesNotMatch(strings, /\btenant\b|\bcredits\b/i, `${f} says tenant or credits`);
  }
  for (const t of LEAD_GEN_TIERS) for (const s of t.features) for (const it of s.items) assert.ok(!it.includes(EM), it);
});

test("M1 Plan & Pricing > SPARK > Manage plan draws the same picker and sends Free as plan lite (no Checkout)", () => {
  const src = read("src/pages/spark/SparkUsagePage.tsx");
  assert.match(src, /<SparkPlanPicker/);
  assert.match(src, /plan: "lite"/);
  assert.match(src, /"Move to Free"/);
  assert.match(src, /"Upgrade"/);
  assert.match(src, /LEAD_GEN_TIERS\.map/, "the Lead Generation cards stay");
  assert.match(src, /<FullFeatureTable \/>/, "the full comparison stays");
  const hub = read("src/pages/settings/TenantSettings.tsx");
  assert.match(hub, /<SparkPlanCardDetails/);
  assert.match(hub, /See paid plans/);
  const card = read("src/components/billing/SparkPlanCardDetails.tsx");
  assert.match(card, /Start SPARK Free/);
  assert.match(card, /See plans/);
});

/* ── the sign-up SPARK step, rendered and clicked ────────────────────────── */

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
let ui;
const posts = [];
const NodeMessageChannel = globalThis.MessageChannel;
before(async () => {
  for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.MessageChannel = class {
    constructor() {
      const port1 = { onmessage: null, close() {} };
      this.port1 = port1;
      this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
    }
  };
  globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
    const u = new URL(String(url), "http://localhost");
    let data = {};
    if (u.pathname.endsWith("/signup/catalog")) data = u.searchParams.get("product") === "spark" ? SPARK_CATALOG : { plans: [] };
    else if (u.pathname.endsWith("/onboarding/checkout/catalog")) data = { plans: [] };
    else if (u.pathname.endsWith("/signup/checkout-cart")) {
      posts.push(JSON.parse(init.body));
      data = { session_id: "free_test", checkout_url: "/pricing/onboarding?session_id=free_test", free: true, cart: [] };
    }
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { SignupPage } from "./src/pages/signup/SignupPage.tsx";
        export { act };
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(SignupPage)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spark-step-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async () => { for (let i = 0; i < 8; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the thing to click is on the screen"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const go = (url) => { dom.window.history.replaceState(null, "", url); sessionStorage.clear(); localStorage.clear(); };
const total = (host) => host.querySelector("[data-spark-total-amount]").textContent;
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

test("S1 the SPARK step: Free first, then the slider with its amounts, then Standard +$0 / Pro / Business; opens on 5k Pro", async () => {
  go("/pricing?platform=spark");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    assert.ok(step, "the SPARK step is drawn");
    assert.match(host.textContent, /Grow with SPARK/);
    const free = step.querySelector("[data-spark-free]");
    assert.match(free.textContent, /\$0forever, no card/);
    assert.match(free.textContent, /500 contacts and 1,000 emails a month/);
    assert.match(step.textContent, /or pick a paid plan/);
    assert.match(step.textContent, /1\. How much you send/);
    assert.equal(step.querySelector("[data-spark-emails]").textContent, "5,000");
    assert.equal(step.querySelector("[data-spark-contacts]").textContent, "1,000");
    assert.match(step.textContent, /2\. Which features/);
    assert.match(step.querySelector("[data-spark-tier=standard]").textContent, /\+\$0included/);
    assert.match(step.querySelector("[data-spark-tier=pro]").textContent, /\+\$49\.99 a month/);
    assert.match(step.querySelector("[data-spark-tier=business]").textContent, /\+\$99\.99 a month/);
    assert.equal(total(host), "$69.98", "5k + Pro, as the mockup opens");
    assert.ok(!host.textContent.includes(EM), "no em dash on the step");
    // The yearly toggle lives in the step's header, as in the mockup.
    await click(step.querySelector("[data-cycle=annual]"));
    assert.equal(total(host), "$755.78");
    assert.match(step.textContent, /That is \$62\.98 a month\. Monthly would be \$69\.98 a month\./);
    await click(step.querySelector("[data-cycle=monthly]"));
    await click(step.querySelector("[data-spark-tier=standard]"));
    assert.equal(total(host), "$19.99");
    assert.match(step.querySelector("[data-spark-texts]").parentElement.textContent, /with Pro or Business/);
  } finally { unmount(); }
});

test("L1 Leads are cards, not a dropdown: the three packages with what each includes, none picked", async () => {
  go("/pricing?platform=spark");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    assert.equal(step.querySelectorAll("select").length, 0, "no dropdown on the SPARK step");
    const cards = [...step.querySelectorAll("[data-spark-leads-card]")];
    assert.deepEqual(cards.map((c) => c.getAttribute("data-spark-leads-card")), ["essentials", "growth", "authority"]);
    assert.deepEqual(cards.map((c) => c.getAttribute("aria-pressed")), ["false", "false", "false"], "none selected");
    assert.match(cards[0].textContent, /50 leads a month included/);
    assert.match(cards[1].textContent, /100 leads a month included/);
    assert.match(cards[2].textContent, /150 leads a month included/);
    for (const c of cards) assert.match(c.textContent, /Lead Generation.*SPARK Enhancements/s, "each card says what comes with it");
    assert.equal(step.querySelector("[data-spark-leads-remove]"), null);
  } finally { unmount(); }
});

test("L2 picking a Leads card adds its price to the live total; another card replaces it; Remove takes it off", async () => {
  go("/pricing?platform=spark");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    assert.equal(total(host), "$69.98");
    await click(step.querySelector("[data-spark-leads-card=growth]"));
    assert.equal(step.querySelector("[data-spark-leads-card=growth]").getAttribute("aria-pressed"), "true");
    assert.equal(total(host), money(69.98 + 99.99));
    assert.match(host.querySelector("[data-spark-total]").textContent, /Leads Growth\+\$99\.99/);
    await click(step.querySelector("[data-spark-leads-card=essentials]"));
    assert.equal(total(host), money(69.98 + 49.99));
    assert.equal(step.querySelector("[data-spark-leads-card=growth]").getAttribute("aria-pressed"), "false");
    await click(step.querySelector("[data-spark-leads-remove]"));
    assert.equal(total(host), "$69.98");
  } finally { unmount(); }
});

test("F1+F2 Free: $0, 'Start SPARK Free', no card; the sign-up sends SPARK as plan lite (no volume, no tier)", async () => {
  go("/pricing?platform=spark");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    await click(step.querySelector("[data-spark-free]"));
    assert.equal(total(host), "$0.00");
    assert.match(host.querySelector("[data-spark-total]").textContent, /SPARKFree/);
    assert.match(host.textContent, /No card needed\. Move to a paid plan any time\./);
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    await click(byText(host, "button", /^Start SPARK Free$/));
    assert.equal(posts.length, 1, "one sign-up call");
    assert.deepEqual(posts[0].items, [{ product: "spark", plan: "lite", leads: null }]);
  } finally { unmount(); }
});

test("F3 Free with a Leads card: the total is the Leads package, the button says Continue to payment, the cart line is SPARK Free", async () => {
  go("/pricing?platform=spark");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    await click(step.querySelector("[data-spark-free]"));
    await click(step.querySelector("[data-spark-leads-card=essentials]"));
    assert.equal(total(host), "$49.99");
    assert.match(host.textContent, /You'll see the full price on the payment page before anything is charged\./);
    assert.match(host.textContent, /SPARK Free \+ Leads Essentials/, "the cart line");
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    await click(byText(host, "button", /^Continue to payment$/));
    assert.deepEqual(posts[0].items, [{ product: "spark", plan: "lite", leads: "essentials", leadsSelected: 50 }]);
  } finally { unmount(); }
});

test("F4 a paid pick still sends the volume and the tier (25k Business)", async () => {
  go("/pricing?platform=spark");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-spark-step]");
    await click(byText(step, "button", /^25k$/));
    await click(step.querySelector("[data-spark-tier=business]"));
    assert.equal(step.querySelector("[data-spark-emails]").textContent, "25,000");
    assert.equal(total(host), "$159.98");
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    await click(byText(host, "button", /^Continue to payment$/));
    assert.deepEqual(posts[0].items, [{ product: "spark", volume: "25k", featureAddon: "business", leads: null }]);
  } finally { unmount(); }
});

// 12 Nov 2026 (main session's click on 5173): the "Your plan" line read "SPARK 5k + pro". It reads
// as on the invoice: "SPARK 5k Pro", "SPARK 5k Standard", "+ Leads Growth".
test("the Your plan line reads as on the invoice", async () => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const src = readFileSync(join(process.cwd(), "src/pages/signup/SignupPage.tsx"), "utf8");
  assert.match(src, /const tier = it\.featureAddon \? cap\(String\(it\.featureAddon\)\) : 'Standard';/);
  assert.match(src, /return `SPARK \$\{it\.volume\} \$\{tier\}\$\{lg\}`;/);
  assert.match(src, /` \+ Leads \$\{cap\(String\(it\.leads\)\)\}`/);
  assert.doesNotMatch(src, /` \+ \$\{it\.featureAddon\}`/);
});
