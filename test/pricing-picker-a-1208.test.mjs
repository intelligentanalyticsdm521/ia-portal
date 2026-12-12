// test/pricing-picker-a-1208.test.mjs: the pricing page's job picker (8 Dec 2026).
// Brandon approved option A of reviews/MOCKUP_PRICING_PICKER_2026-12-08.html ("start from the job"), with option B's
// "Not sure? Tell us what you do" box, each product's plan cards (every tier's features and its add-ons) brought back
// inside the pane, and a white-labeled page for Intelligent Analytics or any agency. Bank sync's price is his call
// (pending), so the picker shows none.
//
//   P1-P5   lib/pricingPicker.ts (pure): the jobs, the box, the price line, the tier cards, the add-ons, bank sync
//   W1-W3   the white label: the sign-in's record by host (config/brand.ts), the page's look from it
//   J1-J7   SignupPage in React (jsdom) at /pricing, only fetch faked: pills, box, pane, tabs, plan cards, start
//           buttons, In your plan, the phone Job bar, and the IDA AI look on an IDA address
//   S1-S2   words on screen (no em dash) and Gate B (the How To and the rebuilt help index)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import {
  PICKER_ORDER, PICKER_JOBS, matchJobs, matchHint, startPrice, lowestPaid, pickerTiers, pickerAddOns, hidePickerLine,
  seePlansWords, pricingBrandLook, EMPTY_PICKER_CATALOGS,
} from "../src/lib/pricingPicker.ts";
import { signInLookFor, whiteLabelKeyForHost, IA_BRAND, IDA_BRAND, SIGN_IN_WHITE_LABELS } from "../src/config/brand.ts";

const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8");
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const EM = String.fromCharCode(0x2014);

// ── the catalogs, as oliver-api /signup/catalog and arion-api /onboarding/checkout/catalog answer ──
const env = (m) => ({ monthly_usd: m, annual_usd: m ? Math.round(m * 12 * 0.9 * 100) / 100 : 0, annual_per_month_usd: m ? Math.round(m * 0.9 * 100) / 100 : 0, annual_savings_pct: 10 });
const plan = (product, key, name, m, features, extra = {}) => ({ key, name, description: `${name} words.`, features, product, pricing: env(m), monthly_usd: m, ...extra });
const CATALOG = {
  arion: {
    plans: [plan("arion", "standard", "Standard", 49.99, ["Your own domain, unlimited pages"]), plan("arion", "pro", "Pro", 99.99, ["Staging"]), plan("arion", "business", "Business", 199.99, ["3 websites included"])],
    seoAddons: { essentials: { key: "essentials", name: "Essentials", pricing: env(99) }, growth: { key: "growth", name: "Growth", pricing: env(199) }, authority: { key: "authority", name: "Authority", pricing: env(399) } },
  },
  oliver: { product: "oliver", plans: [
    plan("oliver", "lite", "Payments", 0, ["Invoices with card payment links"], { free: true }),
    plan("oliver", "standard", "Standard", 49.99, ["Unlimited jobs, board, checklists"]),
    plan("oliver", "pro", "Pro", 99.99, ["Crew app: schedule, photos, clock in and out"]),
    plan("oliver", "business", "Business", 279.99, ["Dispatch board, territories, routing"]),
  ] },
  spark: {
    product: "spark",
    volumes: [{ key: "standard_5k", volume: "5k", name: "5k", pricing: env(19.99), monthly_usd: 19.99 }, { key: "standard_10k", volume: "10k", name: "10k", pricing: env(29.99), monthly_usd: 29.99 }],
    featureAddons: { pro: { name: "Pro", monthly_usd: 49.99, pricing: env(49.99) }, business: { name: "Business", monthly_usd: 99.99, pricing: env(99.99) } },
    leads: { essentials: { name: "Leads Essentials", monthly_usd: 49.99, included: 50, increment: 10, addon_unit_usd: 12.5, pricing: env(49.99) } },
  },
  stella: { product: "stella", plans: [
    plan("stella", "lite", "Free", 0, ["Import statements (CSV, OFX, PDF)", "Bank sync: $9.99/mo add-on"], { free: true }),
    plan("stella", "standard", "Standard", 49.99, ["Automatic bank and card sync"], { lead: "Everything in Free, plus" }),
    plan("stella", "pro", "Pro", 99.99, ["Document Library"], { coming_soon: ["AI bookkeeper agent"] }),
    plan("stella", "business", "Business", 279.99, ["IDA Ultra included"]),
  ] },
  argus: { product: "argus", plans: [
    plan("argus", "lite", "Free", 0, ["Workflow templates"], { free: true }),
    plan("argus", "standard", "Standard", 19.99, ["Build your own in the Workflow Builder"], { coming_soon: ["1 outside app"] }),
    plan("argus", "pro", "Pro", 49.99, ["10 workflows switched on"]),
    plan("argus", "business", "Business", 99.99, ["Webhook connections to other systems"]),
  ] },
  forge_hestia: { product: "forge_hestia", note: "More staff users: $15 a month each.", plans: [
    plan("forge_hestia", "standard", "Standard", 175, ["Clients and case notes"]),
    plan("forge_hestia", "pro", "Pro", 275, ["Fundraising: people and donations"], { lead: "Everything in Standard, plus" }),
    plan("forge_hestia", "premium", "Premium", 395, ["Everything in Pro"]),
  ] },
};
const CATS = {
  arion: CATALOG.arion.plans, arionSeo: CATALOG.arion.seoAddons, oliver: CATALOG.oliver, spark: CATALOG.spark,
  stella: CATALOG.stella, argus: CATALOG.argus, forge_hestia: CATALOG.forge_hestia,
};

