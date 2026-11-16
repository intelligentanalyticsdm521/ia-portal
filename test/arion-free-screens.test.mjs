// test/arion-free-screens.test.mjs - the ARION Free screens, built to the approved mockup
// (knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, Brandon 16 Nov 2026):
//   screen 1  "Start your free website" (pages/signup/FreeWebsiteSignup.tsx): opened by
//             ?platform=arion&plan=free (the getida.ai ARION Free button) and by the Free card's
//             Start free; it sends arion-api POST /onboarding/free-site with the person check's
//             answer and the hidden field, never the paid cart.
//   screen 3  "Report a website" (pages/public/ReportSitePage.tsx) at /report-site?site=<label>.
//   screen 4  Founder > Free websites (pages/admin/FreeWebsitesPage.tsx): the mockup's columns
//             and buttons, founder-only route, Platform admin tile.
//   lib/robotCheck.ts solves a real PBKDF2 challenge the way arion-api checks it.
//
// SignupPage and ReportSitePage run in React (jsdom); only fetch is faked.
// Mutation-checked when written (each turned this file red, then was put back): see the list at
// the end of this file.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing", virtualConsole: new VirtualConsole() });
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

const env = (m, y = null) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: y == null ? null : Math.round((y / 12) * 100) / 100, annual_savings_pct: y == null ? null : 10 });
const ARION = {
  plans: [
    { key: "lite", name: "Lite", description: "", features: [], product: "arion", pricing: env(19.99, 215.89), monthly_usd: 19.99 },
    { key: "standard", name: "Standard", description: "", features: [], product: "arion", pricing: env(49.99, 539.89), monthly_usd: 49.99 },
    { key: "pro", name: "Pro", description: "", features: [], product: "arion", pricing: env(99.99, 1079.89), monthly_usd: 99.99 },
    { key: "business", name: "Business", description: "", features: [], product: "arion", pricing: env(199.99, 2159.89), monthly_usd: 199.99 },
  ],
  seoAddons: null,
};
const calls = [];
let signupAnswer = { status: 201, body: { data: { sessionId: "free_t", label: "summitlawn", next: "/pricing/onboarding?session_id=free_t", verifyEmail: true } } };
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
  const u = new URL(String(url), "http://localhost");
  calls.push({ path: u.pathname, search: u.search, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null });
  if (u.pathname.endsWith("/onboarding/checkout/catalog")) return reply(200, { data: ARION });
  if (u.pathname.endsWith("/public/free-sites/challenge")) return reply(204, null);
  if (u.pathname.endsWith("/onboarding/session-info")) return u.searchParams.get("session_id") === "free_t" ? reply(200, { data: { email: "af1116-owner@example.com", plan: { name: "Lite" } } }) : reply(404, { error: { message: "not found" } });
  if (u.pathname.endsWith("/onboarding/free-site/address")) {
    const label = u.searchParams.get("label");
    return reply(200, { data: label === "taken" ? { label, available: false, problem: "Another website has that address. Try another." } : { label, address: `${label}.idasites.com`, available: true, problem: null } });
  }
  if (u.pathname.endsWith("/onboarding/free-site")) return reply(signupAnswer.status, signupAnswer.body);
  if (u.pathname.endsWith("/public/free-sites/report")) return reply(202, { data: { received: true } });
  if (u.pathname.endsWith("/signup/checkout-cart")) return reply(200, { data: { session_id: "cs_test_t", checkout_url: "/x", cart: [] } });
  return reply(200, { data: {} });
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { SignupPage } from "./src/pages/signup/SignupPage.tsx";
        import { ReportSitePage } from "./src/pages/public/ReportSitePage.tsx";
        import { OnboardingFlow } from "./src/pages/signup/OnboardingFlow.tsx";
        export { freeNextAddress } from "./src/pages/signup/FreeWebsiteSignup.tsx";
        export { readSignupLink } from "./src/lib/signupLink.ts";
        export { solveChallenge, TRAP_FIELD } from "./src/lib/robotCheck.ts";
        export { suggestLabel, siteAddressFrom } from "./src/lib/freeSitesApi.ts";
        export { whenWords, takenDownWords } from "./src/pages/admin/FreeWebsitesPage.tsx";
        export { act };
        function mountOf(C) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(C)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export const mount = () => mountOf(SignupPage);
        export const mountReport = () => mountOf(ReportSitePage);
        export const mountFlow = () => mountOf(OnboardingFlow);
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arion-free-"));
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
const wait = async (ms) => { await ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); }); await settle(); };
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const go = (url) => { dom.window.history.replaceState(null, "", url); sessionStorage.clear(); localStorage.clear(); };
async function setValue(el, value) {
  const proto = el.tagName === "SELECT" ? dom.window.HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? dom.window.HTMLTextAreaElement.prototype : dom.window.HTMLInputElement.prototype;
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new dom.window.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  });
  await settle();
}

