// SEO rank pages RENDERED and clicked (SEO without SE Ranking, run 2): the
// Rankings header's SEO checks switch (on with the plan; the agency pauses) and this month's data bill,
// the Rankings page on our own rank tables, and Competitors on our readings
// (share of page one, positions on your keywords, link strength a dash).
//
// esbuild bundles the real pages with useArionContext, the insights payload
// hook, the report bar and the feature gate replaced by stubs; React draws them
// into jsdom; the test reads what a person reads and clicks what they click.
//
//   SW  the switch: the server's label and sentence; for the agency, the plain
//       sentence that switching on buys data at the add-on's price, the bill
//       line, and the button that writes PUT /seo/feed/switch; a client's own
//       team sees no button and no bill; a refused switch is said in words.
//   RK  Rankings: the switch sits at the top, a site with checks off says so,
//       readings from our tables are labelled as such, no vendor name.
//   CO  Competitors on our readings: your share of page one, a competitor's
//       positions beside yours, link strength a dash.
//
// Mutations that turn this file red: node scripts/dev/seo-rank-pages-mutation-check.mjs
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
globalThis.__seoRankWorld = world;
const SITE_ID = "5a7e0000-0000-4000-8000-0000000000b2";

const stubs = {
  name: "seo-rank-stubs",
  setup(b) {
    b.onResolve({ filter: /arion\/useArionContext$|\.\.\/useArionContext$/ }, () => ({ path: "ctx", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useArionInsightsPayload$/ }, () => ({ path: "payload", namespace: "stub" }));
    b.onResolve({ filter: /components\/insights\/ReportBar$/ }, () => ({ path: "reportbar", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useFeatureGate$/ }, () => ({ path: "gate", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => {
      if (a.path === "ctx") {
        return {
          loader: "js",
          contents: `
            const call = (name) => async (...args) => {
              const w = globalThis.__seoRankWorld;
              w.calls.push({ name, args });
              const ans = w.answers[name];
              if (typeof ans === "function") return ans(...args);
              if (ans === undefined) return null;
              return ans;
            };
            const arionApi = new Proxy({}, { get: (_, name) => call(String(name)) });
            export function useArionContext() {
              return {
                selectedSite: { siteId: "${SITE_ID}", seoAddonTier: "growth", primaryDomain: "fixture-roofing.test", wpUrl: "https://fixture-roofing.test" },
                activeSiteId: "${SITE_ID}",
                arionApi,
              };
            }`,
        };
      }
      if (a.path === "payload") return { loader: "js", contents: "export function useArionInsightsPayload() { return null; }" };
      if (a.path === "reportbar") return { loader: "js", contents: "export function ReportBar() { return null; }" };
      return { loader: "js", contents: "export function useFeatureGate() { return { allows: () => true, loading: false, features: {} }; }" };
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
        import { RankChecksSwitch, buysDataSentence, billLine } from "./src/arion/components/RankChecksSwitch.tsx";
        import { SeoRankings } from "./src/arion/pages/seo/SeoRankings.tsx";
        import { SeoCompetitors } from "./src/arion/pages/seo/SeoCompetitors.tsx";
        export { act, RankChecksSwitch, buysDataSentence, billLine, SeoRankings, SeoCompetitors };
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-rank-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; console.warn = realWarn; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  // Text nodes joined with spaces, then the space a node break puts before
  // punctuation or after "#" and "(" taken out, so it reads as a person reads it.
  return parts.join(" ").replace(/\s+/g, " ").replace(/\s+([.,)%])/g, "$1").replace(/([#(])\s+/g, "$1").trim();
}
const buttons = (el, re) => [...el.querySelectorAll("button")].filter((b) => re.test(text(b)));
// Word-bounded: "These rankings" is not a vendor.
const VENDORS = /\bSE ?Ranking|seranking|Ahrefs|Semrush|\bMoz\b|DataForSEO/i;
const NOT_SET_UP = "Rank checks are not switched on yet: the data feed account is not set up.";
// arion-api routes/arion/seoFeed.js SWITCH_WORDS (on with the plan, 23 Oct 2026).
const ON_LABEL = "Checks are on with your plan";
const ON_SENTENCE = "Rankings, AI mentions, the map grid, keyword data and backlinks are checked on your plan's schedule, inside its monthly limit.";
const PAUSED_LABEL = "Checks are paused for this website";
const PAUSED_SENTENCE = "Your agency paused the checks for this website. Nothing is checked or bought until they are turned back on.";
const PAUSE = "Pause checks for this website";
const RESUME = "Turn checks back on";

/** The GET /seo/feed/switch body (arion-api routes/arion/seoFeed.js shapeSwitch): on with the plan by default. */
function switchBody(over = {}) {
  return {
    siteId: SITE_ID, on: true, paused: false, label: ON_LABEL, explained: ON_SENTENCE, configured: true, notConfiguredMessage: null,
    tier: "growth", cadence: "weekly", everyDays: 7, keywordsCovered: 60, enginesCovered: 3,
    nextPullDay: "2026-10-19", lastPulledAt: null, switchedAt: null, switchedBy: null, canSwitch: true, button: PAUSE, history: [],
    monthCostUsd: 0, monthCostExact: 0, capUsd: 15, capSource: "tier",
    billWords: "What we paid for this website's data this month. It is part of the add-on's price and is never charged to the client.",
    ...over,
  };
}
const pausedBody = (over = {}) => switchBody({ on: false, paused: true, label: PAUSED_LABEL, explained: PAUSED_SENTENCE, nextPullDay: null, button: RESUME, switchedBy: "Bright Agency — Pat Person", switchedAt: "2026-10-20T15:00:00.000Z", ...over });
const clientView = (over = {}) => {
  const b = switchBody(over);
  delete b.monthCostUsd; delete b.monthCostExact; delete b.capUsd; delete b.capSource; delete b.billWords;
  return { ...b, canSwitch: false, button: null };
};

describe("SW: the SEO checks switch (on with the plan; the agency's switch pauses)", () => {
  test("agency, on with the plan: the server's label and sentence, the buys-data sentence, the bill, and a button that pauses; then turn back on", async () => {
    world.calls = [];
    world.answers = { getSeoFeedSwitch: switchBody(), setSeoFeedSwitch: pausedBody({ changed: true }) };
    const { host, unmount } = await ui.mount(ui.RankChecksSwitch, { siteId: SITE_ID });
    await settle();
    let t = text(host);
    assert.ok(t.startsWith(ON_LABEL));
    assert.ok(t.includes(ON_SENTENCE));
    assert.match(t, /Next check: Oct 19, 2026\./);
    assert.match(t, /The checks buy ranking data for this website at the price carried in the Growth SEO add-on; it is never charged to the client\. Each check reads up to 60 keywords on 3 search engines, every 7 days\./);
    assert.match(t, /This month's data bill for this website: \$0\.00 of the \$15\.00 monthly limit\./);
    assert.doesNotMatch(t, /feed spend|credits?\b/i, "the data bill, never feed spend or credits");
    const [btn] = buttons(host, new RegExp(`^${PAUSE}$`));
    assert.ok(btn, "the agency has the pause button");
    await click(btn);
    await settle();
    assert.deepEqual(world.calls.filter((c) => c.name === "setSeoFeedSwitch").map((c) => c.args), [[SITE_ID, false]], "one write, pausing this site");
    t = text(host);
    assert.ok(t.startsWith(PAUSED_LABEL));
    assert.ok(t.includes(PAUSED_SENTENCE));
    assert.doesNotMatch(t, /Next check:/);
    assert.match(t, /This month's data bill for this website/, "the agency still sees the bill line while paused");
    world.answers.setSeoFeedSwitch = switchBody({ changed: true });
    await click(buttons(host, new RegExp(`^${RESUME}$`))[0]);
    await settle();
    assert.deepEqual(world.calls.filter((c) => c.name === "setSeoFeedSwitch").map((c) => c.args), [[SITE_ID, false], [SITE_ID, true]]);
    assert.ok(text(host).startsWith(ON_LABEL));
    assert.equal(buttons(host, new RegExp(`^${PAUSE}$`)).length, 1, "the button pauses again");
    assert.doesNotMatch(text(host), VENDORS);
    unmount();
  });

  test("the data feed account not set up: the server's sentence is shown", async () => {
    world.calls = [];
    world.answers = { getSeoFeedSwitch: switchBody({ configured: false, notConfiguredMessage: NOT_SET_UP, explained: NOT_SET_UP }) };
    const { host, unmount } = await ui.mount(ui.RankChecksSwitch, { siteId: SITE_ID });
    await settle();
    assert.ok(text(host).includes(NOT_SET_UP));
    unmount();
  });

  test("a client's own team sees whether checks are on, with no button and no bill", async () => {
    world.calls = [];
    world.answers = { getSeoFeedSwitch: clientView() };
    const { host, unmount } = await ui.mount(ui.RankChecksSwitch, { siteId: SITE_ID });
    await settle();
    const t = text(host);
    assert.ok(t.startsWith(ON_LABEL));
    assert.equal(buttons(host, /Pause checks|Turn checks back on/).length, 0);
    assert.doesNotMatch(t, /data bill|\$/);
    assert.doesNotMatch(t, /The checks buy/);
    unmount();
  });

  test("a refused pause is said in the server's words and the state stays as it was", async () => {
    world.calls = [];
    world.answers = {
      getSeoFeedSwitch: switchBody(),
      setSeoFeedSwitch: () => { throw Object.assign(new Error("Only your agency can pause or turn back on the checks for this website."), { status: 403 }); },
    };
    const { host, unmount } = await ui.mount(ui.RankChecksSwitch, { siteId: SITE_ID });
    await settle();
    await click(buttons(host, new RegExp(`^${PAUSE}$`))[0]);
    await settle();
    const t = text(host);
    assert.match(t, /Only your agency can pause or turn back on the checks for this website\./);
    assert.ok(t.startsWith(ON_LABEL));
    unmount();
  });

  test("the sentences, pure", () => {
    assert.equal(ui.billLine({ monthCostUsd: undefined, capUsd: 15 }), null, "no bill for a caller who may not see it");
    assert.equal(ui.billLine({ monthCostUsd: 1.234, capUsd: 0 }), "This month's data bill for this website: $1.23.");
    assert.match(ui.buysDataSentence({ tier: null, everyDays: null, keywordsCovered: null, enginesCovered: null }), /this website's SEO add-on; it is never charged to the client\.$/);
  });
});

function rankings(over = {}) {
  const stats = { totalKeywords: 1, rankingKeywords: 1, avgPosition: 5, visibilityScore: 7, top10Count: 1, buckets: { top1: 0, top2_3: 0, top4_5: 1, top6_10: 0, top11_30: 0, top31_100: 0, notRanking: 0 }, movers: { jumped: 1, dropped: 0, unchanged: 0 }, trafficForecast: 0 };
  return {
    connected: true, projectId: null,
    range: { code: "30d", label: "Last 30 days", current: { start: "2026-09-17", end: "2026-10-16" }, prior: { start: "2026-08-18", end: "2026-09-16" }, days: 30 },
    filters: { provider: "all", device: "all" },
    engines: { metadata: [{ id: "google_desktop", name: "Google", label: "Google Desktop", type: "google", device: "desktop", region: null, isAi: false, canonical: false }], availableIds: ["google_desktop"], filteredIds: ["google_desktop"] },
    stats: { current: stats, prior: stats, delta: {} },
    keywords: [{ keywordId: 101, keyword: "roof repair", url: "https://fixture-roofing.test/repair", currentPosition: 5, previousPosition: 8, positionChange: 3, searchVolume: 0, difficulty: null, cpc: 0, competition: 0, engineCount: 1, rankingEngineCount: 1, enginesNotRanking: [], perEngine: [] }],
    distributionSeries: [{ date: "2026-10-15", top1: 0, top2_3: 0, top4_5: 1, top6_10: 0, top11_30: 0, top31_100: 0, notRanking: 0 }],
    upstreamError: null, dataSource: "ours",
    ...over,
  };
}

describe("RK: Rankings on our tables", () => {
  test("the switch is at the top; a site paused by hand says so; our readings are labelled ours; no vendor name", async () => {
    world.calls = [];
    world.answers = { getSeoRankings: rankings(), getSeoFeedSwitch: pausedBody() };
    const { host, unmount } = await ui.mount(ui.SeoRankings);
    await settle();
    const t = text(host);
    const sw = host.querySelector('[data-testid="rank-checks-switch"]');
    assert.ok(sw, "the switch is drawn on Rankings");
    const filterBar = buttons(host, /^See Full Details/)[0];
    assert.ok(sw.compareDocumentPosition(filterBar) & 4, "the switch sits above the filter bar");
    assert.ok(t.includes(PAUSED_SENTENCE), "a site paused by hand says so on Rankings");
    assert.match(t, /Rank tracking — our checks and the history moved in/);
    const reads = world.calls.filter((c) => c.name === "getSeoFeedSwitch");
    assert.ok(reads.length >= 1 && reads.every((c) => c.args.length === 1 && c.args[0] === SITE_ID), "the switch is read for this site");
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("a site still on the old rank tracker is labelled so, without the vendor's name", async () => {
    world.calls = [];
    const old = rankings();
    delete old.dataSource;
    world.answers = { getSeoRankings: old, getSeoFeedSwitch: switchBody() };
    const { host, unmount } = await ui.mount(ui.SeoRankings);
    await settle();
    const t = text(host);
    assert.match(t, /Rank tracking — the old rank tracker/);
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });
});

describe("CO: Competitors on our readings", () => {
  const comps = {
    connected: true, competitorLimit: 5, dataSource: "ours", ourLinkStrength: null, linkStrengthLabel: "Link strength (ours)",
    shareOfTop10: { you: 33.3, yourTop10: 1, places: 3, competitors: [{ domain: "rival-roofing.test", share: 66.7, top10: 2 }] },
    contentGap: [{ keywordId: "102", keyword: "gutter repair", searchVolume: null, ourPosition: 12, competitorPositions: [{ domain: "rival-roofing.test", position: 7 }] }],
    competitors: [{
      id: 7, domain: "rival-roofing.test", competitor: "rival-roofing.test", url: "rival-roofing.test", engines: ["google_desktop"],
      visibility: 20.1, visibility_score: 20.1, keywords: 2, traffic: null, overlap: 2, domainTrust: null, linkStrength: null,
      top10: 2, avgPosition: 4, shareOfTop10: 66.7, moves: { up: 1, down: 0 },
      positions: [{ keywordId: "101", keyword: "roof repair", position: 1, ourPosition: 3 }, { keywordId: "102", keyword: "gutter repair", position: 7, ourPosition: 12 }],
      added_at: "2026-01-02T06:00:00.000Z", source: "ours",
    }],
  };
  const seo = { connected: true, snapshot: { ownLinks: null, searchVisibility: 3.2, top10Count: 1 } };

  test("your share of page one, the competitor's page-one count and link strength as a dash", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    const t = text(host);
    assert.match(t, /Your share of page one 33\.3% 1 of 3 page-one places on your keywords/);
    assert.match(t, /Top competitor link strength \(ours\) —/);
    assert.match(t, /rival-roofing\.test #1 — link strength \(ours\)/);
    assert.match(t, /on page one: 2/);
    assert.match(t, /rival-roofing\.test 2 on page one 66\.7%/, "share of page one drawn from our counts");
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("a competitor's detail shows its positions beside yours on your keywords", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    await click(buttons(host, /^See Details/)[0]);
    await settle();
    const t = text(host);
    assert.match(t, /Positions on your keywords \(2\)/);
    assert.match(t, /roof repair #1 #3/);
    assert.match(t, /On page one 2 66\.7% of page-one places/);
    assert.match(t, /Link strength \(ours\) — comes with the link checks/);
    assert.match(t, /Visibility \(ours\) 20\.1% our formula, as yours/, "their visibility from our checks, labelled ours");
    const h2h = [...host.querySelectorAll("div")].find((d) => /^Head-to-Head:/.test(text(d)) && d.querySelector("svg"));
    const metrics = [...h2h.querySelectorAll("text.recharts-cartesian-axis-tick-value")].map(text).filter((x) => !/^-?[\d.,]+$/.test(x));
    assert.deepEqual(metrics, ["Visibility (ours)", "Page one"], "both visibilities are ours, so they are compared");
    unmount();
  });
});

describe("LS: the old vendor score is read nowhere on the SEO pages", () => {
  test("Competitors and the Overview's competitor widget read our link strength only (source pin)", () => {
    for (const f of ["src/arion/pages/seo/SeoCompetitors.tsx", "src/arion/pages/seo/SeoOverview.tsx"]) {
      const src = fs.readFileSync(new URL(f, ROOT), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      assert.doesNotMatch(src, /\.domainTrust\b/, `${f} reads the old vendor score`);
      assert.doesNotMatch(src, /Domain Trust/, `${f} prints "Domain Trust"`);
      assert.match(src, /linkStrengthOf\(/, `${f} reads our link strength`);
    }
    const util = fs.readFileSync(new URL("src/arion/utils/linkStrength.ts", ROOT), "utf8");
    assert.match(util, /typeof c\?\.linkStrength === 'number' \? c\.linkStrength : null/);
  });
});

describe("VI: search visibility is labelled ours and its formula is on the page", () => {
  test("the Rankings, Overview and Competitors cards say ours, and the glossary entry they open prints our formula (source pin)", () => {
    const strip = (f) => fs.readFileSync(new URL(f, ROOT), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    assert.match(strip("src/arion/pages/seo/SeoRankings.tsx"), /label="Search visibility \(ours\)"/);
    assert.equal((strip("src/arion/pages/seo/SeoOverview.tsx").match(/label="Search visibility \(ours\)"/g) || []).length, 2);
    assert.match(strip("src/arion/pages/seo/SeoCompetitors.tsx"), /label="Your visibility \(ours\)"/);
    for (const f of ["src/arion/pages/seo/SeoRankings.tsx", "src/arion/pages/seo/SeoOverview.tsx", "src/arion/pages/seo/SeoCompetitors.tsx"]) {
      assert.doesNotMatch(strip(f), /label="Search Visibility"|label="Your Visibility"/, `${f} has an unlabelled visibility card`);
    }
    const g = fs.readFileSync(new URL("src/arion/components/Glossary.tsx", ROOT), "utf8");
    const entry = g.slice(g.indexOf("search_visibility: {"), g.indexOf("top10_keywords: {"));
    assert.match(entry, /title: 'Search visibility \(ours\)'/);
    assert.match(entry, /Our formula: each keyword counts the share of clicks its position usually gets \(position 1: 27%, 2: 15%, 3: 11%, 4: 8%, 5: 7%, 6: 5%, 7: 4%, 8: 3%, 9: 2\.5%, 10: 2%/);
    assert.match(entry, /lower or not found: 0\.5%\), and the score is the average/);
  });
});
