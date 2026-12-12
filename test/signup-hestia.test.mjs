// test/signup-hestia.test.mjs - HESTIA for Nonprofits is bought on /pricing (16 Nov 2026; Brandon, 15 Nov
// 2026: FORGE and ARGUS "are legit products that we can sell"). getida.ai Pricing (rv-arion
// scripts/dev/getida-site/design.mjs FORGE.lines hestia) sells Standard $175, Pro $275, Premium $395 a
// month, 5 / 10 / 25 staff users, volunteers free, more staff users $15 a month each. Custom Data
// Solutions and IDA Visual Analytics stay "Book a discovery call".
//
// SignupPage runs in React (jsdom) at the link; only fetch is faked (the catalogs and the sign-up call),
// and the test reads the body of the one sign-up call the Checkout button makes. The plan cards are the
// existing OLIVER / ARGUS grid; no new screen.
//
// Mutation-checked by hand (16 Nov 2026), each made, red here, put back:
//   M1 the FORGE card back to a discovery-call button only (select external)     -> H1
//   M2 the HESTIA grid branch without forge_hestia                                 -> H2
//   M3 the Checkout body without the forge_hestia item                             -> H3
//   M4 OnboardingFlow without forge_hestia in PRODUCT_FLOW_PRODUCTS               -> H5
//   M5 signupLink without the hestia alias                                         -> U1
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

const env = (m, y = null) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: y == null ? null : Math.round((y / 12) * 100) / 100, annual_savings_pct: y == null ? null : 10 });
const PAID = (product) => [
  { key: "standard", name: "Standard", description: "", features: [], product, pricing: env(49.99, 539.89), monthly_usd: 49.99 },
  { key: "pro", name: "Pro", description: "", features: [], product, pricing: env(99.99, 1079.89), monthly_usd: 99.99 },
];
// HESTIA as oliver-api /signup/catalog?product=forge_hestia answers it (lib/signupPricing.js, the site's words).
const HESTIA = {
  product: "forge_hestia", coming_soon: ["Integrations"], note: "More staff users: $15 a month each.",
  plans: [
    { key: "standard", name: "Standard", description: "5 staff users, volunteers free.", features: ["Clients and case notes", "Assistance awards and services"], coming_soon: [], product: "forge_hestia", pricing: env(175, 1890), monthly_usd: 175 },
    { key: "pro", name: "Pro", description: "10 staff users, volunteers free.", lead: "Everything in Standard, plus", features: ["Fundraising: people and donations", "Donations on your website with IDA Shop"], coming_soon: [], product: "forge_hestia", pricing: env(275, 2970), monthly_usd: 275 },
    { key: "premium", name: "Premium", description: "25 staff users, volunteers free.", lead: "Everything in Pro, plus", features: [], coming_soon: ["A client intake portal"], product: "forge_hestia", pricing: env(395, 4266), monthly_usd: 395 },
  ],
};
const CATALOG = {
  arion: { plans: PAID("arion"), seoAddons: {} },
  oliver: { product: "oliver", plans: PAID("oliver") },
  stella: { product: "stella", plans: PAID("stella") },
  argus: { product: "argus", plans: PAID("argus") },
  spark: { product: "spark", volumes: [], featureAddons: {}, leads: {} },
  forge_hestia: HESTIA,
};
const SESSION = { product: "forge_hestia", plan: "standard" };
const posts = [];
globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
  const u = new URL(String(url), "http://localhost");
  let data;
  if (u.pathname.endsWith("/onboarding/checkout/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/session")) data = { email: "owner@example.com", product: SESSION.product, plan: SESSION.plan, status: "paid", cart_products: SESSION.product, cart_tiers: `${SESSION.product}:${SESSION.plan}` };
  else if (u.pathname.endsWith("/signup/checkout-cart")) {
    posts.push(JSON.parse(init.body));
    data = { session_id: "cs_test_h", checkout_url: "/pricing/onboarding?session_id=cs_test_h", cart: [] };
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
        export { planDisplayName } from "./src/lib/tierLabels.ts";
        export { act };
        export function mount(C) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(C === "flow" ? OnboardingFlow : SignupPage)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "signup-hestia-"));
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
const go = (url) => { dom.window.history.replaceState(null, "", url); sessionStorage.clear(); localStorage.clear(); };
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

test("U1 a link opens HESTIA: ?platform=forge_hestia or ?platform=hestia, its plan and period; HESTIA has no free plan", () => {
  assert.equal(link("?platform=forge_hestia&plan=pro&billing=annual").platform, "forge_hestia");
  assert.equal(link("?platform=forge_hestia&plan=pro&billing=annual").plan, "pro");
  assert.equal(link("?platform=forge_hestia&plan=pro&billing=annual").billing, "annual");
  assert.equal(link("?platform=hestia&plan=premium").platform, "forge_hestia");
  assert.equal(link("?platform=forge_hestia&plan=free").plan, null, "plan=free is no HESTIA plan");
  assert.equal(link("?platform=forge").platform, null, "the FORGE line itself is not a product here");
  assert.equal(ui.planDisplayName("forge_hestia", "premium"), "HESTIA Premium");
});

