// SEO pages RENDERED and clicked, not read as source text: the holes the
// skeptic pass of 16 Oct 2026 found after the SEO Phase 1 free-sources run
// (SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md; arion-api serves the Site
// Audit from OUR crawl since 29d9f09, healthScoreSource 'ours').
//
// esbuild bundles the real pages with useArionContext, the insights payload
// hook, the report bar and the feature gate replaced by stubs; React draws them
// into jsdom; the test reads what a person reads and clicks what they click.
//
//   SA  Site Audit: our score is labelled "Our score" (it read "Computed
//       (awaiting next audit for official score)"); the server's own sentence
//       is shown when no audit has run (it read "SE Ranking may be catching
//       up"); the Recheck button that sentence names exists, posts the recheck
//       and shows a refusal in words; no vendor name anywhere on the page.
//   CO  Competitors: with no score of ours for the site, the Link strength tab,
//       the leaderboard and Share of page one make no you-versus-them claim
//       (they drew "Your DT 0", every competitor "Above you", "Your Share
//       0.0%"). Since run 2 the authority figure is our link strength only: the
//       old vendor score (domainTrust) is never shown, a competitor without our
//       link strength is a dash.
//   OV  Overview: the audit score card with no audit says "No audit yet",
//       never "At Risk", and is labelled ours.
//
// Mutations that turn this file red: node scripts/dev/seo-skeptic-mutation-check.mjs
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-skeptic-render-"));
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

describe("SA: Site Audit on our crawl", () => {
  test("a finished audit of ours is labelled 'Our score', has a Recheck button, and names no vendor", async () => {
    world.calls = [];
    world.answers = { getSeoAudit: ourAudit(), getSeoPluginAudit: pluginAudit };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    const t = text(host);
    assert.match(t, /Our score/, "our score is labelled ours");
    assert.doesNotMatch(t, /Computed \(awaiting next audit for official score\)/);
    assert.doesNotMatch(t, VENDORS, "no vendor name on the Site Audit page");
    assert.equal(buttons(host, /^Recheck$/).length, 1, "a Recheck button beside See Full Report");
    unmount();
  });

  test("no audit yet: the server's sentence is shown with the Recheck button it names; pressing it posts the recheck and reloads", async () => {
    world.calls = [];
    const none = { connected: true, status: "unavailable", auditId: null, projectId: null, message: "No site audit has run yet. The first one starts with the next scheduled check, or press Recheck to start it now.", recheck: { running: false }, lastFailure: null, canRecheck: true };
    let audits = 0;
    world.answers = {
      getSeoAudit: () => { audits += 1; return audits === 1 ? none : { connected: true, status: "running", auditId: "43", message: "Your first site audit is running. Check back in a few minutes; a big site takes longer.", recheck: { running: true } }; },
      getSeoPluginAudit: pluginAudit,
      recheckSeoAudit: { status: "queued", auditRunId: "43", message: "The site audit is queued." },
    };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    assert.match(text(host), /No site audit has run yet\. The first one starts with the next scheduled check, or press Recheck to start it now\./);
    assert.doesNotMatch(text(host), VENDORS);
    const [btn] = buttons(host, /^Recheck$/);
    assert.ok(btn, "the Recheck button the sentence names is on the page");
    await click(btn);
    await settle();
    const posted = world.calls.filter((c) => c.name === "recheckSeoAudit");
    assert.equal(posted.length, 1, "one recheck posted");
    assert.deepEqual(posted[0].args, [SITE_ID]);
    assert.equal(world.calls.filter((c) => c.name === "getSeoAudit").length, 2, "the audit is read again after the recheck is queued");
    assert.match(text(host), /Your first site audit is running\./, "the running sentence from the server shows after the reload");
    unmount();
  });

  test("a refused recheck (once an hour) is said in the server's words beside the button", async () => {
    world.calls = [];
    const none = { connected: true, status: "unavailable", message: "No site audit has run yet. The first one starts with the next scheduled check, or press Recheck to start it now.", recheck: { running: false } };
    world.answers = {
      getSeoAudit: none,
      getSeoPluginAudit: pluginAudit,
      recheckSeoAudit: () => { throw Object.assign(new Error("This website was checked by hand less than 60 minutes ago. Try again after that."), { status: 429 }); },
    };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    await click(buttons(host, /^Recheck$/)[0]);
    assert.match(text(host), /This website was checked by hand less than 60 minutes ago\. Try again after that\./);
    assert.equal(world.calls.filter((c) => c.name === "getSeoAudit").length, 1, "nothing queued, nothing reloaded");
    unmount();
  });

  test("an audit already running greys the button out instead of offering a second one", async () => {
    world.calls = [];
    world.answers = { getSeoAudit: ourAudit({ recheck: { running: true, auditRunId: "44", status: "running" } }), getSeoPluginAudit: pluginAudit };
    const { host, unmount } = await ui.mount(ui.SeoSiteAudit);
    await settle();
    const [btn] = buttons(host, /^Audit running…$/);
    assert.ok(btn && btn.disabled, "the button says the audit is running and cannot be pressed");
    unmount();
  });
});

