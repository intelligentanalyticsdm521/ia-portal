// test/signup-getida-links.test.mjs - every getida.ai Pricing button lands on /pricing with the
// visitor's choice already made, and Checkout sends exactly that choice (Brandon's launch review,
// 15 Nov 2026: "as long as everything works and people can sign up and start going").
//
// rv-arion scripts/dev/getida-site/design.mjs sends: ?platform=<p>&plan=<free|lite|standard|pro|business>
// &billing=<monthly|annual> (ARION, OLIVER, STELLA, ARGUS), ?platform=arion&seo=<level> (the SEO cards),
// and ?platform=spark&plan=<free|standard|pro|business>&volume=<step>&leads=<card>&billing=... (the SPARK
// Plan calculator). Before this change sign-up dropped the SPARK volume, features and Leads card and
// the ARION SEO level, opened a Yearly button on Monthly (the tab's saved period always won), and
// ARGUS and FORGE said "Get notified at launch".
//
// SignupPage runs in React (jsdom) at the link; only fetch is faked (the catalogs and the sign-up
// call), and the test reads the body of the one sign-up call the Checkout button makes.
//
// G9 (16 Nov 2026) mutation: removeFromCart without the removedProducts line, or snapshotCurrentItem
// without the removed check -> G9 red.
// Mutation-checked by hand (15 Nov 2026), each turned this file red, then was put back:
//   * SignupPage's SPARK volume / features / Leads read from the link dropped      -> G2
//   * the link's period no longer winning over the saved one                         -> G2, G5
//   * lib/signupLink.ts reading plan=free as "free" (not lite)                        -> G4, G6, U1
//   * the ARGUS card back to the waitlist (select disabled)                           -> G1
//   * OnboardingFlow without argus in PRODUCT_FLOW_PRODUCTS (it sent an ARGUS sign-up to the
//     ARION website wizard)                                                           -> G8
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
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

// The catalogs at getida.ai's prices (design.mjs PRICE_BOOK), as oliver-api answers them.
const env = (m, y = null) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: y == null ? null : Math.round((y / 12) * 100) / 100, annual_savings_pct: y == null ? null : 10 });
const PAID = (product) => [
  { key: "standard", name: "Standard", description: "", features: [], product, pricing: env(49.99, 539.89), monthly_usd: 49.99 },
  { key: "pro", name: "Pro", description: "", features: [], product, pricing: env(99.99, 1079.89), monthly_usd: 99.99 },
  { key: "business", name: "Business", description: "", features: [], product, pricing: env(199.99, 2159.89), monthly_usd: 199.99 },
];
const FREE = (product, name) => ({ key: "lite", name, description: "", features: [], product, pricing: env(0, 0), monthly_usd: 0, free: true });
const vol = (v, m, y) => ({ key: `standard_${v}`, volume: v, name: `Standard ${v}`, emails: 1, contacts: 1, texts: 1, pricing: env(m, y), monthly_usd: m });
const CATALOG = {
  arion: { plans: PAID("arion"), seoAddons: null },
  oliver: { product: "oliver", plans: [FREE("oliver", "Payments"), ...PAID("oliver")] },
  stella: { product: "stella", plans: [FREE("stella", "Free"), ...PAID("stella")] },
  argus: { product: "argus", plans: [FREE("argus", "Free"),
    { key: "standard", name: "Standard", description: "3 workflows switched on.", features: ["No task counting"], coming_soon: ["1 outside app"], product: "argus", pricing: env(19.99, 215.89), monthly_usd: 19.99 },
    { key: "pro", name: "Pro", description: "", features: [], coming_soon: ["3 outside apps"], product: "argus", pricing: env(49.99, 539.89), monthly_usd: 49.99 },
    { key: "business", name: "Business", description: "", features: [], coming_soon: ["10 outside apps"], product: "argus", pricing: env(99.99, 1079.89), monthly_usd: 99.99 }] },
  spark: {
    product: "spark",
    free: { key: "lite", name: "Free", free: true, contacts: 500, emails: 1000, texts: 0, monthly_usd: 0, pricing: env(0, 0) },
    volumes: [vol("5k", 19.99, 215.89), vol("10k", 29.99, 323.89), vol("25k", 59.99, 647.89)],
    featureAddons: { pro: { name: "SPARK Pro", pricing: env(49.99, 539.89), monthly_usd: 49.99 }, business: { name: "SPARK Business", pricing: env(99.99, 1079.89), monthly_usd: 99.99 } },
    leads: {
      essentials: { name: "Leads Essentials", pricing: env(49.99, 539.89), monthly_usd: 49.99, included: 50, increment: 5, addon_pricing: env(6.25, 67.5), addon_unit_usd: 6.25 },
      growth: { name: "Leads Growth", pricing: env(99.99, 1079.89), monthly_usd: 99.99, included: 100, increment: 10, addon_pricing: env(11.5, 124.2), addon_unit_usd: 11.5 },
      authority: { name: "Leads Authority", pricing: env(149.99, 1619.89), monthly_usd: 149.99, included: 150, increment: 10, addon_pricing: env(10, 108), addon_unit_usd: 10 },
    },
  },
};
const SEO = {
  starter: { key: "starter", name: "ARION SEO Starter", pricing: env(24.99, 269.89) },
  essentials: { key: "essentials", name: "ARION SEO Essentials", pricing: env(49.99, 539.89) },
  growth: { key: "growth", name: "ARION SEO Growth", pricing: env(99.99, 1079.89) },
  authority: { key: "authority", name: "ARION SEO Authority", pricing: env(149.99, 1619.89) },
};
CATALOG.arion.seoAddons = SEO;
const SESSION = { product: "argus", plan: "lite" };
const posts = [];
globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
  const u = new URL(String(url), "http://localhost");
  let data;
  if (u.pathname.endsWith("/onboarding/checkout/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/session")) data = { email: "owner@example.com", product: SESSION.product, plan: SESSION.plan, status: "paid", cart_products: SESSION.product, cart_tiers: `${SESSION.product}:${SESSION.plan}` };
  else if (u.pathname.endsWith("/signup/checkout-cart")) {
    const body = JSON.parse(init.body);
    posts.push(body);
    const free = body.items.every((i) => i.plan === "lite" && !i.leads);
    data = free ? { session_id: "free_t", checkout_url: "/pricing/onboarding?session_id=free_t", free: true, cart: [] }
      : { session_id: "cs_test_t", checkout_url: "/pricing/onboarding?session_id=cs_test_t", cart: [] };
  } else data = {};
  return { ok: true, status: 200, json: async () => ({ data }) };
};

