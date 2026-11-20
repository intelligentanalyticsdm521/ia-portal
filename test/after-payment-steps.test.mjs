// test/after-payment-steps.test.mjs - the page after payment (/pricing/onboarding), PLAN_IDA_WORK 9.1,
// Brandon's mockup knowledge-base/walks/MOCKUP_SELF_SERVE_FIXES_2026-11-10.html (refreshed 16 Nov 2026;
// its questions are open, so the Recommended answers are built and listed in the report):
//   screen 1  while the payment is being confirmed the page never guesses the product: "Your payment
//             went through. We are setting up your account." + "This usually takes under a minute.
//             This page moves on by itself as soon as it is ready." + Check again; it asks for up to
//             3 minutes, then keeps the button. (Before: 8 tries, about 16 seconds, then "Payment
//             received · OLIVER" for every buyer; the HESTIA agent saw the same label.)
//   Q4        a free sign-up waits with "We are setting up your account." and no payment line.
//   screen 2  a cart with SPARK and ARION: 1 Create your sign-in, 2 Your company, 3 Build your website
//             (ARION), 4 Open my portal (before: the cart's first product chose, so no website step).
//   D-FREE-SIGNUP-OPENS-ARION (live since 16 Nov 11:30Z): arion-api's session-info also answers a SPARK,
//             OLIVER, STELLA or ARGUS free sign-up (and names the product); that is not ARION Free.
//
// OnboardingFlow runs in React (jsdom); only fetch, the clock and the 3 second wait are faked.
//
// Mutations run when written (each turned this file red, then was put back):
//   M1 the old give-up: after 8 tries show the company form (no waiting)            -> W1
//   M2 isArionSessionInfo accepts any answer with an email                          -> R1
//   M3 routeFor by the first product only                                           -> C1
//   M4 waitingWords: the paid line for a free sign-up                               -> W2
//   M5 productLabel falls back to 'OLIVER'                                          -> W3
//   M6 createSignupComplete returns a 202 answer as done                            -> P1
//   M7 the cart flow draws the website build before "Your company" is done          -> C1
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing/onboarding", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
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

// The clock: the page's 3 second wait runs at once and moves the clock 3 seconds.
const realNow = Date.now;
const realSetTimeout = globalThis.setTimeout;
let clock = realNow();
Date.now = () => clock;
globalThis.setTimeout = dom.window.setTimeout = (fn, ms, ...a) => {
  if (ms === 3000) { clock += 3000; return realSetTimeout(fn, 0, ...a); }
  return realSetTimeout(fn, ms, ...a);
};

// The APIs, per test.
let answers = {};
const calls = [];
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
  const u = new URL(String(url), "http://localhost");
  calls.push({ path: u.pathname, search: u.search, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null });
  for (const [suffix, fn] of Object.entries(answers)) if (u.pathname.endsWith(suffix)) return fn(u, init);
  return reply(404, { error: { message: "not found" } });
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { OnboardingFlow } from "./src/pages/signup/OnboardingFlow.tsx";
        export * from "./src/pages/signup/afterPayment.ts";
        export { createSignupComplete } from "./src/lib/signupCheckout.ts";
        export { act };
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "after-payment-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  Date.now = realNow;
  globalThis.setTimeout = realSetTimeout;
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async (n = 10) => { for (let i = 0; i < n; i++) await ui.act(async () => { await new Promise((r) => realSetTimeout(r, 0)); }); };
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const go = (url) => { dom.window.history.replaceState(null, "", url); sessionStorage.clear(); localStorage.clear(); };
const sessionAsks = () => calls.filter((c) => c.path.endsWith("/signup/session")).length;
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}
const PENDING = () => reply(202, { data: { status: "pending" } });
const intent = (o) => () => reply(200, { data: { email: "owner@example.com", plan: "standard", billing_cycle: "monthly", status: "paid", tenant_id: null, cart_products: null, ...o } });

/* ── Screen 1: the waiting page ───────────────────────────────────────────── */