// ── P: the pure parts ──
test("P1 six jobs in the approved order and words, each with its product, pane words and start button", () => {
  assert.deepEqual([...PICKER_ORDER], ["arion", "spark", "oliver", "stella", "argus", "forge_hestia"]);
  assert.deepEqual(PICKER_ORDER.map((k) => PICKER_JOBS[k].job), [
    "Get a website", "Find and keep customers", "Quote, schedule and get paid", "Keep the books", "Automate the routine", "Run my nonprofit",
  ]);
  assert.deepEqual(PICKER_ORDER.map((k) => PICKER_JOBS[k].button), [
    "Start a free website", "Start SPARK Free", "Start OLIVER Free", "Start STELLA Free", "Add ARGUS to my plan", "See HESTIA plans",
  ]);
  for (const k of PICKER_ORDER) {
    const j = PICKER_JOBS[k];
    for (const f of ["head", "does", "good", "startTitle", "startNote"]) assert.ok(j[f], `${k}.${f}`);
    assert.equal(j.you.length, 4, `${k}: four "you can" lines`);
    assert.ok(j.start.length >= 4, `${k}: what you get to start`);
    if (j.pair) assert.ok(PICKER_ORDER.includes(j.pair.key), `${k}: goes well with a real job`);
  }
  assert.equal(PICKER_JOBS.forge_hestia.line, "HESTIA for Nonprofits");
  assert.equal(PICKER_JOBS.argus.menu, "Automations & Integrations");
  assert.ok(!/\$\d/.test(JSON.stringify(PICKER_JOBS).replace(/Your own domain or Newsletter Studio: \$9\.99 a month each\./, "")), "no amount written into the jobs: prices come from the catalog");
});