let ui;
let link;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { SignupPage } from "./src/pages/signup/SignupPage.tsx";
        import { OnboardingFlow } from "./src/pages/signup/OnboardingFlow.tsx";
        export { readSignupLink } from "./src/lib/signupLink.ts";
        export { act };
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(SignupPage)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export function mountFlow() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(OnboardingFlow)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "signup-links-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  link = ui.readSignupLink;
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async () => { for (let i = 0; i < 10; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const go = (url, { keep = false } = {}) => { dom.window.history.replaceState(null, "", url); if (!keep) { sessionStorage.clear(); localStorage.clear(); } };
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}
/** Open the link, type the email, press the State 2 checkout button; the one sign-up body. */
async function checkoutFrom(url, opts) {
  go(url, opts);
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const page = host.textContent;
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    const btn = byText(host, "button", /^(Continue to payment|Continue to checkout|Get started free|Start SPARK Free)/);
    assert.ok(btn, "a checkout button");
    await click(btn);
    assert.equal(posts.length, 1, "one sign-up call");
    return { body: posts[0], page };
  } finally { unmount(); }
}

test("U1 lib/signupLink.ts reads every getida.ai link shape", () => {
  assert.deepEqual(link("?platform=spark&plan=pro&volume=25k&leads=growth&billing=annual"), {
    platform: "spark", plan: "pro", billing: "annual", cancelled: false, sparkFree: false, sparkFeatures: "pro", volume: "25k", leads: "growth", seo: null, arionFree: false,
  });
  assert.equal(link("?platform=spark&plan=standard&volume=5k&billing=monthly").sparkFeatures, "", "Standard = no feature add-on");
  assert.equal(link("?platform=spark&plan=free&leads=essentials&billing=monthly").sparkFree, true);
  assert.equal(link("?platform=stella&plan=free&billing=monthly").plan, "lite");
  assert.equal(link("?platform=argus&plan=free&billing=monthly").plan, "lite");
  assert.equal(link("?platform=oliver&plan=lite&billing=annual").plan, "lite");
  assert.equal(link("?platform=arion&plan=free&billing=monthly").plan, null, "ARION Free is never a cart plan");
  assert.equal(link("?platform=arion&plan=free&billing=monthly").arionFree, true, "ARION Free opens its own screen (test/arion-free-screens.test.mjs)");
  assert.equal(link("?platform=arion&seo=growth&billing=monthly").seo, "growth");
  assert.equal(link("?platform=arion&billing=monthly").billing, "monthly");
  assert.equal(link("?platform=oliver").billing, null, "no period named");
  assert.equal(link("?platform=spark&volume=../x&leads=gold").volume, null);
  assert.equal(link("?platform=spark&volume=../x&leads=gold").leads, null);
  assert.equal(link("?product=STELLA").platform, "stella", "the legacy ?product= still works");
  assert.equal(link("?platform=forge").platform, null, "FORGE is booked by a discovery call, not sold here");
});