/* ── The link ─────────────────────────────────────────────────────────────── */

test("F1 ?platform=arion&plan=free is ARION Free (its own screen); no other product or plan is", () => {
  const l = ui.readSignupLink;
  assert.equal(l("?platform=arion&plan=free&billing=monthly").arionFree, true);
  assert.equal(l("?platform=arion&plan=FREE").arionFree, true);
  assert.equal(l("?platform=arion&plan=pro").arionFree, false);
  assert.equal(l("?platform=arion").arionFree, false);
  assert.equal(l("?platform=spark&plan=free").arionFree, false);
  assert.equal(l("?platform=arion&plan=free").plan, null, "never a cart plan");
});

/* ── Screen 1 ─────────────────────────────────────────────────────────────── */

test("F2 ARION plan=free opens 'Start your free website' with the mockup's rows, not ARION Standard", async () => {
  go("/pricing?platform=arion&plan=free");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const form = host.querySelector("[data-testid=free-signup-form]");
    assert.ok(form, "the free sign-up screen");
    const t = form.textContent;
    for (const words of ["Start your free website", "Your email", "You sign in with this. We send a code to it before your website goes live.", "Business name", "Your free address", ".idasites.com", "A quick check that you are a person runs in the background (nothing to click).", "Start free"]) {
      assert.ok(t.includes(words), `shows: ${words}`);
    }
    assert.ok(!/Standard|\$49\.99|Continue to checkout/.test(host.textContent), "not the paid plans");
  } finally { unmount(); }
});

test("F3 the address follows the business name, says it is yours, and Start free sends the free sign-up with the hidden field empty", async () => {
  go("/pricing?platform=arion&plan=free");
  calls.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await setValue(host.querySelector("#free-email"), "owner@summitlawn.com");
    await setValue(host.querySelector("#free-business"), "Summit Lawn");
    assert.equal(host.querySelector("#free-label").value, "summitlawn");
    await wait(450);
    assert.equal(host.querySelector("[data-testid=free-address-answer]")?.textContent, "summitlawn.idasites.com is yours.");
    const trap = host.querySelector(`input[name=${ui.TRAP_FIELD}]`);
    assert.ok(trap, "the hidden field is on the form");
    assert.equal(trap.tabIndex, -1, "out of the tab order");
    assert.equal(trap.closest("[aria-hidden=true]") != null, true, "hidden from screen readers");
    await click(byText(host, "button", /^Start free$/));
    await settle(20);
    const post = calls.find((c) => c.path.endsWith("/onboarding/free-site") && c.method === "POST");
    assert.ok(post, "POST /onboarding/free-site");
    assert.deepEqual([post.body.email, post.body.businessName, post.body.label, post.body.company_website], ["owner@summitlawn.com", "Summit Lawn", "summitlawn", ""]);
    assert.ok("altcha" in post.body, "the person check's answer travels with it");
    assert.ok(!calls.some((c) => c.path.endsWith("/signup/checkout-cart")), "never the paid cart");
  } finally { unmount(); }
});

