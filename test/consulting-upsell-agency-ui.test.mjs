// The shared ConsultingUpsell card (src/arion/components/Ui.tsx, on every ARION
// page with a "talk to us" offer) names the agency that serves the business from
// the business identity (arion-api GET /arion/agency/identity), never a hardcoded
// agency: "Talk to Northwind Marketing" for a named agency, "Talk to your service
// provider" when the agency has no recorded name or the read fails. Found on the
// 16 Oct 2026 dev click of SEO > Reports ("Talk to IA" on the card; register
// 13:42Z). The harness is the SEO render tests' (esbuild bundles the real
// component with a stubbed context; React draws it into jsdom).
//
// Mutations (each made once, this file red, restored byte for byte):
//   Ui.tsx talkToWords(): `return n ? \`Talk to ${n}\` : 'Talk to your service provider';` ->
//     `return 'Talk to IA';` -> "a named agency ..." and "no recorded name ..." RED
//   Ui.tsx ConsultingUpsell: the effect that reads the agency's name removed -> "a named agency ..." RED
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "SVGElement"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.ResizeObserver = globalThis.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || ((cb) => setTimeout(() => cb(Date.now()), 0));
globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame || ((id) => clearTimeout(id));
dom.window.requestAnimationFrame = globalThis.requestAnimationFrame;
dom.window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
dom.window.ResizeObserver = globalThis.ResizeObserver;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

const world = { calls: [], answers: {} };
globalThis.__upsellWorld = world;
const SITE_ID = "5a7e0000-0000-4000-8000-0000000000b2";

const stubs = {
  name: "upsell-stubs",
  setup(b) {
    b.onResolve({ filter: /arion\/useArionContext$|\.\.\/useArionContext$/ }, () => ({ path: "ctx", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
      loader: "js",
      contents: `
        const call = (name) => async (...args) => {
          const w = globalThis.__upsellWorld;
          w.calls.push({ name, args });
          const ans = w.answers[name];
          if (typeof ans === "function") return ans(...args);
          if (ans === undefined) return null;
          return ans;
        };
        const arionApi = new Proxy({}, { get: (_, name) => call(String(name)) });
        export function useArionContext() {
          return { selectedSite: { siteId: "${SITE_ID}", primaryDomain: "fixture-landscaping.test" }, activeSiteId: "${SITE_ID}", arionApi };
        }`,
    }));
  },
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { ConsultingUpsell, talkToWords, resetAgencyNameForTests } from "./src/arion/components/Ui.tsx";
        export { act, ConsultingUpsell, talkToWords, resetAgencyNameForTests };
        const FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };
        export async function mount(C, props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          await act(async () => { root.render(createElement(MemoryRouter, { future: FUTURE }, createElement(C, props))); });
          return { host, unmount: () => act(() => root.unmount()) };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "upsell-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { await ui.act(async () => { for (let i = 0; i < 8; i += 1) await tick(); }); }
function text(el) {
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const PROPS = { headline: "Want help reading these reports?", subtext: "A strategy session with your data.", serviceType: "seo_strategy", triggerPage: "seo_reports" };

describe("ConsultingUpsell names the agency from the business identity", () => {
  test("talkToWords: the agency's name, else the neutral words; never a hardcoded agency", () => {
    assert.equal(ui.talkToWords("Northwind Marketing"), "Talk to Northwind Marketing");
    assert.equal(ui.talkToWords("  Northwind Marketing  "), "Talk to Northwind Marketing");
    assert.equal(ui.talkToWords(null), "Talk to your service provider");
    assert.equal(ui.talkToWords(""), "Talk to your service provider");
    assert.equal(ui.talkToWords(undefined), "Talk to your service provider");
  });

  test("a named agency: the button and the dialog's title say its name, read once for every card on the page", async () => {
    ui.resetAgencyNameForTests();
    world.calls = [];
    world.answers = { getAgencyIdentity: { agencyTenantId: "A", name: "Northwind Marketing", phone: null, website: null, logoUrl: null } };
    const one = await ui.mount(ui.ConsultingUpsell, PROPS);
    const two = await ui.mount(ui.ConsultingUpsell, PROPS);
    await settle();
    const t1 = text(one.host), t2 = text(two.host);
    assert.match(t1, /Talk to Northwind Marketing/);
    assert.match(t2, /Talk to Northwind Marketing/);
    assert.equal(/Talk to IA\b|Intelligent Analytics/.test(t1 + t2), false, "no hardcoded agency");
    assert.equal(world.calls.filter((c) => c.name === "getAgencyIdentity").length, 1, "one read for the whole page");
    const btn = [...one.host.querySelectorAll("button")].find((b) => /Talk to/.test(text(b)));
    await ui.act(async () => { btn.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); await tick(); });
    assert.match(text(one.host.querySelector("h3")), /^Talk to Northwind Marketing$/);
    one.unmount(); two.unmount();
  });

  test("no recorded name, or the read fails: the neutral words, and the card still works", async () => {
    ui.resetAgencyNameForTests();
    world.calls = [];
    world.answers = { getAgencyIdentity: { agencyTenantId: "A", name: null, phone: null, website: null, logoUrl: null } };
    const bare = await ui.mount(ui.ConsultingUpsell, PROPS);
    await settle();
    assert.match(text(bare.host), /Talk to your service provider/);
    bare.unmount();

    ui.resetAgencyNameForTests();
    world.answers = { getAgencyIdentity: async () => { throw new Error("503"); } };
    const broken = await ui.mount(ui.ConsultingUpsell, PROPS);
    await settle();
    assert.match(text(broken.host), /Talk to your service provider/);
    assert.equal(/Talk to IA\b|Intelligent Analytics/.test(text(broken.host)), false);
    broken.unmount();
  });

  // 13 Nov 2026 (defect: 42 cards said "IA builds ..." from code on the IDA path).
  // Mutation: Ui.tsx `{fillAgency(headline, agencyName)}` -> `{headline}` -> this test RED.
  test("the headline and subtext name the agency where they write {agency}, else your service provider", async () => {
    ui.resetAgencyNameForTests();
    world.answers = { getAgencyIdentity: { agencyTenantId: "A", name: "Cardinal Digital Agency", phone: null, website: null, logoUrl: null } };
    const named = await ui.mount(ui.ConsultingUpsell, { ...PROPS, headline: "Your site audit is a roadmap. {agency} executes the fixes.", subtext: "{agency}'s team reports back." });
    await settle();
    assert.match(text(named.host), /Your site audit is a roadmap\. Cardinal Digital Agency executes the fixes\./);
    assert.match(text(named.host), /Cardinal Digital Agency's team reports back\./);
    assert.equal(/\{agency\}|\bIA\b|Intelligent Analytics/.test(text(named.host)), false);
    named.unmount();

    ui.resetAgencyNameForTests();
    world.answers = { getAgencyIdentity: { agencyTenantId: "A", name: null, phone: null, website: null, logoUrl: null } };
    const bare = await ui.mount(ui.ConsultingUpsell, { ...PROPS, headline: "Want {agency} to run your SEO?", subtext: "{agency} monitors threats 24/7" });
    await settle();
    assert.match(text(bare.host), /Want your service provider to run your SEO\?/);
    assert.match(text(bare.host), /Your service provider monitors threats 24\/7/);
    bare.unmount();
  });

  test("the source carries no hardcoded agency words", () => {
    const src = fs.readFileSync(new URL("src/arion/components/Ui.tsx", ROOT), "utf8");
    assert.equal(/Talk to IA\b/.test(src), false);
    assert.equal(/Talk to Intelligent Analytics/.test(src), false);
  });
});
