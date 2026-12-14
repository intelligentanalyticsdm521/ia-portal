// SEO > Reports RENDERED and clicked (SEO without SE Ranking, run 3; arion-api
// routes/arion/seoReports.js). esbuild bundles the real page with
// useArionContext replaced by a stub; React draws it into jsdom; the test reads
// what a person reads and clicks what they click. jsdom is not the browser:
// this is not a walk, and the page stays on the not-yet-driven list.
//
//   RP1 the report for the last 30 days: the title, what changed, the numbers
//       labelled ours, the formula; nothing downloads on its own
//   RP2 Keep this report writes one report and lists it again
//   RP3 the schedule: weekly, the addresses typed, one write
//   RP4 Download PDF fetches that report's PDF only when pressed
//   RP5 the email column says what happened in words
//   RP6 D-SEO-REPORT-CADENCE-NOT-BY-TIER (10 Dec 2026): How often offers every
//       week, every 2 weeks and every month (the Growth default is every 2
//       weeks); a default every-2-weeks schedule shows as chosen; choosing
//       Every 2 weeks saves 'biweekly'
//
// MUTATION (run by hand 2026-10-16; RED, restored, GREEN):
//   SeoReports.tsx onClick={() => download(r.reportId)} -> onClick={() => {}}  -> RP4 RED
import { test, before, after } from "node:test";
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
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || ((cb) => setTimeout(() => cb(Date.now()), 0));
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
globalThis.__seoReportsWorld = world;
const SITE_ID = "5a7e0000-0000-4000-8000-0000000000e1";

