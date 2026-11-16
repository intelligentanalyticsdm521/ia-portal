// test/argus-plan-card.test.mjs - the ARGUS card on Plan & Pricing (getida.ai Pricing v5, approved 15 Nov 2026,
// walks/MOCKUP_GETIDA_PRICING_v5_2026-11-15.html, the ARGUS tab; built in the app 16 Nov 2026):
//   Free $0 with every IDA account; Standard 3 workflows; Pro 10, included with any Pro plan; Business 50 and the
//   ARGUS agent, included with any Business plan; Monthly / Yearly with 10% off yearly; every price from the
//   catalog (the fake answer here carries Stripe's numbers), Choose ARGUS <Plan> through POST /billing/change.
// ArgusPlanCardView runs in React (jsdom) with the catalog and the change handed in.
// Mutation-checked by hand (16 Nov 2026), each turned this file red, then was put back:
//   * includedArgus reading Standard as including ARGUS Pro            -> R2
//   * the cycle not sent with the change (always monthly)               -> R3
//   * argusRowState offering Choose for a plan the products include     -> R2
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
const SET = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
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

// oliver-api GET /signup/catalog?product=argus (lib/signupPricing.js): Free first, then the Stripe-priced plans.
const env = (m, y) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: Math.round((y / 12) * 100) / 100, annual_savings_pct: 10 });
const CATALOG = { product: "argus", plans: [
  { key: "lite", name: "Free", description: "With every IDA account.", features: [], free: true, monthly_usd: 0, pricing: { monthly_usd: 0, annual_usd: 0, annual_per_month_usd: 0, annual_savings_pct: null } },
  { key: "standard", name: "Standard", description: "3 workflows switched on.", features: [], coming_soon: ["1 outside app"], monthly_usd: 19.99, pricing: env(19.99, 215.89) },
  { key: "pro", name: "Pro", description: "10 workflows switched on. Included with any Pro plan.", features: [], coming_soon: ["3 outside apps"], monthly_usd: 49.99, pricing: env(49.99, 539.89) },
  { key: "business", name: "Business", description: "50 workflows switched on. Included with any Business plan.", features: [], coming_soon: ["10 outside apps"], monthly_usd: 99.99, pricing: env(99.99, 1079.89) },
] };
const changes = [];
const deps = {
  catalog: async (cycle) => { deps.asked.push(cycle); return CATALOG; },
  change: async (body) => { changes.push(body); return { mode: "updated", message: "Your plan has been upgraded." }; },
  asked: [],
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { ArgusPlanCardView } from "./src/components/billing/ArgusPlanCardDetails.tsx";
        export * as lib from "./src/lib/argusPlans.ts";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(ArgusPlanCardView, props)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "argus-card-"));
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
const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const props = (o) => ({ sub: undefined, rows: [], isOwner: false, canBill: true, onChanged: () => {}, deps, ...o });

test("R1 ARGUS Free business: Free $0 with every IDA account; See plans shows the four plans at the catalog's prices, monthly then yearly", async () => {
  const m = ui.mount(props({ sub: { product: "argus", tier: "lite", monthly_usd: 0, status: "active" }, rows: [{ product: "oliver", tier: "standard", status: "active" }] }));
  await settle();
  try {
    assert.equal(text(m.host.querySelector("[data-argus-current]")), "ARGUS Free, with every IDA account.");
    await click(m.host.querySelector("[data-argus-see-plans]"));
    const row = (k) => m.host.querySelector(`[data-argus-plan="${k}"]`);
    assert.deepEqual(["lite", "standard", "pro", "business"].map((k) => text(row(k).querySelector("[data-argus-price]"))), ["$0", "$19.99 a month", "$49.99 a month", "$99.99 a month"]);
    assert.match(text(row("standard")), /3 workflows switched on/);
    assert.match(text(row("pro")), /10 workflows switched on.*Included with any Pro plan/);
    assert.match(text(row("business")), /50 workflows switched on.*Included with any Business plan.*10 outside apps: coming soon/);
    assert.equal(text(row("lite").querySelector("[data-argus-state]")), "Your plan");
    assert.equal(text(row("pro").querySelector("[data-argus-choose]")), "Choose ARGUS Pro");
    await click(m.host.querySelector('[data-argus-cycle="annual"]'));
    assert.deepEqual(deps.asked.slice(-2), ["monthly", "annual"]);
    assert.deepEqual(["standard", "pro", "business"].map((k) => text(row(k).querySelector("[data-argus-price]"))), ["$215.89 a year", "$539.89 a year", "$1,079.89 a year"]);
    assert.match(text(m.host.querySelector("[data-argus-plans]")), /Yearly saves 10%/);
  } finally { m.unmount(); }
});