test("F4 the server's words show under the form (one free website per email; a taken address)", async () => {
  go("/pricing?platform=arion&plan=free");
  signupAnswer = { status: 409, body: { error: { code: "ALREADY_HAS_SITE", message: "This email already has a website with us. Sign in to see it.", status: 409 } } };
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await setValue(host.querySelector("#free-email"), "owner@summitlawn.com");
    await setValue(host.querySelector("#free-label"), "taken");
    await wait(450);
    assert.equal(host.querySelector("[data-testid=free-address-answer]")?.textContent, "Another website has that address. Try another.");
    await setValue(host.querySelector("#free-label"), "summitlawn");
    await wait(450);
    await click(byText(host, "button", /^Start free$/));
    await settle(20);
    assert.equal(host.querySelector("[data-testid=free-signup-error]")?.textContent, "This email already has a website with us. Sign in to see it.");
  } finally {
    unmount();
    signupAnswer = { status: 201, body: { data: { sessionId: "free_t", label: "summitlawn", next: "/pricing/onboarding?session_id=free_t", verifyEmail: true } } };
  }
});

test("F5 the ARION plans show Free first with Start free; it opens the free screen; the old paid Lite row is not offered", async () => {
  go("/pricing?platform=arion");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const card = host.querySelector("[data-testid=arion-free-card]");
    assert.ok(card, "the Free card");
    assert.match(card.textContent, /\$0\.00/);
    assert.ok(!/\$19\.99/.test(host.textContent), "the paid Lite price is never shown as an ARION plan");
    await click(card.querySelector("[data-testid=arion-start-free]"));
    assert.ok(host.querySelector("[data-testid=free-signup-form]"), "Start free opens screen 1");
    assert.equal(new URL(dom.window.location.href).searchParams.get("plan"), "free");
    await click(byText(host, "button", /ARION plans/));
    assert.ok(host.querySelector("[data-testid=arion-free-card]"), "back to the ARION plans");
  } finally { unmount(); }
});

test("F11 after Start free: the ARION website steps, never OLIVER's 'Payment received' form (oliver-api never hears of the session)", async () => {
  assert.equal(ui.freeNextAddress("/pricing/onboarding?session_id=free_t", "free_t"), "/pricing/onboarding?session_id=free_t&product=arion");
  assert.equal(ui.freeNextAddress("/pricing/onboarding?session_id=free_t&product=arion", "free_t"), "/pricing/onboarding?session_id=free_t&product=arion");
  assert.equal(ui.freeNextAddress(null, "free_t"), "/pricing/onboarding?session_id=free_t&product=arion");
  // free_u: arion-api has not answered for it yet (404 here); product=arion alone still opens the ARION steps.
  for (const url of ["/pricing/onboarding?session_id=free_t&product=arion", "/pricing/onboarding?session_id=free_t", "/pricing/onboarding?session_id=free_u&product=arion"]) {
    // The second is the return from sign-in (setupReturnPath carries no product): arion-api knows the session.
    go(url);
    calls.length = 0;
    const { host, unmount } = ui.mountFlow();
    try {
      await settle(20);
      assert.ok(!calls.some((c) => c.path.endsWith("/signup/session")), `${url}: oliver-api is not asked about an ARION free session`);
      assert.match(host.textContent, /Your free website/);
      assert.match(host.textContent, /ARION Free/);
      assert.doesNotMatch(host.textContent, /Payment received|OLIVER/);
    } finally { unmount(); }
  }
});

/* ── Screen 3 ─────────────────────────────────────────────────────────────── */