// 8 Dec 2026: FORGE's card became the job picker's "Run my nonprofit" pane (JobPicker.tsx).
test("H1 the job picker: Run my nonprofit offers HESTIA's plans at the catalog's price and the page keeps the discovery call for the rest", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(host.querySelector("[data-job-pill=forge_hestia]"));
    const card = host.querySelector("[data-pane=forge_hestia]");
    assert.match(card.textContent, /FORGE · HESTIA for Nonprofits/);
    assert.match(card.querySelector("[data-pane-price]").textContent, /^\$175\.00\/moHESTIA for Nonprofits starts here\. There is no free plan\.$/);
    const secondary = host.querySelector("[data-card-secondary=forge]");
    assert.match(secondary.textContent, /Custom Data Solutions or IDA Visual Analytics\? Book a discovery call/);
    assert.equal(secondary.querySelector("a").getAttribute("href"), "https://book.getida.ai/intelligent-analytics/");
    await click(byText(card, "button", /See HESTIA plans/));
    assert.equal(new URL(dom.window.location.href).searchParams.get("platform"), "forge_hestia");
    assert.match(host.textContent, /HESTIA for Nonprofits/);
    assert.match(host.textContent, /One price for your whole organization\./);
  } finally { unmount(); }
});

test("H2 the HESTIA step: three plan cards in the plan grid with the site's words, the staff note and the discovery call", async () => {
  go("/pricing?platform=forge_hestia&billing=monthly");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    assert.equal(host.querySelector("[data-plan-price=standard]").textContent, "$175.00/mo");
    assert.equal(host.querySelector("[data-plan-price=pro]").textContent, "$275.00/mo");
    assert.equal(host.querySelector("[data-plan-price=premium]").textContent, "$395.00/mo");
    for (const n of ["5", "10", "25"]) assert.match(host.textContent, new RegExp(`${n} staff users, volunteers free\\.`));
    assert.equal(host.querySelector("[data-plan-lead=pro]").textContent, "Everything in Standard, plus");
    // 19 Nov 2026: Pro's fundraising is live (no tag); a line still to come keeps its tag.
    assert.match(host.textContent, /Fundraising: people and donations(?! \(coming soon\))/);
    assert.match(host.textContent, /A client intake portal \(coming soon\)/);
    const note = host.querySelector("[data-hestia-note]");
    assert.match(note.textContent, /More staff users: \$15 a month each\./);
    assert.equal(note.querySelector("[data-forge-discovery]").getAttribute("href"), "https://book.getida.ai/intelligent-analytics/");
    assert.doesNotMatch(host.textContent, /—|tenant|credits/i);
  } finally { unmount(); }
});

test("H3 Checkout sends exactly the HESTIA plan picked, monthly or yearly, and the cart says HESTIA <plan>", async () => {
  go("/pricing?platform=forge_hestia&plan=pro&billing=annual");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await typeInto(host.querySelector("input[type=email]"), "director@pantry.example");
    await click(byText(host, "button", /^Continue to checkout/));
    assert.equal(posts.length, 1);
    assert.equal(posts[0].billing_cycle, "annual");
    assert.deepEqual(posts[0].items, [{ product: "forge_hestia", plan: "pro" }]);
  } finally { unmount(); }

  go("/pricing?platform=hestia");
  posts.length = 0;
  const two = ui.mount();
  try {
    await settle();
    await click(byText(two.host, "button", /^PREMIUM/i));
    assert.match(two.host.textContent, /HESTIA Premium/, "the cart line names the plan");
    await typeInto(two.host.querySelector("input[type=email]"), "director@pantry.example");
    await click(byText(two.host, "button", /^Continue to checkout/));
    assert.deepEqual(posts[0].items, [{ product: "forge_hestia", plan: "premium" }]);
    assert.equal(posts[0].billing_cycle, "monthly");
  } finally { two.unmount(); }
});

test("H4 HESTIA beside another product: one Checkout with both, the bundle saving shown", async () => {
  go("/pricing?platform=forge_hestia&plan=standard&billing=monthly");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(byText(host, "button", /Add another platform/));
    await click(host.querySelector("[data-job-pill=stella]"));
    await click(host.querySelector("[data-pane-tab=plans]"));
    await click(host.querySelector("[data-pane-see-plans=stella]"));
    assert.match(host.textContent, /Bundle/);
    await typeInto(host.querySelector("input[type=email]"), "director@pantry.example");
    await click(byText(host, "button", /^Continue to checkout \(2 items\)/));
    assert.deepEqual(posts[0].items.map((i) => i.product).sort(), ["forge_hestia", "stella"]);
  } finally { unmount(); }
});

test("H5 after a HESTIA sign-up, set-up is the 'Tell us about your business' step, never the ARION website wizard", async () => {
  SESSION.product = "forge_hestia"; SESSION.plan = "standard";
  go("/pricing/onboarding?session_id=cs_test_hestia");
  const { host, unmount } = ui.mount("flow");
  try {
    await settle();
    assert.match(host.textContent, /Tell us about your business/);
    assert.match(host.textContent, /Payment received · HESTIA/);
  } finally { unmount(); }
});