test("P2 Not sure? Tell us what you do: the words point at the job, the hint says what to type", () => {
  assert.deepEqual(matchJobs("I mow lawns and send invoices"), ["oliver"]);
  assert.deepEqual(matchJobs("I need a website and an email newsletter"), ["arion", "spark"]);
  assert.deepEqual(matchJobs("my books and taxes"), ["stella"]);
  assert.deepEqual(matchJobs("we run a food pantry nonprofit with volunteers"), ["forge_hestia"], "nonprofit is not profit (the mockup's matcher said STELLA too)");
  assert.deepEqual(matchJobs("landscaping and p&l"), ["oliver", "stella"], "a word's start, and p&l");
  assert.deepEqual(matchJobs("ab"), [], "two letters are not enough");
  assert.equal(matchHint("ab", []), "Type a few words. We point you at the right job.");
  assert.match(matchHint("zzzzz", []), /^No match yet\. Try words like website, email, invoice, books, automate or nonprofit\.$/);
  assert.equal(matchHint("lawn", ["oliver"]), "Looks like:");
});

test("P3 the price line reads the catalog: Free and the lowest paid plan; HESTIA has no free plan; nothing loaded, no amount", () => {
  assert.deepEqual(startPrice("arion", CATS), { big: "Free", sub: "No card needed. Paid plans from $49.99/mo." });
  assert.deepEqual(startPrice("spark", CATS), { big: "Free", sub: "No card needed. Paid plans from $19.99/mo." });
  assert.deepEqual(startPrice("oliver", CATS), { big: "Free", sub: "No monthly price. Fees apply on payments received. Paid plans from $49.99/mo." });
  assert.deepEqual(startPrice("stella", CATS), { big: "Free", sub: "No card needed. Paid plans from $49.99/mo." });
  assert.deepEqual(startPrice("argus", CATS), { big: "Free", sub: "With every IDA account. Paid plans from $19.99/mo." });
  assert.deepEqual(startPrice("forge_hestia", CATS), { big: "$175.00/mo", sub: "HESTIA for Nonprofits starts here. There is no free plan." });
  for (const k of PICKER_ORDER) assert.ok(!/\$/.test(startPrice(k, EMPTY_PICKER_CATALOGS).big + startPrice(k, EMPTY_PICKER_CATALOGS).sub), `${k}: no amount before the catalog answers`);
  assert.equal(lowestPaid("oliver", CATS), 49.99, "OLIVER Free's $0 is not the lowest paid plan");
});

test("P4 Plans and prices: every tier card the plan step shows, with its features; SPARK's tiers from its own cards", () => {
  const names = (k) => pickerTiers(k, CATS).map((t) => `${t.name} ${t.price}`);
  assert.deepEqual(names("arion"), ["Free Free", "Standard $49.99/mo", "Pro $99.99/mo", "Business $199.99/mo"]);
  assert.deepEqual(names("oliver"), ["Free Free", "Standard $49.99/mo", "Pro $99.99/mo", "Business $279.99/mo"]);
  assert.deepEqual(names("spark"), ["Free Free", "Standard From $19.99/mo", "Pro From $69.98/mo", "Business From $119.98/mo"]);
  assert.deepEqual(names("argus"), ["Free Free", "Standard $19.99/mo", "Pro $49.99/mo", "Business $99.99/mo"]);
  assert.deepEqual(names("forge_hestia"), ["Standard $175.00/mo", "Pro $275.00/mo", "Premium $395.00/mo"]);
  assert.deepEqual(pickerTiers("argus", CATS)[1].soon, ["1 outside app"]);
  assert.match(pickerTiers("stella", CATS)[1].line, /^Everything in Free, plus/);
  assert.ok(pickerTiers("spark", CATS)[3].features.includes("SPARK agent included"));
  assert.ok(pickerTiers("arion", CATS)[0].features.includes("Up to 5 pages in Website Studio"), "ARION Free: the plan step's own lines");
  assert.deepEqual(pickerTiers("oliver", EMPTY_PICKER_CATALOGS), [], "no catalog, no made-up cards");
});