// 8 Dec 2026: the product grid became the job picker (JobPicker.tsx); the same ways in are checked through it.
test("G1 the job picker: ARGUS is bought here at the catalog's price, FORGE books a discovery call, nothing waits for 2027", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(host.querySelector("[data-job-pill=argus]"));
    const pane = () => host.querySelector("[data-pane]");
    assert.match(pane().textContent, /Let the routine run itself/);
    assert.match(pane().querySelector("[data-pane-price]").textContent, /Free.*With every IDA account/);
    await click(host.querySelector("[data-job-pill=forge_hestia]"));
    assert.match(pane().textContent, /HESTIA for Nonprofits/);
    assert.ok(!/2027|Get notified|Proposal-based|launching/i.test(host.textContent));
    // 16 Nov 2026: FORGE's button opens HESTIA's plans; its other lines keep the discovery call (test/signup-hestia.test.mjs).
    assert.ok(byText(pane(), "button", /See HESTIA plans/), "FORGE's button opens HESTIA's plans");
    assert.match(host.querySelector("[data-card-secondary=forge]").textContent, /Book a discovery call/);
    await click(host.querySelector("[data-job-pill=argus]"));
    await click(byText(pane(), "button", /Add ARGUS to my plan/));
    assert.equal(new URL(dom.window.location.href).searchParams.get("platform"), "argus");
    assert.match(host.textContent, /Let ARGUS run the routine/);
    assert.match(host.textContent, /1 outside app \(coming soon\)/);
    assert.ok(!/OLIVER Payments is free|OLIVER Free has no monthly price/.test(host.textContent), "ARGUS Free never says OLIVER's words");
  } finally { unmount(); }
});

test("G2 SPARK Plan calculator link: the volume, features, Leads card and Yearly arrive in Checkout as picked", async () => {
  const { body } = await checkoutFrom("/pricing?platform=spark&plan=business&volume=25k&leads=growth&billing=annual");
  assert.equal(body.billing_cycle, "annual");
  assert.deepEqual(body.items, [{ product: "spark", volume: "25k", featureAddon: "business", leads: "growth", leadsSelected: 100 }]);
  const std = await checkoutFrom("/pricing?platform=spark&plan=standard&volume=10k&billing=monthly");
  assert.deepEqual(std.body.items, [{ product: "spark", volume: "10k", featureAddon: null, leads: null }]);
  assert.equal(std.body.billing_cycle, "monthly");
});

test("G3 SPARK Free link with a Leads card: Free plus the card, nothing else", async () => {
  const { body } = await checkoutFrom("/pricing?platform=spark&plan=free&leads=essentials&billing=monthly");
  assert.deepEqual(body.items, [{ product: "spark", plan: "lite", leads: "essentials", leadsSelected: 50 }]);
});

test("G4 ARION SEO link: Standard with the SEO level picked; ARION plan link keeps its plan", async () => {
  const seo = await checkoutFrom("/pricing?platform=arion&seo=growth&billing=monthly");
  assert.deepEqual(seo.body.items, [{ product: "arion", plan: "standard", seo: "growth" }]);
  assert.ok(!/Starter/.test(seo.page), "the SEO levels are the site's three");
  const pro = await checkoutFrom("/pricing?platform=arion&plan=pro&billing=annual");
  assert.deepEqual(pro.body.items, [{ product: "arion", plan: "pro", seo: null }]);
  assert.equal(pro.body.billing_cycle, "annual");
});

test("G5 ARGUS links: Free is a free sign-up; Pro Yearly is the ARGUS Pro line, yearly", async () => {
  const free = await checkoutFrom("/pricing?platform=argus&plan=free&billing=monthly");
  assert.deepEqual(free.body.items, [{ product: "argus", plan: "lite" }]);
  const pro = await checkoutFrom("/pricing?platform=argus&plan=pro&billing=annual");
  assert.deepEqual(pro.body.items, [{ product: "argus", plan: "pro" }]);
  assert.equal(pro.body.billing_cycle, "annual");
});

