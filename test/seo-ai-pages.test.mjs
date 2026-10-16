// The AI Search Results and AI Prompts pages on OUR tables, and the agency's
// "SEO data cost this month" card, RENDERED and clicked (SEO without the old
// tracker, run 2, 16 Oct 2026; scope sections 3 and 5.5).
//
// esbuild bundles the real pages with useArionContext replaced by a recorded
// stub (and, for the card, the app state and token hooks, with fetch
// answering for arion-api); React draws them into jsdom; the test reads what a
// person reads and clicks what they click. Pinned:
//   AP  AI Prompts: the weekly words (the old copy promised daily), "No check
//       yet" with the due day, a checked prompt's mention, position and date,
//       Add / Remove / Copy calling our routes, five at most, no vendor name.
//   AS  AI Search Results: nothing checked says "No check yet" and why, with
//       "How we score it"; with answers, our score as "N of 100", the answer
//       text and cited pages behind "Read the answer", dated; Claude among the
//       engines; no vendor name, no "AIRT", no "within 24 hours".
//   DC  The data cost card: an agency sees each client's cost this month;
//       anyone else sees nothing.
//   W   The words file (seoAiWords.ts): weekly, never daily; the old copy and
//       the old client calls are gone.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8");
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "SVGElement", "localStorage", "sessionStorage"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.ResizeObserver = globalThis.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
dom.window.ResizeObserver = globalThis.ResizeObserver;
dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
  const big = String(this.className || "").includes("recharts-responsive-container");
  const width = big ? 800 : 100, height = big ? 300 : 20;
  return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: height, width, height, toJSON() {} };
};
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || ((cb) => setTimeout(() => cb(Date.now()), 0));
globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame || ((id) => clearTimeout(id));
dom.window.requestAnimationFrame = globalThis.requestAnimationFrame;
dom.window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
const realWarn = console.warn;
console.warn = (...a) => { if (/width\(-?\d+\) and height/.test(String(a[0]))) return; realWarn(...a); };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};
const realFetch = globalThis.fetch;

const world = { calls: [], answers: {}, tier: "growth" };
globalThis.__aiWorld = world;
const SITE_ID = "5a7e0000-0000-4000-8000-0000000000a2";