test("P5 add-ons under the cards (from the catalog), and no bank sync amount anywhere on the picker", () => {
  assert.match(pickerAddOns("arion", CATS)[0], /^SEO add-on, beside any plan: Essentials \$99\.00\/mo, Growth \$199\.00\/mo, Authority \$399\.00\/mo\.$/);
  assert.match(pickerAddOns("spark", CATS)[0], /^Leads add-on: Leads Essentials \$49\.99\/mo \(50 leads\)\.$/);
  assert.equal(pickerAddOns("forge_hestia", CATS)[0], "More staff users: $15 a month each.");
  for (const k of PICKER_ORDER) assert.match(pickerAddOns(k, CATS).at(-1), /^Yearly saves 10% on the next step\.$/);
  assert.equal(hidePickerLine("Bank sync: $9.99/mo add-on"), true);
  assert.equal(hidePickerLine("Automatic bank sync: $9.99 a month add-on per bank login, after sign-up."), true);
  assert.equal(hidePickerLine("Automatic bank and card sync"), false, "the feature stays; only its amount goes");
  const stellaWords = JSON.stringify([PICKER_JOBS.stella, pickerTiers("stella", CATS), pickerAddOns("stella", CATS)]);
  assert.ok(!/\$9\.99/.test(stellaWords), "STELLA on the picker never says the bank sync price");
  assert.ok(pickerTiers("stella", CATS)[0].features.includes("Import statements (CSV, OFX, PDF)"));
  assert.equal(seePlansWords("arion"), "See all ARION plans and add-ons");
  assert.equal(seePlansWords("forge_hestia"), "See all HESTIA plans");
});

// ── W: the white label ──
test("W1 the address picks the record: Intelligent Analytics on its portal address, IDA AI on app.getida.ai, switch on or off", () => {
  assert.equal(whiteLabelKeyForHost("portal.intelligentanalyticsdm.com", {}), "ia");
  assert.equal(whiteLabelKeyForHost("app.getida.ai", {}), "ida");
  assert.equal(whiteLabelKeyForHost("portal.intelligentanalyticsdm.com", { VITE_BRAND_DEFAULT: "ida" }, "VITE_"), "ia", "the IA address keeps IA with the IDA switch on");
  assert.equal(whiteLabelKeyForHost("pricing.agency.test", { VITE_BRAND_HOSTS: "pricing.agency.test=ia" }, "VITE_"), "ia", "an agency's host is one setting line");
});