test("W1 a slow payment: the waiting words and Check again, never OLIVER; it asks for 3 minutes (not 8 tries), keeps the button, and moves on to the real product", async () => {
  go("/pricing/onboarding?session_id=cs_test_slow");
  calls.length = 0;
  let landed = false;
  answers = { "/signup/session": () => (landed ? intent({ product: "spark", cart_products: "spark" })() : PENDING()) };
  const { host, unmount } = ui.mountFlow();
  try {
    await settle(20);
    const box = host.querySelector("[data-testid=after-payment-waiting]");
    assert.ok(box, "the waiting page");
    assert.match(box.textContent, /^Your payment went through\. We are setting up your account\./);
    assert.match(box.textContent, /This usually takes under a minute\. This page moves on by itself as soon as it is ready\./);
    assert.ok(byText(host, "button", /^Check again$/));
    assert.doesNotMatch(host.textContent, /OLIVER|Tell us about your business/);
    // Well past the old 8 tries (16 seconds): still waiting, still no product guessed.
    for (let i = 0; i < 6 && sessionAsks() < 12; i++) await settle(20);
    assert.ok(sessionAsks() >= 12, `asked ${sessionAsks()} times`);
    assert.ok(host.querySelector("[data-testid=after-payment-waiting]"), "still the waiting page after more than 8 tries");
    assert.doesNotMatch(host.textContent, /OLIVER/);
    // 3 minutes: it stops asking by itself and keeps the button.
    for (let i = 0; i < 40 && host.querySelector("[data-gave-up='1']") === null; i++) await settle(20);
    assert.ok(host.querySelector("[data-gave-up='1']"), "stopped asking after 3 minutes");
    const asked = sessionAsks();
    assert.ok(asked >= 55 && asked <= 65, `about one ask every 3 seconds for 3 minutes (${asked})`);
    await settle(20);
    assert.equal(sessionAsks(), asked, "no more asking by itself");
    // Check again: one ask; the payment has landed now, so the real product's step.
    landed = true;
    await click(byText(host, "button", /^Check again$/));
    await settle(10);
    assert.equal(sessionAsks(), asked + 1);
    assert.match(host.textContent, /Payment received · SPARK/);
    assert.match(host.textContent, /Tell us about your business/);
  } finally { unmount(); }
});

test("W2 a free sign-up waits with 'We are setting up your account.' and no payment line (question 4, Recommended)", async () => {
  go("/pricing/onboarding?session_id=free_0123456789abcdef0123456789abcdef");
  calls.length = 0;
  answers = { "/signup/session": PENDING, "/onboarding/session-info": () => reply(404, { error: { message: "not found" } }) };
  const { host, unmount } = ui.mountFlow();
  try {
    await settle(20);
    const box = host.querySelector("[data-testid=after-payment-waiting]");
    assert.ok(box);
    assert.match(box.textContent, /^We are setting up your account\./);
    assert.doesNotMatch(box.textContent, /payment|paid/i);
    assert.match(box.textContent, /This page moves on by itself as soon as it is ready\./);
    assert.ok(byText(host, "button", /^Check again$/));
  } finally { unmount(); }
  assert.deepEqual(ui.waitingWords("cs_test_x").title, "Your payment went through. We are setting up your account.");
  assert.deepEqual(ui.waitingWords("free_x").title, "We are setting up your account.");
});

test("W3 the label names the product bought, never OLIVER by default (a product this page has no name for says 'Payment received')", async () => {
  for (const [product, want] of [["stella", /Payment received · STELLA/], ["argus", /Payment received · ARGUS/], ["forge_hestia", /Payment received/]]) {
    go(`/pricing/onboarding?session_id=cs_test_${product}`);
    calls.length = 0;
    answers = { "/signup/session": intent({ product, cart_products: product }) };
    const { host, unmount } = ui.mountFlow();
    try {
      await settle(20);
      assert.match(host.textContent, want, product);
      assert.match(host.textContent, /Tell us about your business/, product);
      assert.doesNotMatch(host.textContent, /OLIVER/, product);
    } finally { unmount(); }
  }
});