const stubs = {
  name: "ai-stubs",
  setup(b) {
    b.onResolve({ filter: /arion\/useArionContext$|\.\.\/useArionContext$/ }, () => ({ path: "ctx", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useFeatureGate$/ }, () => ({ path: "gate", namespace: "stub" }));
    b.onResolve({ filter: /app\/AppState$/ }, () => ({ path: "appstate", namespace: "stub" }));
    b.onResolve({ filter: /auth\/useAccessToken$/ }, () => ({ path: "token", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => {
      if (a.path === "ctx") {
        return {
          loader: "js",
          contents: `
            const call = (name) => async (...args) => {
              const w = globalThis.__aiWorld;
              w.calls.push({ name, args });
              const ans = w.answers[name];
              if (typeof ans === "function") return ans(...args);
              return ans === undefined ? null : ans;
            };
            const arionApi = new Proxy({}, { get: (_, name) => call(String(name)) });
            export function useArionContext() {
              return {
                selectedSite: { siteId: "${SITE_ID}", seoAddonTier: globalThis.__aiWorld.tier, primaryDomain: "exampleplumbing.test", wpUrl: "https://exampleplumbing.test" },
                activeSiteId: "${SITE_ID}",
                arionApi,
              };
            }`,
        };
      }
      if (a.path === "appstate") return { loader: "js", contents: `export function useAppState() { return { activeTenantId: "aaaaaaaa-0000-4000-8000-000000000001" }; }` };
      if (a.path === "token") return { loader: "js", contents: `const tok = { getToken: async () => ({ accessToken: "t" }) }; export function useAccessToken() { return tok; }` };
      return { loader: "js", contents: "export function useFeatureGate() { return { allows: () => true, locked: () => false, needs: () => 'Growth', loading: false, features: {} }; }" };
    });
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
        import { SeoAIPrompts } from "./src/arion/pages/seo/SeoAIPrompts.tsx";
        import { SeoAiSearch } from "./src/arion/pages/seo/SeoAiSearch.tsx";
        import { SeoDataCostCard, dataCostUsd } from "./src/pages/settings/SeoDataCostCard.tsx";
        import * as words from "./src/arion/pages/seo/seoAiWords.ts";
        export { act, SeoAIPrompts, SeoAiSearch, SeoDataCostCard, dataCostUsd, words };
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-ai-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; console.warn = realWarn; globalThis.fetch = realFetch; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  await ui.act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    setter.call(el, value);
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
    await ticks();
  });
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const buttons = (el, re) => [...el.querySelectorAll("button")].filter((b) => re.test(text(b)));
const VENDORS = /SE Ranking|seranking|DataForSEO|Ahrefs|Semrush|AIRT/i;

const FEED_OFF = { configured: false, switchOn: false, message: "AI answer checks are not switched on yet: the data feed account is not set up." };
const FORMULA = { label: "Our visibility score", version: "ours-v1", words: ["Each answer starts at 0. It gets 50 points when it names the business.", "The most an answer can score is 100."] };

function promptsAnswer(over = {}) {
  return {
    source: "ours", tier: "growth", cap: 5, cadenceDays: 7, cadenceWords: "Each prompt is asked on each engine once a week.",
    checked: true, tierGated: false, hasOldTracker: false, feed: { configured: true, switchOn: true, message: null },
    engines: [{ key: "google_ai_overview", label: "Google AI Overviews" }, { key: "google_ai_mode", label: "Google AI Mode" }],
    prompts: [{
      promptId: "1", prompt: "best plumber in springfield", cadence: "tier", source: "by_hand", createdAt: null,
      engines: {
        google_ai_overview: { checked: true, lastCheckedFor: "2026-10-14", nextDue: "2026-10-21", shown: true, mentioned: true, position: 2, linked: true, visibilityScore: 90 },
        google_ai_mode: { checked: false, lastCheckedFor: null, nextDue: "2026-10-16", shown: null, mentioned: null, position: null, linked: null, visibilityScore: null },
      },
    }],
    ...over,
  };
}

describe("AP: AI Prompts on our tables", () => {
  test("weekly words, a checked prompt's mention, position and date, and 'No check yet' with the due day; no vendor name", async () => {
    world.calls = []; world.tier = "growth";
    world.answers = { getAiPromptsOurs: promptsAnswer() };
    const { host, unmount } = await ui.mount(ui.SeoAIPrompts);
    await settle();
    const t = text(host);
    assert.match(t, /Each prompt is asked on each engine once a week\./);
    assert.match(t, /once a week, and record whether your business is named/);
    assert.match(t, /Named, #2/);
    assert.match(t, /your page cited · checked 2026-10-14 · next 2026-10-21/);
    assert.match(t, /No check yet Due 2026-10-16/);
    assert.match(t, /Prompts: 1 of 5/);
    assert.doesNotMatch(t, /daily/i, "the old copy promised daily checks");
    assert.doesNotMatch(t, VENDORS);
    assert.deepEqual(world.calls.map((c) => c.name), ["getAiPromptsOurs"]);
    unmount();
  });

  test("Add calls our route with the typed prompt and reloads; Remove calls it with the prompt's id", async () => {
    world.calls = [];
    world.answers = { getAiPromptsOurs: promptsAnswer(), addAiPromptOurs: { ok: true, promptId: "2" }, removeAiPromptOurs: { ok: true } };
    const { host, unmount } = await ui.mount(ui.SeoAIPrompts);
    await settle();
    await type(host.querySelector("textarea"), "  emergency plumber near me ");
    await click(buttons(host, /^Add prompt$/)[0]);
    const add = world.calls.find((c) => c.name === "addAiPromptOurs");
    assert.deepEqual(add.args, [SITE_ID, "emergency plumber near me"]);
    await click(buttons(host, /^Remove$/)[0]);
    assert.deepEqual(world.calls.find((c) => c.name === "removeAiPromptOurs").args, [SITE_ID, "1"]);
    assert.equal(world.calls.filter((c) => c.name === "getAiPromptsOurs").length, 3, "reloaded after each");
    unmount();
  });

  test("five prompts: Add is off and says why; an empty list with the earlier tracker offers to copy its prompts; the account sentence shows", async () => {
    world.calls = [];
    const five = promptsAnswer({ prompts: [1, 2, 3, 4, 5].map((i) => ({ ...promptsAnswer().prompts[0], promptId: String(i), prompt: `q${i}` })) });
    world.answers = { getAiPromptsOurs: five };
    let m = await ui.mount(ui.SeoAIPrompts);
    await settle();
    assert.match(text(m.host), /This site has 5 prompts, the most your plan includes\. Remove one to add another\./);
    assert.equal(buttons(m.host, /^Add prompt$/)[0].disabled, true);
    m.unmount();
    world.answers = { getAiPromptsOurs: promptsAnswer({ prompts: [], hasOldTracker: true, feed: FEED_OFF }), importAiPromptsOurs: { ok: true, added: 3 } };
    m = await ui.mount(ui.SeoAIPrompts);
    await settle();
    assert.match(text(m.host), /AI answer checks are not switched on yet: the data feed account is not set up\./);
    await click(buttons(m.host, /^Copy the prompts already tracked$/)[0]);
    assert.ok(world.calls.some((c) => c.name === "importAiPromptsOurs"));
    assert.match(text(m.host), /3 prompts copied\./);
    m.unmount();
  });

  test("Starter: no AI prompts, said in plain words", async () => {
    world.tier = "starter";
    world.answers = { getAiPromptsOurs: promptsAnswer({ tier: "starter", cap: 0, engines: [], prompts: [], cadenceDays: null }) };
    const { host, unmount } = await ui.mount(ui.SeoAIPrompts);
    await settle();
    assert.match(text(host), /AI prompts come with the SEO add-on at Growth \(Google AI Overviews and Google AI Mode\) and Authority \(adds ChatGPT, Gemini and Claude\)\. Your plan \( ?Starter ?\) does not include them\./);
    unmount();
    world.tier = "growth";
  });
});

function engine(key, baseName, label, over = {}) {
  const none = { mentions: 0, avgPosition: null, visibilityScore: null, promptsCount: 0, linkedCount: 0, answers: 0 };
  return { engineId: key, baseName, label, region: null, lang: null, unlocked: true, tierRequired: "growth", checked: false, lastCheckedFor: null, current: none, prior: none, delta: { mentions: null, visibilityScore: null, avgPosition: null }, recentPrompts: [], ...over };
}
const ENGINES = () => [
  engine("google_ai_overview", "ai_overview", "Google AI Overviews"),
  engine("google_ai_mode", "ai_mode", "Google AI Mode"),
  engine("chatgpt", "chatgpt", "ChatGPT", { unlocked: false, tierRequired: "authority" }),
  engine("gemini", "gemini", "Gemini", { unlocked: false, tierRequired: "authority" }),
  engine("claude", "claude", "Claude", { unlocked: false, tierRequired: "authority" }),
];

describe("AS: AI Search Results on our tables", () => {
  test("nothing checked: 'No check yet', why, the engines in the plan, and How we score it; no zero, no vendor, no 24 hours", async () => {
    world.answers = { getSeoAiSearchOurs: { connected: true, source: "ours", tier: "growth", tierGated: false, checked: false, noCheckYet: "No check yet", feed: FEED_OFF, formula: FORMULA, engines: ENGINES(), aggregate: { totalMentions: 0, uniquePromptsMentioned: 0, totalPromptsTracked: 2, visibilityScore: null, topSourcePages: [], competitorMentions: [] } } };
    const { host, unmount } = await ui.mount(ui.SeoAiSearch);
    await settle();
    const t = text(host);
    assert.match(t, /No check yet/);
    assert.match(t, /AI answer checks are not switched on yet: the data feed account is not set up\./);
    assert.match(t, /Engines in your plan Google AI Overviews, Google AI Mode/);
    assert.match(t, /How we score it/);
    assert.match(t, /It gets 50 points when it names the business\./);
    assert.doesNotMatch(t, /0%|24 hours/);
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("with answers: our score as N of 100, Claude among the engines, and the answer with its cited pages, dated", async () => {
    world.tier = "authority";
    const answered = engine("google_ai_overview", "ai_overview", "Google AI Overviews", {
      checked: true, lastCheckedFor: "2026-10-14",
      current: { mentions: 1, avgPosition: 2, visibilityScore: 90, promptsCount: 1, linkedCount: 1, answers: 1 },
      prior: { mentions: 1, avgPosition: 3, visibilityScore: 80, promptsCount: 1, linkedCount: 1, answers: 1 },
      delta: { mentions: 0, visibilityScore: 10, avgPosition: 1 },
      recentPrompts: [{ promptId: "1", prompt: "best plumber in springfield", position: 2, mentioned: true, linked: true, sentiment: "positive", visibilityScore: 90, shown: true,
        answerText: "Good choices include Rival Pipes and Example Plumbing Co.", citationUrls: ["https://exampleplumbing.test/services"],
        citations: [{ url: "https://exampleplumbing.test/services", domain: "exampleplumbing.test", title: "Services", source: null }], competitors: ["Rival Pipes"], date: "2026-10-14" }],
    });
    const engines = ENGINES().map((e) => (e.engineId === "google_ai_overview" ? answered : { ...e, unlocked: true, tierRequired: e.tierRequired }));
    world.answers = { getSeoAiSearchOurs: { connected: true, source: "ours", tier: "authority", tierGated: false, checked: true, feed: { configured: true, switchOn: true, message: null }, formula: FORMULA, range: { code: "30d", days: 30, current: { start: "2026-09-17", end: "2026-10-16" }, prior: { start: "2026-08-18", end: "2026-09-16" } }, engines, aggregate: { totalMentions: 1, uniquePromptsMentioned: 1, totalPromptsTracked: 1, visibilityScore: 90, topSourcePages: [{ url: "https://exampleplumbing.test/services", citationCount: 1, engines: ["Google AI Overviews"] }], competitorMentions: [{ competitor: "Rival Pipes", count: 1, engines: ["Google AI Overviews"] }] } } };
    const { host, unmount } = await ui.mount(ui.SeoAiSearch);
    await settle();
    let t = text(host);
    assert.match(t, /Our visibility score 90 of 100/);
    assert.match(t, /Claude/);
    assert.match(t, /Last checked 2026-10-14/);
    assert.match(t, /How we score it/);
    assert.doesNotMatch(t, VENDORS);
    await click(buttons(host, /See Full Report/)[0]);
    t = text(host);
    assert.match(t, /2026-10-14 Read the answer/);
    assert.match(t, /Good choices include Rival Pipes and Example Plumbing Co\./);
    assert.match(t, /Cited pages Services/);
    unmount();
    world.tier = "growth";
  });

  test("the charts show only engines that were checked: no bar of 0 for an engine never asked", () => {
    assert.deepEqual(ui.words.visibilityBars(ENGINES()), [], "nothing checked, no bars");
    const one = ENGINES().map((e) => (e.engineId === "google_ai_mode" ? { ...e, checked: true, current: { ...e.current, visibilityScore: 71.6 } } : e));
    assert.deepEqual(ui.words.visibilityBars(one), [{ engineId: "google_ai_mode", baseName: "ai_mode", name: "Google AI Mode", score: 72 }]);
    assert.deepEqual(ui.words.checkedEngines(one).map((e) => e.engineId), ["google_ai_mode"]);
    const search = read("src/arion/pages/seo/SeoAiSearch.tsx");
    assert.doesNotMatch(search, /visibilityScore \?\? 0/, "no made-up zero score on a chart");
    assert.match(search, /data=\{scoreBars\.map\(/);
    assert.match(search, /data=\{mentionEngines\.map\(/);
  });
});

describe("DC: the agency's SEO data cost card", () => {
  test("an agency sees each client's cost this month; anyone else sees nothing", async () => {
    const agency = { agency: true, month: "2026-10", totalUsd: 0.0108, words: { title: "SEO data cost this month", note: "What the data provider charged us for each client's SEO checks (rank checks, AI answer checks). It is part of the SEO add-on price and is never charged to the client or taken as credits.", none: "No SEO checks were bought this month." },
      clients: [{ tenantId: "C", name: "Client Plumbing", usd: 0.0108, checks: 14, sites: [{ siteId: "S", domain: "exampleplumbing.test", usd: 0.0108, checks: 14, byPurpose: [{ purpose: "ai", label: "AI answer checks", usd: 0.0048, checks: 4 }, { purpose: "rank", label: "Rank checks", usd: 0.006, checks: 10 }] }] }] };
    const asked = [];
    globalThis.fetch = async (url) => { asked.push(String(url)); return new Response(JSON.stringify(agency), { status: 200, headers: { "content-type": "application/json" } }); };
    let m = await ui.mount(ui.SeoDataCostCard, { className: "card" });
    await settle();
    const t = text(m.host);
    assert.match(asked[0], /\/arion\/agency\/seo-data-cost$/);
    assert.match(t, /SEO data cost this month \$0\.011/);
    assert.match(t, /never charged to the client or taken as credits/);
    assert.match(t, /Client Plumbing \$0\.011/);
    assert.match(t, /AI answer checks \$0\.005 · Rank checks \$0\.006/);
    m.unmount();
    globalThis.fetch = async () => new Response(JSON.stringify({ agency: false }), { status: 200, headers: { "content-type": "application/json" } });
    m = await ui.mount(ui.SeoDataCostCard, { className: "card" });
    await settle();
    assert.equal(text(m.host), "", "a client sees nothing");
    m.unmount();
    assert.equal(ui.dataCostUsd(12.345), "$12.35");
    assert.equal(ui.dataCostUsd(0), "$0.00");
  });
});

describe("W: the words", () => {
  test("weekly, never daily; Perplexity is not an engine; the old copy and the old client calls are gone", () => {
    const w = ui.words;
    assert.match(w.PROMPTS_INTRO, /once a week/);
    for (const v of Object.values(w)) if (typeof v === "string") assert.doesNotMatch(v, /daily|tenant|SE Ranking|DataForSEO|Perplexity|feed spend/i, v);
    assert.equal(w.visibilityText(null), "No check yet");
    assert.equal(w.visibilityText(71.6), "72 of 100");
    assert.deepEqual(w.checkWords(null), { main: "Not asked here", sub: null, tone: "none" });
    assert.equal(w.checkWords({ checked: true, shown: false, mentioned: false, position: null, linked: false, lastCheckedFor: "2026-10-14", nextDue: null, visibilityScore: 0 }).main, "No answer shown");
    const prompts = read("src/arion/pages/seo/SeoAIPrompts.tsx");
    assert.doesNotMatch(prompts, /sends this prompt to the engine daily/);
    assert.doesNotMatch(prompts, /No SE Ranking project linked yet/);
    assert.doesNotMatch(prompts, /#[0-9a-fA-F]{3,6}\b/, "no colors outside productTheme");
    const api = read("src/lib/arionApi.ts");
    assert.doesNotMatch(api, /export async function (getAIPrompts|setupAIPrompts|addAIPrompt|removeAIPrompt)\(/, "the old client calls are deleted");
    assert.match(api, /\/arion\/seo\/ai-search\/ours/);
    assert.match(api, /\/arion\/seo\/ai-prompts\/ours/);
    const search = read("src/arion/pages/seo/SeoAiSearch.tsx");
    assert.match(search, /arionApi\.getSeoAiSearchOurs\(/);
    assert.doesNotMatch(search, /AIRT|within 24 hours/);
    const usage = read("src/pages/settings/UsagePlanPage.tsx");
    assert.match(usage, /<SeoDataCostCard className=\{card\} \/>/);
    const card = read("src/pages/settings/SeoDataCostCard.tsx");
    assert.doesNotMatch(card, /#[0-9a-fA-F]{3,6}\b/);
  });
});