test("W2 the page's look comes from that record: IA's lockup, orange and white bar; IDA AI's mark with its name, Ultraviolet and Midnight bar", () => {
  const ia = pricingBrandLook(signInLookFor("ia", IA_BRAND), !!SIGN_IN_WHITE_LABELS.ia.logo);
  assert.equal(ia.name, IA_BRAND.platformName);
  assert.equal(ia.logo, "/ia-logo-i6-horizontal.svg");
  assert.equal(ia.showName, false, "IA's logo already says its name");
  assert.equal(ia.accent, "#EF6C33");
  assert.equal(ia.headerBg, "#FFFFFF");
  assert.equal(ia.link, "#0C4A60");
  const ida = pricingBrandLook(signInLookFor("ida", IDA_BRAND), !!SIGN_IN_WHITE_LABELS.ida.logo);
  assert.equal(ida.name, "IDA AI");
  assert.equal(ida.showName, true, "IDA AI's logo is the mark only");
  assert.equal(ida.accent, "#8B3DFF");
  assert.equal(ida.link, "#8B3DFF", "links on the light body take the button color, not the dark page's link color");
  assert.match(ida.headerBg, /#0F1630/);
});

test("W3 an agency record with no logo of its own still shows its name", () => {
  const look = { whiteLabelKey: "agency", name: "Summit Agency", logo: "/ida-lockup-horiz-on-light.svg", primary: "#123456", primaryHover: "#0F2A44",
    look: { theme: "light", background: "#FFFFFF", text: "#111111", muted: "#555555", link: "#123456", headingFont: "Inter" } };
  const out = pricingBrandLook(look, false);
  assert.equal(out.showName, true);
  assert.equal(out.accent, "#123456");
});

// ── J: the page in React ──
let dom, ui, idaUi;
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
let NodeMessageChannel;
const posts = [];
async function bundle(envVars, tag) {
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
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test", ...envVars }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `picker-${tag}-`));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { return await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
before(async () => {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing", virtualConsole: new VirtualConsole() });
  for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  NodeMessageChannel = globalThis.MessageChannel;
  globalThis.MessageChannel = class {
    constructor() {
      const port1 = { onmessage: null, close() {} };
      this.port1 = port1;
      this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
    }
  };
  globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
    const u = new URL(String(url), "http://localhost");
    let data;
    if (u.pathname.endsWith("/onboarding/checkout/catalog") || u.pathname.endsWith("/signup/catalog")) data = CATALOG[u.searchParams.get("product")];
    else if (u.pathname.endsWith("/signup/checkout-cart")) {
      posts.push(JSON.parse(init.body));
      data = { session_id: "free_test", checkout_url: "/pricing/onboarding?session_id=free_test", free: true, cart: [] };
    } else data = {};
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  ui = await bundle({}, "ia");
  // An IDA address: the host list points this one at IDA AI (the same setting a real host line uses).
  idaUi = await bundle({ VITE_BRAND_HOSTS: "localhost=ida" }, "ida");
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
const q = () => new URL(dom.window.location.href).searchParams;
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

test("J1 /pricing opens on the question, six job pills, the box and an empty note; the IA address wears IA", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    assert.match(host.querySelector("h1").textContent, /^What do you want to get done first\?$/);
    assert.deepEqual([...host.querySelectorAll("[data-job-pill]")].map((b) => b.getAttribute("data-job-pill")), [...PICKER_ORDER]);
    assert.match(host.querySelector("[data-job-search]").textContent, /Not sure\? Tell us what you do/);
    assert.match(host.querySelector("[data-picker-empty]").textContent, /Pick a job above/);
    const header = host.querySelector("[data-pricing-white-label]");
    assert.equal(header.getAttribute("data-pricing-white-label"), "ia", "localhost with the switch off is IA (as the sign-in)");
    assert.equal(header.querySelector("img").getAttribute("src"), "/ia-logo-i6-horizontal.svg");
    assert.match(header.querySelector("[data-pricing-sign-in]").textContent, /Already have an account\? Sign in/);
    assert.equal(host.querySelector("[data-job-picker]").style.getPropertyValue("--pp-accent"), "#EF6C33");
  } finally { unmount(); }
});

test("J2 typing what you do points at the job; its link opens the pane with the price and the start button on top", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await typeInto(host.querySelector("#pp-what-you-do"), "I mow lawns and send invoices");
    assert.match(host.querySelector("[data-job-hint]").textContent, /Looks like: Quote, schedule and get paid \(OLIVER\)/);
    await click(host.querySelector("[data-job-hit=oliver]"));
    const pane = host.querySelector("[data-pane=oliver]");
    assert.ok(pane, "OLIVER's pane");
    assert.match(pane.textContent, /OLIVER · Invoicing & Administration/);
    assert.match(pane.querySelector("[data-pane-price]").textContent, /^FreeNo monthly price\. Fees apply on payments received\. Paid plans from \$49\.99\/mo\. See fees$/);
    assert.equal(pane.querySelector("[data-see-fees]").getAttribute("href"), "/fees");
    assert.equal(pane.querySelector("[data-pane-start]").textContent, "Start OLIVER Free");
    assert.equal(host.querySelector("[data-job-pill=oliver]").getAttribute("aria-pressed"), "true");
    assert.match(host.querySelector("[data-job-bar]").textContent, /^Job: Quote, schedule and get paidChange$/, "the phone's Job bar");
  } finally { unmount(); }
});