test("R2 a SPARK Pro business has ARGUS Pro included: Included on Standard and Pro, Choose only on Business", async () => {
  const m = ui.mount(props({ sub: { product: "argus", tier: "lite", monthly_usd: 0, status: "active" }, rows: [{ product: "spark", tier: "pro", status: "active" }, { product: "oliver", tier: "standard", status: "active" }] }));
  await settle();
  try {
    assert.equal(text(m.host.querySelector("[data-argus-current]")), "ARGUS Pro, included with your SPARK Pro plan.");
    await click(m.host.querySelector("[data-argus-see-plans]"));
    const st = (k) => m.host.querySelector(`[data-argus-plan="${k}"] [data-argus-state]`)?.getAttribute("data-argus-state") || (m.host.querySelector(`[data-argus-plan="${k}"] [data-argus-choose]`) ? "choose" : "none");
    assert.deepEqual(["lite", "standard", "pro", "business"].map(st), ["none", "included", "included", "choose"]);
  } finally { m.unmount(); }
  assert.equal(ui.lib.includedArgus([{ product: "oliver", tier: "standard" }]), null, "Standard includes no ARGUS level");
  assert.deepEqual(ui.lib.includedArgus([{ product: "stella", tier: "business" }, { product: "spark", tier: "pro" }]), { tier: "business", product: "STELLA", productTier: "Business" });
});

test("R3 Choose ARGUS Standard yearly sends product argus, the plan and the cycle; a paid plan can move to Free with a confirm", async () => {
  changes.length = 0;
  const m = ui.mount(props({ sub: { product: "argus", tier: "lite", monthly_usd: 0, status: "active" } }));
  await settle();
  try {
    await click(m.host.querySelector("[data-argus-see-plans]"));
    await click(m.host.querySelector('[data-argus-cycle="annual"]'));
    await click(m.host.querySelector('[data-argus-choose="standard"]'));
    assert.deepEqual(changes[0], { product: "argus", plan: "standard", billing_cycle: "annual" });
    assert.equal(text(m.host.querySelector("[data-plan-message]")), "Your plan has been upgraded.");
  } finally { m.unmount(); }
  const p = ui.mount(props({ sub: { product: "argus", tier: "standard", monthly_usd: 19.99, status: "active", current_period_end: "2026-12-10T00:00:00Z" } }));
  await settle();
  try {
    assert.match(text(p.host.querySelector('[data-argus-card="standard"]')), /^Standard\s?\$19\.99 a month\s?ARGUS Standard\./);
    await click(p.host.querySelector("[data-argus-see-plans]"));
    assert.equal(p.host.querySelector('[data-argus-plan="standard"] [data-argus-state]').getAttribute("data-argus-state"), "current");
    await click(p.host.querySelector("[data-argus-move-free]"));
    assert.match(text(p.host.querySelector("[data-argus-move-free-confirm]")), /^Move to ARGUS Free\? You keep ARGUS Standard until .*2026, then ARGUS Free\. Your other products are not changed\./);
    await click(p.host.querySelector("[data-argus-move-free-yes]"));
    assert.deepEqual(changes[1], { product: "argus", plan: "lite", billing_cycle: "monthly" });
  } finally { p.unmount(); }
});

test("R4 the card lives on Plan & Pricing; words: no dashes, never tenant or credits, no price typed in the Portal", () => {
  const hub = read("src/pages/settings/TenantSettings.tsx");
  assert.match(hub, /<ArgusPlanCardDetails sub=\{sub\} rows=/);
  assert.match(hub, /key: "argus",\s+name: "ARGUS",\s+desc: "Workflows, webhooks and your outside apps"/);
  for (const f of ["src/lib/argusPlans.ts", "src/components/billing/ArgusPlanCardDetails.tsx"]) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const shown = [...s.matchAll(/"([^"\n]{3,})"|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((x) => x[1] || x[2] || x[3]).join("\n");
    assert.doesNotMatch(shown, /[—–]/, f);
    assert.doesNotMatch(shown, /\btenant\b|\bcredits?\b/i, f);
    assert.doesNotMatch(shown, /\$(19|49|99)\.99|\$215|\$539|\$1,079/, `${f}: a price typed in the Portal`);
  }
});