const stubs = {
  name: "seo-reports-stubs",
  setup(b) {
    b.onResolve({ filter: /arion\/useArionContext$|\.\.\/useArionContext$/ }, () => ({ path: "ctx", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
      loader: "js",
      contents: `
        const call = (name) => async (...args) => {
          const w = globalThis.__seoReportsWorld;
          w.calls.push({ name, args });
          const ans = w.answers[name];
          if (typeof ans === "function") return ans(...args);
          return ans === undefined ? null : ans;
        };
        const arionApi = new Proxy({}, { get: (_, name) => call(String(name)) });
        export function useArionContext() {
          return { selectedSite: { siteId: "${SITE_ID}", seoAddonTier: "growth", primaryDomain: "fixture-plumbing.test" }, activeSiteId: "${SITE_ID}", arionApi };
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
        import { SeoReports, emailWords } from "./src/arion/pages/seo/SeoReports.tsx";
        export { act, SeoReports, emailWords };
        const FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };
        export async function mount(C) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          await act(async () => { root.render(createElement(MemoryRouter, { future: FUTURE }, createElement(C))); });
          return { host, unmount: () => act(() => root.unmount()) };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seo-reports-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function setValue(el, value) {
  const proto = el.tagName === "SELECT" ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  await ui.act(async () => { el.dispatchEvent(new window.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); await ticks(); });
}
function text(el) {
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").replace(/\s+([.,)%:])/g, "$1").replace(/([(])\s+/g, "$1").trim();
}
const buttons = (el, re) => [...el.querySelectorAll("button")].filter((b) => re.test(text(b)));
const VENDORS = /\bSE ?Ranking|seranking|DataForSEO|Domain Trust|Domain Authority|Ahrefs|Semrush|\bMoz\b|Majestic/i;

const MODEL = {
  version: 1, title: "SEO report for Fixture Plumbing", business: { name: "Fixture Plumbing" },
  site: { domain: "fixture-plumbing.test", plan: "growth" }, agency: { name: "Northfield Marketing", phone: null, website: null },
  period: { start: "2026-09-16", end: "2026-10-15", label: "16 September to 15 October 2026" }, madeAt: "2026-10-16T12:00:00Z",
  rankings: { label: "Search visibility (ours)", formula: "Our weighted measure of how visible you are for your tracked terms: each search counts by the share of clicks its position usually gets.", available: true, visibility: 42.5 },
  movers: { up: [{ keyword: "emergency plumber", from: 9, to: 3, change: 6 }], down: [] },
  audit: { label: "Our audit score", available: true, score: 81 }, links: { label: "Link strength (ours)", available: true, strength: 44 },
  ai: { label: "AI visibility (ours)", available: false, words: "No AI answer checks of ours fall in this period yet." },
  changes: ["Search visibility (ours) went up 12.5 points to 42.5.", "1 more keyword reached page one."],
};
const ROWS = [
  { label: "Search visibility (ours)", value: "42.5", note: "up 12.5 points" },
  { label: "Our audit score", value: "81", note: "up 6 points · 2 errors, 5 warnings" },
  { label: "Link strength (ours)", value: "44", note: "up 4 points" },
];
const LIST = (reports = [], schedule = null) => ({
  siteId: SITE_ID, schedule, scheduleWords: schedule && schedule.enabled ? "A report for the week before goes out every Monday." : "No report is scheduled for this website.",
  recipientsWords: "It goes to the business's own email address.", maxRecipients: 5, reports,
});
const KEPT = { reportId: "5", kind: "by_hand", state: "built", title: MODEL.title, periodStart: "2026-09-16", periodEnd: "2026-10-15", emailStatus: null, emailedTo: [], emailSentAt: null, madeBy: "Pat Doe", madeAt: "2026-10-16T12:00:00Z", error: null };

test("RP1-RP4 the report, Keep this report, the schedule and Download PDF, each one write on its own button", async () => {
  world.calls = [];
  let kept = false;
  let sched = null;
  world.answers = {
    getSeoReports: () => LIST(kept ? [KEPT] : [], sched),
    getSeoReportPreview: { model: MODEL, rows: ROWS },
    makeSeoReport: () => { kept = true; return { ...LIST([KEPT]), reportId: "5", model: MODEL, rows: ROWS }; },
    saveSeoReportSchedule: (siteId, cadence, recipients) => {
      sched = { scheduleId: "1", cadence, enabled: true, recipients, nextDueOn: "2026-10-19", setBy: "Pat Doe", updatedAt: "2026-10-16T12:00:00Z" };
      return LIST(kept ? [KEPT] : [], sched);
    },
    downloadSeoReportPdf: undefined,
  };
  const { host, unmount } = await ui.mount(ui.SeoReports);
  await settle();
  let t = text(host);
  assert.match(t, /SEO report for Fixture Plumbing/);
  assert.match(t, /16 September to 15 October 2026 · prepared by Northfield Marketing/);
  assert.match(t, /What changed Search visibility \(ours\) went up 12\.5 points to 42\.5\./);
  assert.match(t, /Link strength \(ours\) 44 up 4 points/);
  assert.match(t, /Our weighted measure of how visible you are/);
  assert.match(t, /Up 6: emergency plumber \(9 to 3\)/);
  assert.match(t, /No report is scheduled for this website\./);
  assert.match(t, /No report has been kept yet/);
  assert.match(t, /Want Northfield Marketing to interpret these reports/);
  assert.doesNotMatch(t, VENDORS);
  assert.equal(world.calls.filter((c) => c.name === "downloadSeoReportPdf").length, 0, "nothing downloads on its own");

  // RP2: Keep this report
  await click(buttons(host, /^Keep this report$/)[0]);
  await settle();
  assert.deepEqual(world.calls.filter((c) => c.name === "makeSeoReport").map((c) => c.args), [[SITE_ID]]);
  t = text(host);
  assert.match(t, /Kept by hand; not emailed\./);
  assert.match(t, /by Pat Doe/);

  // RP3: the schedule
  await setValue(host.querySelector("#seo-report-cadence"), "weekly");
  await setValue(host.querySelector("#seo-report-who"), "owner@fixture-plumbing.test, manager@fixture-plumbing.test");
  await click(buttons(host, /^Save schedule$/)[0]);
  await settle();
  assert.deepEqual(world.calls.filter((c) => c.name === "saveSeoReportSchedule").map((c) => c.args),
    [[SITE_ID, "weekly", ["owner@fixture-plumbing.test", "manager@fixture-plumbing.test"]]]);
  t = text(host);
  assert.match(t, /A report for the week before goes out every Monday\./);
  assert.match(t, /Next report: Oct 19, 2026 · set by Pat Doe/);

  // RP4: Download PDF, only when pressed
  const [dl] = buttons(host, /^Download PDF$/);
  assert.ok(dl, "a kept report has its Download PDF button");
  await click(dl);
  await settle();
  assert.deepEqual(world.calls.filter((c) => c.name === "downloadSeoReportPdf").map((c) => c.args), [[SITE_ID, "5"]]);
  assert.doesNotMatch(text(host), VENDORS);
  unmount();
});

test("RP5 the email column, in words", () => {
  const w = (emailStatus, kind = "scheduled", emailedTo = []) => ui.emailWords({ kind, emailStatus, emailedTo });
  assert.equal(w("sent", "scheduled", ["a@b.test"]), "Emailed to a@b.test.");
  assert.equal(w(null, "by_hand"), "Kept by hand; not emailed.");
  assert.equal(w("not_attempted:disabled"), "Not emailed: report emails are switched off.");
  assert.equal(w("not_attempted:no_email_on_file"), "Not emailed: there is no email address to send it to.");
  assert.equal(w("suppressed:unsubscribed"), "Not emailed: the person it goes to asked not to get these emails.");
  assert.equal(w("failed:http_500"), "The email could not be sent.");
  assert.equal(w("not_attempted:sender_not_configured"), "Not emailed: email sending is not set up yet.");
});

test("RP6 How often: every week, every 2 weeks, every month; a biweekly default shows chosen and saves as biweekly", async () => {
  world.calls = [];
  let sched = { scheduleId: "3", cadence: "biweekly", enabled: true, recipients: [], nextDueOn: "2026-12-21", setBy: "Default for the SEO add-on", updatedAt: "2026-12-10T12:00:00Z" };
  const words = "A report for the two weeks before goes out every other Monday.";
  world.answers = {
    getSeoReports: () => ({ ...LIST([], sched), scheduleWords: words }),
    getSeoReportPreview: { model: MODEL, rows: ROWS },
    saveSeoReportSchedule: (siteId, cadence, recipients) => {
      sched = { ...sched, cadence, recipients, setBy: "Pat Doe" };
      return { ...LIST([], sched), scheduleWords: words };
    },
  };
  const { host, unmount } = await ui.mount(ui.SeoReports);
  await settle();
  const select = host.querySelector("#seo-report-cadence");
  assert.deepEqual([...select.options].map((o) => [o.value, o.textContent]),
    [["off", "No scheduled report"], ["weekly", "Every week"], ["biweekly", "Every 2 weeks"], ["monthly", "Every month"]]);
  assert.equal(select.value, "biweekly", "the Growth default shows as every 2 weeks, not blank");
  const t = text(host);
  assert.match(t, /goes out every other Monday/);
  assert.match(t, /Next report: Dec 21, 2026 · set by Default for the SEO add-on/);

  await setValue(select, "monthly");
  await setValue(select, "biweekly");
  await click(buttons(host, /^Save schedule$/)[0]);
  await settle();
  assert.deepEqual(world.calls.filter((c) => c.name === "saveSeoReportSchedule").map((c) => c.args[1]), ["biweekly"]);
  unmount();
});