/* ── Free sign-ups: D-FREE-SIGNUP-OPENS-ARION ─────────────────────────────── */

test("R1 SPARK Free, OLIVER Free, STELLA Free, ARGUS Free: 'Tell us about your business', never the ARION website steps (arion-api names their product)", async () => {
  const words = { spark: /SPARK Free · no card needed/, oliver: /OLIVER Free · no card needed/, stella: /STELLA Free · no card needed/, argus: /ARGUS Free · no card needed/ };
  for (const product of ["spark", "oliver", "stella", "argus"]) {
    const sid = `free_${product.padEnd(32, "0")}`;
    go(`/pricing/onboarding?session_id=${sid}`);
    calls.length = 0;
    answers = {
      // What arion-api answers for any product's free intent (routes/onboarding/session-info.js, the core.signup_intent fallback).
      "/onboarding/session-info": () => reply(200, { data: { email: "owner@example.com", product, plan: { key: "lite", name: "Free" } } }),
      "/signup/session": intent({ product, plan: "lite", cart_products: product }),
    };
    const { host, unmount } = ui.mountFlow();
    try {
      await settle(20);
      assert.match(host.textContent, /Tell us about your business/, product);
      assert.match(host.textContent, words[product], product);
      assert.doesNotMatch(host.textContent, /Your free website|ARION Free|create your sign-in/i, product);
    } finally { unmount(); }
  }
  assert.equal(ui.isArionSessionInfo({ email: "a@b.c" }), true, "an ARION row names no product");
  assert.equal(ui.isArionSessionInfo({ email: "a@b.c", product: "arion" }), true);
  assert.equal(ui.isArionSessionInfo({ email: "a@b.c", product: "spark" }), false);
  assert.equal(ui.isArionSessionInfo({ product: "arion" }), false, "no email, nothing to go on");
});

test("R2 ARION alone: the sign-in and website steps (no company step, no row of cart steps)", async () => {
  go("/pricing/onboarding?session_id=cs_test_arion");
  calls.length = 0;
  answers = {
    "/signup/session": intent({ product: "arion", cart_products: "arion", plan: "pro" }),
    "/onboarding/session-info": () => reply(200, { data: { email: "owner@example.com", plan: { name: "Pro" } } }),
    "/onboarding/build/verified": () => reply(200, { data: { verified: false } }),
  };
  const { host, unmount } = ui.mountFlow();
  try {
    await settle(30);
    assert.ok(host.querySelector("[data-testid=signin-first]"), "First, create your sign-in");
    assert.ok(!host.querySelector("[data-testid=cart-steps]"));
    assert.doesNotMatch(host.textContent, /Tell us about your business/);
  } finally { unmount(); }
});

/* ── Screen 2: a cart with ARION ───────────────────────────────────────────── */