test("J3 the three tabs: What it does, What you get to start, Plans and prices with every tier's card and the add-ons", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(host.querySelector("[data-job-pill=arion]"));
    const pane = () => host.querySelector("[data-pane=arion]");
    assert.match(pane().querySelector("[data-pane-body=does]").textContent, /Good for: Any business that needs a website/);
    await click(pane().querySelector("[data-pane-tab=start]"));
    assert.match(pane().querySelector("[data-pane-body=start]").textContent, /ARION Free: a free website.*Up to 5 pages in Website Studio/);
    await click(pane().querySelector("[data-pane-tab=plans]"));
    const plans = pane().querySelector("[data-pane-plans=arion]");
    assert.deepEqual([...plans.querySelectorAll("[data-plan-tier]")].map((b) => b.textContent), ["Free", "Standard", "Pro", "Business"]);
    await click(plans.querySelector("[data-plan-tier=pro]"));
    const card = pane().querySelector("[data-tier-card=pro]");
    assert.match(card.textContent, /ARION Pro\$99\.99\/mo/);
    assert.match(card.textContent, /Staging/);
    assert.match(pane().querySelector("[data-pane-addons]").textContent, /SEO add-on, beside any plan: Essentials \$99\.00\/mo/);
    assert.equal(pane().querySelector("[data-pane-see-plans]").textContent, "See all ARION plans and add-ons");
    await click(pane().querySelector("[data-pane-see-plans]"));
    assert.equal(q().get("platform"), "arion");
    assert.ok(host.querySelector("[data-testid=arion-free-card]"), "today's plan step: the ARION Free card");
    assert.match(host.textContent, /SEO add-on \(optional\)/, "and the SEO add-on row");
    await click(byText(host, "button", /Back to all platforms/));
    assert.ok(host.querySelector("[data-job-picker]"), "Back returns to the picker");
  } finally { unmount(); }
});

test("J4 Goes well with opens the other job; STELLA's pane never shows the bank sync price", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(host.querySelector("[data-job-pill=oliver]"));
    await click(byText(host.querySelector("[data-goes-well]"), "button", /Keep the books \(STELLA\)/));
    const pane = () => host.querySelector("[data-pane=stella]");
    assert.ok(pane(), "STELLA's pane");
    for (const t of ["does", "start", "plans"]) {
      await click(pane().querySelector(`[data-pane-tab=${t}]`));
      for (const tier of [...pane().querySelectorAll("[data-plan-tier]")]) {
        await click(tier);
        assert.ok(!/\$9\.99|bank sync: \$/i.test(pane().textContent), `no bank sync price (${t}, ${tier.textContent})`);
      }
      assert.ok(!/\$9\.99|bank sync: \$/i.test(pane().textContent), `no bank sync price (${t})`);
    }
  } finally { unmount(); }
});

test("J5 each start button opens the product's own way in: Free plans picked, ARION's free website, ARGUS and HESTIA plans", async () => {
  const start = async (k) => {
    go("/pricing");
    const m = ui.mount();
    await settle();
    await click(m.host.querySelector(`[data-job-pill=${k}]`));
    await click(m.host.querySelector(`[data-pane-start=${k}]`));
    return m;
  };
  let m = await start("spark");
  try {
    assert.equal(q().get("platform"), "spark"); assert.equal(q().get("plan"), "free");
    assert.ok(byText(m.host, "button", /^Start SPARK Free$/), "SPARK Free is picked");
  } finally { m.unmount(); }
  m = await start("oliver");
  try {
    assert.equal(q().get("platform"), "oliver");
    assert.ok(byText(m.host, "button", /Get started free/), "OLIVER Free is picked (not Standard)");
    await typeInto(m.host.querySelector("input[type=email]"), "owner@example.com");
    posts.length = 0;
    await click(byText(m.host, "button", /Get started free/));
    assert.deepEqual(posts[0].items, [{ product: "oliver", plan: "lite" }]);
  } finally { m.unmount(); }
  m = await start("stella");
  try { assert.ok(byText(m.host, "button", /^Start STELLA Free$/), "STELLA Free is picked"); } finally { m.unmount(); }
  m = await start("arion");
  try {
    assert.equal(q().get("plan"), "free");
    assert.match(m.host.textContent, /Start your free website/, "ARION Free's own screen");
  } finally { m.unmount(); }
  m = await start("argus");
  try { assert.equal(q().get("platform"), "argus"); assert.match(m.host.textContent, /Let ARGUS run the routine/); } finally { m.unmount(); }
  m = await start("forge_hestia");
  try { assert.equal(q().get("platform"), "forge_hestia"); assert.match(m.host.textContent, /One price for your whole organization\./); } finally { m.unmount(); }
});