test("G6 STELLA Free and OLIVER Payments links land on the free plan", async () => {
  const stella = await checkoutFrom("/pricing?platform=stella&plan=free&billing=monthly");
  assert.deepEqual(stella.body.items, [{ product: "stella", plan: "lite" }]);
  const oliver = await checkoutFrom("/pricing?platform=oliver&plan=lite&billing=monthly");
  assert.deepEqual(oliver.body.items, [{ product: "oliver", plan: "lite" }]);
});

test("G7 the link wins over a SPARK choice saved earlier in the tab (once), and the saved period", async () => {
  go("/pricing");
  sessionStorage.clear();
  sessionStorage.setItem("iadm.signup.cart.v1", JSON.stringify([{ product: "spark", volume: "5k", featureAddon: "pro", leads: "" }]));
  sessionStorage.setItem("iadm.signup.cart.cycle.v1", "monthly");
  const { body } = await checkoutFrom("/pricing?platform=spark&plan=business&volume=25k&billing=annual", { keep: true });
  assert.equal(body.billing_cycle, "annual");
  assert.deepEqual(body.items, [{ product: "spark", volume: "25k", featureAddon: "business", leads: null }]);
});

test("G8 after an ARGUS sign-up, set-up is the same 'Tell us about your business' step (never the ARION website wizard)", async () => {
  for (const [plan, words] of [["lite", /ARGUS Free · no card needed/], ["pro", /Payment received · ARGUS/]]) {
    SESSION.product = "argus"; SESSION.plan = plan;
    go(`/pricing/onboarding?session_id=${plan === "lite" ? "free_0123456789abcdef0123456789abcdef" : "cs_test_argus"}`);
    const { host, unmount } = ui.mountFlow();
    try {
      await settle();
      assert.match(host.textContent, /Tell us about your business/);
      assert.match(host.textContent, words);
    } finally { unmount(); }
  }
});

test("G9 Remove clears the plan the link or the Add button put in Your plan, and the address does not bring it back (16 Nov 2026)", async () => {
  const links = [
    ["argus", "/pricing?platform=argus&billing=monthly"],
    ["argus", "/pricing?platform=argus&plan=pro&billing=monthly"],
    ["spark", "/pricing?platform=spark&plan=pro&volume=10k&billing=monthly"],
    ["arion", "/pricing?platform=arion&plan=pro&billing=monthly"],
    ["stella", "/pricing?platform=stella&plan=pro&billing=monthly"],
    ["oliver", "/pricing?platform=oliver&plan=pro&billing=monthly"],
  ];
  for (const [product, url] of links) {
    go(url);
    const { host, unmount } = ui.mount();
    try {
      await settle();
      const rm = () => host.querySelector(`button[aria-label="Remove ${product} from your plan"]`);
      assert.ok(rm(), `${url}: ${product} is in Your plan`);
      await click(rm());
      assert.equal(rm(), null, `${url}: Remove clears ${product} from Your plan`);
      assert.equal(JSON.parse(sessionStorage.getItem("iadm.signup.cart.v1") || "[]").length, 0, `${url}: the saved cart is empty`);
      const q = new URL(dom.window.location.href).searchParams;
      assert.equal(q.get("plan"), null, `${url}: the address no longer names the plan`);
      assert.equal(q.get("volume"), null);
      await settle();
      assert.equal(rm(), null, `${url}: it does not come back after the page settles`);
      // Picking again puts it back.
      const pick = byText(host, "button", /^(Pro|Standard|Business)/) || byText(host, "div", /^Standard$/);
      if (pick) { await click(pick); }
    } finally { unmount(); }
  }
  // The job picker's Add ARGUS to my plan (was the grid's Add to your plan), then Remove.
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(host.querySelector("[data-job-pill=argus]"));
    await click(host.querySelector("[data-pane-start=argus]"));
    assert.ok(host.querySelector('button[aria-label="Remove argus from your plan"]'), "ARGUS Standard is in Your plan");
    await click(host.querySelector('button[aria-label="Remove argus from your plan"]'));
    assert.equal(host.querySelector('button[aria-label="Remove argus from your plan"]'), null);
  } finally { unmount(); }
});