describe("CO: Competitors with no score of ours for the site", () => {
  const comps = {
    connected: true, competitorLimit: 5, contentGap: [],
    competitors: [
      { id: 1, domain: "rival-one.test", domainTrust: 41, keywords: 30, visibility_score: 2.5 },
      { id: 2, domain: "rival-two.test", domainTrust: 12, keywords: 8, visibility_score: 0.4 },
    ],
  };
  const seo = { connected: true, snapshot: { ownLinks: null, searchVisibility: 3.2, top10Count: 4 } };

  test("the Link strength tab lists the competitors with a dash, never the old vendor score, and makes no you-versus-them claim", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    assert.match(text(host), /No link check on file yet/);
    await click(buttons(host, /^See Full Analysis/)[0]);
    const t = text(host);
    assert.match(t, /There is no authority score for fixture-landscaping\.test yet, so this tab does not compare you with your competitors\./);
    assert.doesNotMatch(t, /Your DT|Your link strength/);
    assert.doesNotMatch(t, /Above you — close the gap|Stronger than you|You lead the tracked competitive set/);
    assert.match(t, /Link strength \(ours\)/);
    assert.match(t, /rival-one\.test —/, "a competitor without our link strength is a dash");
    assert.doesNotMatch(t, /\b41\b|\b12\b/, "the old vendor score (domainTrust) is never shown");
    assert.doesNotMatch(t, /Domain Trust/);
    assert.doesNotMatch(t, VENDORS);
    unmount();
  });

  test("the leaderboard with no link strength of ours says so in words and draws no bar at 0", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    const board = [...host.querySelectorAll("div")].find((d) => /^Link strength leaderboard/.test(text(d)));
    assert.ok(board, "the leaderboard widget is on the page");
    assert.match(text(board), /No link strength yet\. Our link strength comes with the link checks; until then it shows a dash\./);
    assert.equal(board.querySelector("svg.recharts-surface"), null, "no chart drawn from missing numbers");
    unmount();
  });

  test("the leaderboard draws the competitors with our link strength only; your site is not a bar at 0", async () => {
    world.calls = [];
    const scored = { ...comps, competitors: comps.competitors.map((c, i) => ({ ...c, linkStrength: [55, 20][i] })) };
    world.answers = { getSeo: seo, getSeoCompetitors: scored };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    const board = [...host.querySelectorAll("div")].find((d) => /^Link strength leaderboard/.test(text(d)) && d.querySelector("svg"));
    assert.ok(board, "the leaderboard chart is drawn");
    // The sites drawn are the chart's category labels (a bar at 0 has no
    // width to draw, but its label is still on the axis).
    const sites = [...board.querySelectorAll("text.recharts-cartesian-axis-tick-value")].map(text).filter((t) => !/^-?[\d.,]+$/.test(t));
    assert.deepEqual(sites.sort(), ["rival-one.test", "rival-two.test"]);
    unmount();
  });

  test("a competitor's head-to-head compares only what both sides have: no Domain Trust or traffic bar for you at 0", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    await click(buttons(host, /^See Details/)[0]);
    await settle();
    const h2h = [...host.querySelectorAll("div")].find((d) => /^Head-to-Head:/.test(text(d)) && d.querySelector("svg"));
    assert.ok(h2h, "the head-to-head chart is drawn");
    // The metrics compared are the chart's category labels (the other tick
    // labels are the value axis's numbers).
    const metrics = [...h2h.querySelectorAll("text.recharts-cartesian-axis-tick-value")].map(text).filter((t) => !/^-?[\d.,]+$/.test(t));
    assert.deepEqual(metrics, ["Keywords"], "the old tracker's visibility is its own score: not compared with ours");
    assert.doesNotMatch(text(host), /2\.5%/, "the old tracker's visibility for a competitor is never shown");
    assert.match(text(host), /Visibility \(ours\) — from our rank checks/);
    unmount();
  });

  test("Share of page one not counted yet shows a dash for your share and the gap, never 0.0% and 'to close'", async () => {
    world.calls = [];
    world.answers = { getSeo: seo, getSeoCompetitors: comps };
    const { host, unmount } = await ui.mount(ui.SeoCompetitors);
    await settle();
    await click(buttons(host, /^See Full Analysis/)[0]);
    await click(buttons(host, /^Share of page one$/)[0]);
    const t = text(host);
    assert.match(t, /Your Share — not counted yet/);
    assert.match(t, /Market Gap — needs our rank checks/);
    assert.doesNotMatch(t, /\(you\)/, "your site is not a row with a made-up score");
    unmount();
  });
});