test("F6 Report this site: the badge's link fills the address; the mockup's rows; Send report; the thank-you words", async () => {
  go("/report-site?site=summitlawn");
  calls.length = 0;
  const { host, unmount } = ui.mountReport();
  try {
    await settle();
    const form = host.querySelector("[data-testid=report-site-form]");
    const t = form.textContent;
    for (const words of ["Report a website", "Website", "What is wrong", "Also: a scam, harmful downloads, spam, pretends to be another business, illegal, adult content, hate, something else.", "Tell us more (optional)", "Your email (optional)", "Only if you want us to tell you what we did.", "Send report"]) {
      assert.ok(t.includes(words), `shows: ${words}`);
    }
    assert.equal(host.querySelector("#report-site").value, "summitlawn.idasites.com");
    const options = [...host.querySelectorAll("#report-reason option")].map((o) => o.value).filter(Boolean);
    assert.deepEqual(options, ["phishing", "scam", "malware", "spam", "impersonation", "illegal", "adult", "hate", "other"], "the server's reasons, in order");
    assert.ok(host.querySelector(`input[name=${ui.TRAP_FIELD}]`), "the hidden field");
    await setValue(host.querySelector("#report-reason"), "phishing");
    await setValue(host.querySelector("#report-details"), "It looks like my bank's sign-in page.");
    await click(byText(host, "button", /^Send report$/));
    await settle(20);
    const post = calls.find((c) => c.path.endsWith("/public/free-sites/report"));
    assert.deepEqual([post.body.site, post.body.reason, post.body.details, post.body.company_website], ["summitlawn.idasites.com", "phishing", "It looks like my bank's sign-in page.", ""]);
    assert.equal(host.querySelector("[data-testid=report-site-thanks]")?.textContent.includes("Thank you. We look at every report."), true);
  } finally { unmount(); }
});

/* ── Screen 4 and the routes ──────────────────────────────────────────────── */

test("F7 Founder > Free websites: the mockup's columns and buttons, founder-only route, Platform admin tile", () => {
  const page = read("src/pages/admin/FreeWebsitesPage.tsx");
  for (const col of ["Website", "Why", "When", "State", "Reports"]) assert.match(page, new RegExp(`<th[^>]*>${col}</th>`), `column ${col}`);
  for (const b of ["Take down", "Dismiss", "Looks fine", "See the page", "Put back", "Add a host"]) assert.ok(page.includes(`>${b}</button>`) || page.includes(`'${b}'`), `button ${b}`);
  for (const pill of ["'Live'", "'Not published'", "'Resting'"]) assert.ok(page.includes(pill), `pill ${pill}`);
  assert.ok(page.includes("Take down asks for a reason (kept on the site's history with your name). Put back asks for a note."));
  const app = read("src/App.tsx");
  assert.match(app, /<Route path="\/report-site" element={<ReportSitePage \/>} \/>/, "Report this site is public");
  assert.match(app, /<Route path="admin\/free-websites" element={<RequireFounderRoute \/>}>[\s\S]{0,200}<FreeWebsitesPageAdmin \/>/, "founder only");
  assert.match(read("src/pages/PlatformAdminPage.tsx"), /to="\/app\/admin\/free-websites"[\s\S]{0,600}Free websites/);
  assert.equal(ui.whenWords("2026-11-10T21:14:00", true), "10 Nov 9:14 PM");
  assert.equal(ui.whenWords("2026-11-01T12:00:00", false), "1 Nov");
  // The rail's Platform Admin shield opens the hub that holds the Free websites tile (it went to "/admin",
  // which has no route, so a founder had no click path to Free websites; found 16 Nov 2026).
  const rail = read("src/components/IconRail.tsx");
  assert.ok(rail.includes('navigate("/app/admin")'), "shield opens /app/admin");
  assert.ok(!rail.includes('navigate("/admin")'), "never the unrouted /admin");
  assert.ok(app.includes('<Route path="admin" element={<PlatformAdminPage />} />'), "the hub is routed under /app");
  // 16 Nov 2026 (clicked on dev): the line after Take down said "Its owner was emailed" even when the
  // email did not go; it now follows arion-api's ownerEmailed.
  assert.equal(ui.takenDownWords("x.idasites.com", { ok: true, ownerEmailed: true }), "x.idasites.com is taken down. Its owner was emailed.");
  assert.equal(ui.takenDownWords("x.idasites.com", { ok: true, ownerEmailed: false }), "x.idasites.com is taken down. The email to its owner did not go out: tell them yourself.");
  assert.equal(ui.takenDownWords("x.idasites.com", null), "x.idasites.com is taken down. The email to its owner did not go out: tell them yourself.");
  assert.ok(page.includes("ops.freeTakeDown(r.siteId, askText.trim()), (out) => takenDownWords(address(r), out))"), "the take-down line comes from the answer");
});

