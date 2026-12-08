// test/signup-page-words.test.mjs: DEFECT 11 Nov 2026 (seen clicking Ask IDA > Start free on dev).
// The Portal sign-up page (/pricing) said "Start with one. Add more later — bundle 2 or more
// platforms and save 5%" (an em dash; Brandon's rule: no em dashes on screen), and the same
// dashes ran through the rest of the sign-up flow (plan pages, set-up form, set-up progress,
// the waitlist box). Prices: the cards show the live catalog (oliver-api /signup/catalog, which
// reads the Stripe prices), never a number written into the page; with the approved prices in
// the catalog (Free $0, Standard $49.99, Pro $99.99, Business $199.99) the cards read what
// getida.ai Pricing reads.
//
// SignupPage runs in React (jsdom) at /pricing; only fetch is faked (the catalogs and the
// sign-up call). When this line has the Talk to IDA demo hand-off (src/lib/demoVisit.ts), the
// last test clicks the free sign-up from /pricing?demo=<visit> and reads the request body.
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
const HAS_DEMO = fs.existsSync(new URL("src/lib/demoVisit.ts", ROOT));
const VISIT = "38a9b1ca-163d-48d6-9641-3a7ffbd1c261";
const EM = String.fromCharCode(0x2014); // the em dash

// Every screen of the self-serve sign-up flow.
const SIGNUP_FILES = [
  "src/pages/signup/SignupPage.tsx",
  "src/pages/signup/OnboardingFlow.tsx",
  "src/pages/signup/ProvisioningStatus.tsx",
  "src/lib/signupCart.ts", // the Payments pitch the plan page draws
];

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

// The catalogs as they read once the approved prices are in Stripe (SCOPE_*_CATALOG_2026-11-10).
const env = (m) => ({ monthly_usd: m, annual_usd: null, annual_per_month_usd: null, annual_savings_pct: null });
const PLANS = (product) => [
  { key: "standard", name: "Standard", description: "", features: [], product, pricing: env(49.99), monthly_usd: 49.99 },
  { key: "pro", name: "Pro", description: "", features: [], product, pricing: env(99.99), monthly_usd: 99.99 },
  { key: "business", name: "Business", description: "", features: [], product, pricing: env(199.99), monthly_usd: 199.99 },
];
const CATALOG = {
  arion: { plans: PLANS("arion") },
  oliver: { product: "oliver", plans: [{ key: "lite", name: "Payments", description: "Free.", features: [], product: "oliver", pricing: env(0), monthly_usd: 0, free: true }, ...PLANS("oliver")] },
  spark: { product: "spark", volumes: [{ key: "standard_5k", volume: "5k", name: "Standard 5k", pricing: env(49.99), monthly_usd: 49.99 }], featureAddons: {}, leads: {} },
  stella: { product: "stella", plans: PLANS("stella") },
  // ARGUS (15 Nov 2026): ARGUS Free first, then the paid plans.
  argus: { product: "argus", plans: [{ key: "lite", name: "Free", description: "With every IDA account.", features: [], product: "argus", pricing: env(0), monthly_usd: 0, free: true }, ...PLANS("argus")] },
  // HESTIA for Nonprofits (16 Nov 2026): getida.ai's Standard $175, Pro $275, Premium $395.
  forge_hestia: { product: "forge_hestia", plans: [175, 275, 395].map((m, i) => ({ key: ["standard", "pro", "premium"][i], name: ["Standard", "Pro", "Premium"][i], description: "", features: [], product: "forge_hestia", pricing: env(m), monthly_usd: m })) },
};
const posts = [];
globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
  const u = new URL(String(url), "http://localhost");
  let data;
  if (u.pathname.endsWith("/onboarding/checkout/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/catalog")) data = CATALOG[u.searchParams.get("product")];
  else if (u.pathname.endsWith("/signup/checkout-cart")) {
    posts.push(JSON.parse(init.body));
    data = { session_id: "free_test", checkout_url: "/pricing/onboarding?session_id=free_test", free: true, cart: [] };
  } else data = {};
  return { ok: true, status: 200, json: async () => ({ data }) };
};

let ui;
before(async () => {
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "signup-words-"));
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