test("C1 SPARK first, ARION second: 1 Create your sign-in, 2 Your company, 3 Build your website (ARION), 4 Open my portal, in that order", async () => {
  go("/pricing/onboarding?session_id=cs_test_cart");
  calls.length = 0;
  let verified = false;
  answers = {
    "/signup/session": intent({ product: "spark", cart_products: "spark,arion", plan: "standard" }),
    "/onboarding/session-info": () => reply(200, { data: { email: "owner@example.com", plan: { name: "Pro" } } }),
    "/onboarding/build/verified": () => reply(200, { data: { verified } }),
    "/signup/complete": () => reply(200, { data: { tenant_id: "T1", product: "spark" } }),
    "/onboarding/build/prefill": () => reply(503, { error: { message: "later" } }),
  };
  const { host, unmount } = ui.mountFlow();
  try {
    await settle(30);
    const steps = () => [...host.querySelectorAll("[data-testid=cart-steps] li")].map((li) => li.textContent);
    const on = () => host.querySelector("[data-testid=cart-steps] li[data-on='1']")?.textContent;
    assert.deepEqual(steps(), ["1 Create your sign-in", "2 Your company", "3 Build your website (ARION)", "4 Open my portal"]);
    assert.equal(on(), "1 Create your sign-in");
    assert.ok(host.querySelector("[data-testid=signin-first]"), "the sign-in comes first");
    assert.doesNotMatch(host.textContent, /Tell us about your business/);
    // The sign-in is made: the company profile, once, naming the whole cart.
    verified = true;
    dom.window.dispatchEvent(new dom.window.Event("focus"));
    await settle(30);
    assert.equal(on(), "2 Your company");
    assert.match(host.textContent, /Payment received · SPARK \+ ARION/);
    assert.match(host.textContent, /Tell us about your business/);
    assert.ok(!calls.some((c) => c.path.endsWith("/onboarding/build/prefill")), "the website build waits for Your company");
    await typeInto(host.querySelector("input[placeholder='Your business name']"), "Summit Lawn");
    await click(byText(host, "button", /Finish setup/));
    await settle(30);
    const done = calls.find((c) => c.path.endsWith("/signup/complete"));
    assert.equal(done.body.session_id, "cs_test_cart");
    assert.equal(done.body.profile.businessName, "Summit Lawn");
    // Then the website build (ARION), no sign-in redirect and no "You're all set" page.
    assert.equal(on(), "3 Build your website (ARION)");
    assert.doesNotMatch(host.textContent, /You're all set|Tell us about your business/);
    assert.ok(calls.some((c) => c.path.endsWith("/onboarding/build/prefill")), "the website build starts");
  } finally { unmount(); }
  assert.equal(ui.routeFor({ product: "spark", cart_products: "spark,arion" }), "cart");
  assert.equal(ui.routeFor({ product: "arion", cart_products: "arion,stella" }), "cart");
  assert.equal(ui.routeFor({ product: "arion", cart_products: "arion" }), "arion");
  assert.equal(ui.routeFor({ product: "oliver", cart_products: "oliver,spark" }), "product");
  assert.equal(ui.productsLine(["spark", "arion"]), "SPARK + ARION");
});

test("C2 a cart whose company step is already done (back from the email link): straight to Build your website", async () => {
  go("/pricing/onboarding?session_id=cs_test_cart2");
  calls.length = 0;
  answers = {
    "/signup/session": intent({ product: "oliver", cart_products: "oliver,arion", status: "consumed", tenant_id: "T1" }),
    "/onboarding/session-info": () => reply(200, { data: { email: "owner@example.com", plan: { name: "Pro" } } }),
    "/onboarding/build/verified": () => reply(200, { data: { verified: true } }),
    "/onboarding/build/prefill": () => reply(503, { error: { message: "later" } }),
  };
  const { host, unmount } = ui.mountFlow();
  try {
    await settle(30);
    assert.equal(host.querySelector("[data-testid=cart-steps] li[data-on='1']")?.textContent, "3 Build your website (ARION)");
    assert.doesNotMatch(host.textContent, /Tell us about your business/);
  } finally { unmount(); }
});

/* ── The finish ────────────────────────────────────────────────────────────── */

test("P1 /signup/complete answering 202 (still landing) is not done: the form asks again", async () => {
  answers = { "/signup/complete": () => reply(202, { error: "arion_setup_pending", message: "Your website is still being set up." }) };
  await assert.rejects(ui.createSignupComplete("cs_test_p", { businessName: "X" }), /pending/);
  answers = { "/signup/complete": () => reply(200, { data: { tenant_id: "T1", product: "spark" } }) };
  assert.equal((await ui.createSignupComplete("cs_test_p", { businessName: "X" })).tenant_id, "T1");
});

test("P2 the words: no em or en dashes, no 'tenant', American spelling on the new screens", () => {
  const src = read("src/pages/signup/afterPayment.ts");
  const words = [...src.matchAll(/'([^']*)'/g)].map((m) => m[1]).join(" ");
  assert.doesNotMatch(words, /[–—]/);
  assert.doesNotMatch(words, /tenant/i);
  const flow = read("src/pages/signup/OnboardingFlow.tsx");
  const wait = flow.slice(flow.indexOf("export function WaitingForPayment"), flow.indexOf("function ArionCartFlow"));
  assert.doesNotMatch(wait, /[–—]/);
});