test("J6 a product in Your plan: its pill says so and its button reads In your plan: edit; the cart and bundle stay above", async () => {
  go("/pricing?platform=oliver&plan=standard");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await click(byText(host, "button", /Add another platform/));
    assert.ok(host.querySelector("[data-job-picker]"));
    assert.match(host.textContent, /Your plan/, "the cart banner above the picker");
    assert.match(host.querySelector("[data-job-pill=oliver]").textContent, /OLIVER · In your plan/);
    await click(host.querySelector("[data-job-pill=oliver]"));
    assert.equal(host.querySelector("[data-pane-start=oliver]").textContent, "✓ In your plan: edit");
    await click(host.querySelector("[data-pane-start=oliver]"));
    assert.equal(q().get("platform"), "oliver");
    assert.equal(host.querySelector("[data-plan-price=standard]")?.closest("button")?.className.includes("shadow-md"), true, "Standard is still the pick");
  } finally { unmount(); }
});

test("J7 on an IDA address the same page wears IDA AI: the mark with its name, Ultraviolet buttons, the Midnight bar", async () => {
  go("/pricing");
  const m = idaUi.mount();
  try {
    for (let i = 0; i < 8; i++) await idaUi.act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    const header = m.host.querySelector("[data-pricing-white-label]");
    assert.equal(header.getAttribute("data-pricing-white-label"), "ida");
    assert.equal(header.querySelector("img").getAttribute("src"), "/ida-logo-hd-400.webp");
    assert.match(header.textContent, /IDA AI/);
    assert.equal(m.host.querySelector("[data-job-picker]").style.getPropertyValue("--pp-accent"), "#8B3DFF");
    assert.match(m.host.textContent, /IDA, the AI, comes with every plan\./);
  } finally { m.unmount(); }
});

// ── S: words and Gate B ──
test("S1 no em dash in any words the picker can put on screen", async () => {
  for (const f of ["src/pages/signup/JobPicker.tsx", "src/lib/pricingPicker.ts", "src/pages/signup/SignupPage.tsx"]) {
    const { code } = await esbuild.transform(read(f), { loader: "tsx", jsx: "automatic", charset: "utf8", legalComments: "none" });
    const hits = code.split("\n").filter((l) => l.includes(EM) && !/^\s*(\/\/|\/?\*)/.test(l));
    assert.deepEqual(hits, [], `${f} draws an em dash`);
  }
});

test("S2 Gate B: the How To says the job picker's words, has no dollar figures, and the help index was rebuilt with it", () => {
  const howto = read("src/help/howto/choose-your-plans.ts");
  for (const w of ["What do you want to get done first?", "Not sure? Tell us what you do", "What it does", "What you get to start", "Plans and prices", "See all plans and add-ons", "Goes well with", "Job bar", "agency's own portal address"]) {
    assert.ok(howto.includes(w), `How To names: ${w}`);
  }
  assert.ok(!/One card for each product: ARION/.test(howto), "the old grid step is gone");
  const hestia = read("src/help/howto/hestia-plans.ts");
  assert.match(hestia, /press Run my nonprofit, then See HESTIA plans/);
  for (const f of ["src/help/howto/choose-your-plans.ts", "src/help/howto/hestia-plans.ts"]) {
    const words = read(f).split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.ok(!/\$\s?\d/.test(words), `${f}: no dollar figures in help text`);
  }
  const index = read("src/help/helpIndex.json");
  assert.ok(index.includes("What do you want to get done first?"), "helpIndex.json carries the new words");
  assert.match(read("src/journeys/content/accountPages.ts"), /planStep\("plans_cards", "Start from the job"/);
});