describe("OV: the Overview's audit score card", () => {
  test("no audit: 'No audit yet', labelled ours, never 'At Risk'", async () => {
    const { host, unmount } = await ui.mount(ui.HealthScoreStatCard, { score: null });
    const t = text(host);
    assert.match(t, /Our audit score/);
    assert.match(t, /No audit yet/);
    assert.doesNotMatch(t, /At Risk/);
    unmount();
  });

  test("a score of ours is rated as before", async () => {
    assert.deepEqual(ui.healthWords(85).label, "Strong");
    assert.deepEqual(ui.healthWords(10).label, "At Risk");
    assert.deepEqual(ui.healthWords(null).label, "No audit yet");
    const { host, unmount } = await ui.mount(ui.HealthScoreStatCard, { score: 62 });
    assert.match(text(host), /62 Needs Attention/);
    unmount();
  });
});

describe("CWV: the real-visitor row on Website > Performance", () => {
  test("a number Google had no real-visitor data for says it is from the lab test", async () => {
    world.calls = [];
    world.answers = { getCoreWebVitals: {
      status: "ok", source: "field_page", headlineStrategy: "mobile", testedOn: "2026-10-01",
      metrics: { lcp: { p75: 1900, rating: "good", from: "lab" }, inp: { p75: 120, rating: "good", from: "field" }, cls: { p75: 0.02, rating: "good", from: "field" } },
    } };
    const { host, unmount } = await ui.mount(ui.RealVisitorVitals, { siteId: SITE_ID });
    await settle();
    const t = text(host);
    assert.match(t, /What real Chrome visitors to your home page got over the last 28 days/);
    assert.match(t, /Largest Contentful Paint 1\.90s Good · from the lab test/);
    assert.match(t, /Interaction to Next Paint 120ms Good Cumulative Layout Shift/, "the real-visitor numbers carry no lab note");
    assert.equal(t.split("from the lab test").length - 1, 1);
    unmount();
  });
});

describe("IA Insights Reports: no vendor on screen", () => {
  // The page is a 2,000-line report of many modals, so its words are read from
  // the code (comments removed): what runs and what a person sees.
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  test("the presence score's rank component and the report notes name no vendor", () => {
    const src = code(fs.readFileSync(new URL("src/arion/pages/analytics/IAInsightsReports.tsx", ROOT), "utf8"));
    assert.doesNotMatch(src, /SE Ranking/);
    assert.match(src, /source: 'Rank tracking'/);
  });
});

describe("Market Monitor: an unmeasured page change", () => {
  test("shows a dash and is left out of the size buckets, never 0 %", () => {
    const src = fs.readFileSync(new URL("src/arion/pages/seo/SeoMarketMonitor.tsx", ROOT), "utf8");
    assert.match(src, /if \(pc\.changeMagnitude == null\) continue;/);
    assert.match(src, /\{p\.changeMagnitude == null \? '—' : `\$\{Math\.round\(p\.changeMagnitude \* 100\)\}%`\}/);
  });
});