test("no em dash in any words the sign-up flow can put on screen (comments are not on screen)", async () => {
  for (const f of SIGNUP_FILES) {
    const src = fs.readFileSync(new URL(f, ROOT), "utf8");
    // esbuild drops the comments; what is left is code and the words it draws.
    const { code } = await esbuild.transform(src, { loader: "tsx", jsx: "automatic", charset: "utf8", legalComments: "none" });
    // (a comment esbuild keeps inside an expression is still a comment line)
    const hits = code.split("\n").filter((l) => l.includes(EM) && !/^\s*(\/\/|\/?\*)/.test(l));
    assert.deepEqual(hits, [], `${f} draws an em dash`);
  }
});

// 8 Dec 2026: the platform cards became the job picker (JobPicker.tsx); each pane reads the same catalogs.
test("/pricing: the job picker reads the catalog, says no em dash, and matches getida.ai when the catalog has the approved prices", async () => {
  go("/pricing");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    assert.match(host.textContent, /Start with one and add more later: bundle 2 or more platforms and save 5%\./);
    const pane = async (k) => { await click(host.querySelector(`[data-job-pill=${k}]`)); return host.querySelector(`[data-pane=${k}]`); };
    for (const k of ["arion", "spark", "stella"]) {
      const p = await pane(k);
      assert.match(p.querySelector("[data-pane-price]").textContent, /Paid plans from \$49\.99\/mo/, `${k} reads the catalog's lowest price`);
      assert.ok(!p.textContent.includes(EM), `${k}: no em dash`);
    }
    assert.match((await pane("oliver")).querySelector("[data-pane-price]").textContent, /^Free/);
    // ARGUS is bought here (15 Nov 2026); FORGE's HESTIA too (16 Nov 2026), its other lines book a discovery call; nothing waits for 2027.
    const argus = await pane("argus");
    assert.match(argus.querySelector("[data-pane-price]").textContent, /Free.*With every IDA account/);
    assert.match(argus.textContent, /Add ARGUS to my plan/);
    assert.match(host.querySelector("[data-card-secondary=forge]").textContent, /Book a discovery call/);
    assert.match((await pane("forge_hestia")).querySelector("[data-pane-price]").textContent, /\$175\.00\/mo/, "HESTIA reads its lowest price from the catalog");
    const text = host.textContent;
    assert.ok(!text.includes(EM), "no em dash on the page");
    assert.ok(!/2027|Get notified|Proposal-based/.test(text), "no launch waitlist words");
    assert.ok(!/\$19\.99/.test(text), "no price the catalog does not hold");
    assert.ok(!/Loading price/.test(text), "every pane has finished loading");
  } finally { unmount(); }
});

test("/pricing?platform=oliver: the plan page says no em dash", async () => {
  go("/pricing?platform=oliver");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    assert.match(host.textContent, /Pick a plan \(OLIVER Free has no monthly price\), a quick setup, and you can send your first invoice\./);
    const i = host.textContent.indexOf(EM);
    assert.equal(i, -1, `em dash in: ${host.textContent.slice(Math.max(0, i - 60), i + 40)}`);
  } finally { unmount(); }
});

test("Ask IDA > Start free: /pricing?demo=<visit> -> free OLIVER sign-up sends the visit as demo_visit_id", { skip: !HAS_DEMO && "this line has no demo hand-off (src/lib/demoVisit.ts)" }, async () => {
  go(`/pricing?demo=${VISIT.toUpperCase()}`);
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    assert.equal(dom.window.location.search, "", "the visit id is taken off the address bar");
    assert.equal(sessionStorage.getItem("iadm.signup.demoVisit.v1"), VISIT, "and kept for this tab, lower-cased");
    await click(host.querySelector("[data-job-pill=oliver]"));
    await click(byText(host, "button", /Start OLIVER Free/));
    await click(host.querySelector("[data-plan-price=lite]").closest("button"));
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    await click(byText(host, "button", /Get started free/));
    assert.equal(posts.length, 1, "one sign-up call");
    assert.equal(posts[0].demo_visit_id, VISIT, "the sign-up carries the demo visit");
    assert.deepEqual(posts[0].items, [{ product: "oliver", plan: "lite" }]);
  } finally { unmount(); }
});