test("F8 screen words: no em dash, no 'tenant', no 'credits' on the three screens", () => {
  for (const f of ["src/pages/signup/FreeWebsiteSignup.tsx", "src/pages/public/ReportSitePage.tsx", "src/pages/admin/FreeWebsitesPage.tsx", "src/lib/freeSitesApi.ts"]) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, /—/, `${f}: em dash`);
    assert.doesNotMatch(code.replace(/tenantId|TenantId/g, ""), /\btenants?\b/i, `${f}: tenant`);
    assert.doesNotMatch(code, /\bcredits?\b/i, `${f}: credits`);
  }
});

/* ── The person check ─────────────────────────────────────────────────────── */

test("F9 the person check works out a real PBKDF2 challenge the way arion-api checks it", async () => {
  const nonce = crypto.randomBytes(16).toString("hex");
  const salt = crypto.randomBytes(16).toString("hex");
  const counter = 7;
  const buf = Buffer.concat([Buffer.from(nonce, "hex"), Buffer.alloc(4)]);
  buf.writeUInt32BE(counter, 16);
  const key = crypto.pbkdf2Sync(buf, Buffer.from(salt, "hex"), 50, 32, "sha256").toString("hex");
  const ch = { parameters: { algorithm: "PBKDF2/SHA-256", nonce, salt, cost: 50, keyLength: 32, keyPrefix: key.slice(0, 32) } };
  const out = await ui.solveChallenge(ch, { maxCounter: 50 });
  const sol = JSON.parse(Buffer.from(out, "base64").toString("utf8"));
  assert.deepEqual(sol.solution, { counter, derivedKey: key });
  assert.equal(await ui.solveChallenge({ parameters: { algorithm: "SHA-1" } }), null, "an algorithm it does not know: null, the server decides");
  assert.equal(ui.suggestLabel("Summit Lawn & Landscape"), "summitlawnlandscape");
  assert.equal(ui.siteAddressFrom("https://Acme.IDASites.com/about"), "acme.idasites.com");
});

/* ── Gate B: the Tour, Self Guided and How To ─────────────────────────────── */

test("F10 the free website has its Tour, Self Guided and How To, and the help index was rebuilt with it", () => {
  const topic = read("src/help/howto/free-website.ts");
  assert.match(topic, /id: "free-website"/);
  assert.match(topic, /tour: \["arion\.free_start", "arion\.free_badge", "arion\.free_resting", "arion\.free_taken_down"\]/);
  assert.match(topic, /selfGuided: \["arion\.free_start"\]/);
  for (const h of ["Start your free website", "The badge and Report this site", "Resting after 90 quiet days", "Taken down"]) assert.ok(topic.includes(`heading: "${h}"`), `How To section ${h}`);
  const steps = read("src/journeys/content/freeWebsite.ts");
  for (const id of ["arion.free_start", "arion.free_badge", "arion.free_resting", "arion.free_taken_down"]) assert.ok(steps.includes(`"${id}"`) || steps.includes("FREE_WEBSITE_FIRST_STEP"), id);
  assert.match(read("src/journeys/arionJourney.ts"), /\.\.\.FREE_WEBSITE_STEPS/);
  assert.match(read("src/help/topics.ts"), /addAWebsite, freeWebsite,/);
  const index = JSON.parse(read("src/help/helpIndex.json"));
  const list = Array.isArray(index) ? index : (index.entries || index.items || Object.values(index).flat());
  assert.ok(JSON.stringify(list).includes("topic:free-website"), "the help index has the How To");
});

// Mutations (16 Nov 2026), each red here, then put back:
//   signupLink arionFree always false                          -> F1, F2, F5
//   the hidden field dropped from the free form                -> F3
//   the free form sends to the paid cart instead               -> F3
//   ReportSitePage ignoring ?site=                             -> F6
//   the Free card's Start free not opening screen 1            -> F5
//   a reason removed from REPORT_REASONS                       -> F6
//   the solver's counter written little-endian                 -> F9
//   the old paid Lite row shown again                          -> F5
//   OnboardingFlow not reading product=arion                   -> F11
