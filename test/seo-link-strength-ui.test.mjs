// SEO link strength and keyword data, RENDERED (SEO without SE Ranking, run 3):
// the Competitors page shows our own link strength beside the competitors' and
// prints the published formula; the Site Audit's card is "Link strength (ours)"
// from our link check and hides with no check; the Overview's competitor widget
// has the website's own row; the Keywords research card labels difficulty ours
// and shows a dash, never 0, for a missing figure.
//
// The harness is the skeptic render test's (esbuild bundles the real pages with
// stubbed context; React draws them into jsdom).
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
// Charts measure their box; jsdom lays nothing out, so every box is 800 x 300
// and recharts draws its axes (the names on a bar chart are its tick labels).
// (a legend or a tooltip is a small box, so it leaves the plot its room).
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

// The page's world: the selected site and the API, recorded.
const world = { calls: [], answers: {} };
globalThis.__seoWorld = world;
const SITE_ID = "5a7e0000-0000-4000-8000-0000000000a1";

const stubs = {
  name: "seo-stubs",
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
              const w = globalThis.__seoWorld;
              w.calls.push({ name, args });
              const ans = w.answers[name];
              if (typeof ans === "function") return ans(...args);
              if (ans === undefined) return null;
              return ans;
            };
            const arionApi = new Proxy({}, { get: (_, name) => call(String(name)) });
            export function useArionContext() {
              return {
                selectedSite: { siteId: "${SITE_ID}", seoAddonTier: "growth", primaryDomain: "fixture-landscaping.test", wpUrl: "https://fixture-landscaping.test" },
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
        import { SeoSiteAudit } from "./src/arion/pages/seo/SeoSiteAudit.tsx";
        import { SeoCompetitors } from "./src/arion/pages/seo/SeoCompetitors.tsx";
        import { HealthScoreStatCard, healthWords } from "./src/arion/pages/seo/SeoOverview.tsx";
        import { RealVisitorVitals } from "./src/arion/pages/website/PerformanceCache.tsx";
        export { act, SeoSiteAudit, SeoCompetitors, HealthScoreStatCard, healthWords, RealVisitorVitals };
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-link-strength-render-"));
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
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const buttons = (el, re) => [...el.querySelectorAll("button")].filter((b) => re.test(text(b)));
const VENDORS = /SE Ranking|seranking|Ahrefs|Semrush|Moz\b|DataForSEO/i;

function ourAudit(extra = {}) {
  return {
    connected: true, status: "complete", projectId: null, auditId: "42",
    healthScore: 81, healthScoreSource: "ours", scoreLabel: "Our score",
    pagesCrawled: 12, pagesWithIssues: 3, pagesHealthy: 9,
    lastAuditDate: "2026-10-15T08:00:00.000Z", nextScheduledDate: "2026-10-22T08:00:00.000Z",
    issues: { errors: 1, warnings: 2, notices: 3, passed: 40, total: 6 },
    deltas: null, history: {}, topIssues: [], allIssues: [], pages: [], topPagesByIssues: [], issueCategories: [],
    indexability: null, httpStatus: null, domain: null, coreWebVitals: null, pageDistribution: null,
    foundResources: null, foundLinks: null, recheck: { running: false }, lastFailure: null,
    ...extra,
  };
}
const pluginAudit = { status: "ok", links: { status: "ok", message: null, summary: { pages_scanned: 5 } }, media: { status: "ok", message: null, summary: { attachments_scanned: 2 } }, issues: [], counts: { error: 0, warning: 0, notice: 0 }, limits: "Reads posts and pages.", checkedAt: "2026-10-16T00:00:00Z" };


describe("LS: our link strength on Competitors", () => {
  const WORDS = "Link strength is our own figure, 0 to 100. Points = 0.75 x log10(1 + linking websites) + 0.25 x log10(1 + links).";
  const comps = {
    connected: true, competitorLimit: 5, dataSource: "ours", ourLinkStrength: 41, linkStrengthLabel: "Link strength (ours)",
    linkStrengthFormula: { version: "ls-1", words: WORDS },
    competitors: [
      { id: 7, domain: "rival-landscaping.test", competitor: "rival-landscaping.test", url: "https://rival-landscaping.test", linkStrength: 77, top10: 2, visibility: 20, keywords: 3, moves: { up: 0, down: 0 }, positions: [] },
      { id: 8, domain: "new-rival.test", competitor: "new-rival.test", url: "https://new-rival.test", linkStrength: null, top10: 0, visibility: null, keywords: null, moves: { up: 0, down: 0 }, positions: [] },
    ],
    contentGap: [],
  };
  const seo = { connected: true, snapshot: { ownLinks: { checkedOn: "2026-10-12", referringDomains: 41, newDomains: 3, lostDomains: 1, linkStrength: 41 }, ourLinkStrength: 41, searchVisibility: 3.2, top10Count: 1 } };

  test("the strongest competitor's link strength, ours on the leaderboard, a dash for an unchecked website, and the formula printed", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    const t = text(host);
    assert.match(t, /Top competitor link strength \(ours\) 77 rival-landscaping\.test/);
    assert.match(t, /Sites linking to you 41/);
    const ticks = [...host.querySelectorAll("text.recharts-cartesian-axis-tick-value")].map(text);
    assert.ok(ticks.some((x) => /fixture-landscaping\.test/.test(x)), `the website itself is on the leaderboard (${ticks.join(", ")})`);
    assert.match(t, /How we score link strength/);
    assert.ok(t.includes(WORDS), "the published formula is printed");
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("before any link check: no score of ours is drawn as 0 and no formula line is invented", async () => {
    world.calls = [];
    world.answers = { getSeo: { connected: true, snapshot: { ownLinks: null } }, getSeoCompetitors: { ...comps, ourLinkStrength: null, linkStrengthFormula: null, competitors: comps.competitors.map((c) => ({ ...c, linkStrength: null })) } };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    const t = text(host);
    assert.match(t, /No link strength yet/);
    assert.doesNotMatch(t, /How we score link strength/);
    unmount();
  });

  test("a first link check (nothing to compare) says so instead of '0 new, 0 lost'; a known change prints its numbers", async () => {
    world.calls = [];
    world.answers = { getSeo: { connected: true, snapshot: { ownLinks: { checkedOn: "2026-10-12", referringDomains: 41, newDomains: null, lostDomains: null } } }, getSeoCompetitors: comps };
    const first = await ui.mount(ui.SeoCompetitors);
    await settle();
    const t1 = text(first.host);
    assert.match(t1, /the first check, nothing to compare yet/);
    assert.doesNotMatch(t1, /0 new|0 lost|null new|null lost/);
    first.unmount();
    world.answers = { getSeo: { connected: true, snapshot: { ownLinks: { checkedOn: "2026-10-12", referringDomains: 41, newDomains: 3, lostDomains: null } } }, getSeoCompetitors: comps };
    const cut = await ui.mount(ui.SeoCompetitors);
    await settle();
    const t2 = text(cut.host);
    assert.match(t2, /link check \u00b7 3 new/);
    assert.doesNotMatch(t2, /lost/, "nothing is called lost when the list was cut short");
    cut.unmount();
  });
});

describe("SA: the Site Audit link card", () => {
  test("with a link check: 'Link strength (ours)' with our number, the linking websites, the links and when it was checked", async () => {
    world.calls = [];
    world.answers = {
      getSeoAudit: ourAudit({ domain: { linkStrength: 41, linkStrengthLabel: "Link strength (ours)", referringDomains: 41, backlinks: 380, checkedOn: "2026-10-12", source: "feed", domainTrust: null, pagesInGoogle: null, expirationDate: null } }),
      getSeoPluginAudit: pluginAudit,
    };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    const t = text(host);
    assert.match(t, /Link strength \(ours\) How strongly other websites link to yours, from our latest link check/);
    assert.match(t, /Link strength \(ours\) 41 0 to 100, our formula/);
    assert.match(t, /Websites linking to you 41/);
    assert.match(t, /Links 380 links to your website/);
    assert.match(t, /from our link check/);
    assert.doesNotMatch(t, /Domain Trust|Domain Metrics/);
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("with no link check the card is hidden", async () => {
    world.calls = [];
    world.answers = { getSeoAudit: ourAudit({ domain: null }), getSeoPluginAudit: pluginAudit };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    const t = text(host);
    assert.doesNotMatch(t, /Link strength \(ours\)|Websites linking to you/);
    unmount();
  });
});

describe("KW: keyword research and the Overview widget (source pins)", () => {
  const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8");
  test("the research card labels difficulty from the answer, and a missing figure is a dash, never 0", () => {
    const s = read("src/arion/pages/seo/SeoKeywords.tsx");
    assert.match(s, /const difficultyLabel = researchData\?\.difficultyLabel \|\| 'Difficulty';/);
    assert.match(s, /<th style=\{th\}>\{difficultyLabel\}<\/th>/);
    assert.match(s, /typeof n === 'number' \? n\.toLocaleString\(\) : '—'/);
    assert.match(s, /How we score difficulty/);
    assert.doesNotMatch(s, /row\.volume\.toLocaleString\(\)|row\.cpc\.toFixed/, "no number is assumed present");
  });
  test("the Overview's competitor widget has the website's own row from our link strength", () => {
    const s = read("src/arion/pages/seo/SeoOverview.tsx");
    assert.match(s, /ours=\{typeof comp\?\.ourLinkStrength === 'number' \? comp\.ourLinkStrength : null\}/);
    assert.match(s, /Your website/);
  });
});

describe("OP: Opportunities carry our keyword data (source pin)", () => {
  test("searches a month and our difficulty, a dash when the cache has none", () => {
    const s = fs.readFileSync(new URL("src/arion/pages/seo/SeoOpportunities.tsx", ROOT), "utf8");
    assert.match(s, /<th style=\{th\}>Searches a month<\/th>/);
    assert.match(s, /<th style=\{th\}>Difficulty \(ours\)<\/th>/);
    assert.match(s, /typeof r\.monthlySearches === 'number' \? r\.monthlySearches\.toLocaleString\(\) : '—'/);
    assert.match(s, /typeof r\.difficulty === 'number' \? r\.difficulty : '—'/);
  });
});

describe("CA: the Content Agent's keyword source (source pin)", () => {
  test("our keyword data is a choice beside the earlier tool, which names no vendor", () => {
    const s = fs.readFileSync(new URL("src/pages/argus/ArgusAgentPage.tsx", ROOT), "utf8");
    assert.match(s, /\{ value: "ours", label: "Our keyword data \(when the website's rank checks are on\)" \}/);
    assert.doesNotMatch(s.slice(s.indexOf("KEYWORD_SOURCES"), s.indexOf("KEYWORD_SOURCES") + 600), VENDORS);
  });
});

test("the glossary's AI mentions name the engines we check: Claude in, Perplexity never (Brandon, 11 Oct 2026)", () => {
  const src = fs.readFileSync(new URL("src/arion/components/Glossary.tsx", ROOT), "utf8");
  assert.doesNotMatch(src, /Perplexity/);
  assert.match(src, /ChatGPT, Gemini, Claude/);
});
