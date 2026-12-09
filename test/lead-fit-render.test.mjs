// The lead fit check, RENDERED (18 Nov 2026): the lead window's "Is it a fit?"
// (components/spark/LeadFitPanel.tsx, mockup screen 2) and Find leads' "Strong
// fit questions (up to five)" (components/spark/LeadFitQuestions.tsx, mockup
// screen 3, the global version). esbuild bundles the real components with the
// SPARK API hook replaced by a recorder; React draws them into jsdom and the
// tests press their buttons.
//
// Sample data only: the mockup's made-up lawn care businesses on .example addresses.
//
// MUTATION CHECK (17 Nov 2026): LeadFitPanel reading fit_json for Standard too
// (`const fit = parseFitJson(lead.fit_json)` without `showIntel ?`) -> "Standard
// sees what their website shows and the SPARK Pro line" RED; restored, GREEN.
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/spark_lead_inbox" });
const saved = {};
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "CustomEvent", "localStorage"]) {
  saved[k] = globalThis[k];
  Object.defineProperty(globalThis, k, { value: k === "window" ? dom.window : dom.window[k], configurable: true, writable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

const api = { calls: [], answer: async () => ({}) };
globalThis.__fitApi = api;

const stubs = {
  name: "stub-apis",
  setup(b) {
    b.onResolve({ filter: /hooks\/useSparkApi$/ }, () => ({ path: "useSparkApi", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ loader: "js", contents: `
      const call = (method) => async (path, body) => { const api = globalThis.__fitApi; api.calls.push({ method, path, body }); return api.answer(method, path, body); };
      const fns = { get: call("GET"), post: call("POST"), ready: true };
      export function useSparkApi() { return fns; }` }));
  },
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { LeadFitPanel } from "./src/components/spark/LeadFitPanel.tsx";
        import { LeadFitQuestions } from "./src/components/spark/LeadFitQuestions.tsx";
        export { act };
        function mountWith(el) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(el); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export function mountPanel(props) {
          function Host() {
            const [lead, setLead] = useState(props.lead);
            return createElement(LeadFitPanel, { lead, showIntel: props.showIntel, onChecked: (r) => setLead((l) => ({ ...l, ...r })) });
          }
          return mountWith(createElement(Host));
        }
        export function mountQuestions(start, onValue) {
          function Host() {
            const [v, setV] = useState(start);
            onValue(v);
            return createElement(LeadFitQuestions, { ...v, profileId: "42", get: (p) => globalThis.__fitApi.answer("GET", p), onChange: (n) => setV((cur) => ({ ...cur, ...n })) });
          }
          return mountWith(createElement(Host));
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-fit-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const [k, v] of Object.entries(saved)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
});

const tick = () => new Promise((r) => setTimeout(r, 0));
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const buttons = (el, words) => [...el.querySelectorAll("button")].filter((b) => text(b) === words);
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); for (let i = 0; i < 6; i += 1) await tick(); }); }

const DEEP = JSON.stringify({
  version: 1, verdict: "strong", depth: "deep", summary: "Their website shows every must have this search asks for.",
  reasons: [{ tone: "yes", text: "Their Team page lists 6 crew members.", source: { label: "prairieedgelawn.example/our-team", url: "https://prairieedgelawn.example/our-team" } }],
  answers: [], opener: "I noticed your website's booking button goes to Jobber. Would a 10-minute cost check be useful?",
  checked_at: "2026-11-18T15:00:00.000Z", pages_read: 3, questions_asked: 3,
});
const SHOWS_DEEP = JSON.stringify({ chips: [{ key: "books", label: "Books online", on: true }, { key: "team", label: "Team page: 6 people", on: true }], checked_at: "2026-11-18T15:00:00.000Z", depth: "deep" });
const SHOWS_FREE = JSON.stringify({ chips: [{ key: "pays", label: "Pays online", on: true }], checked_at: "2026-11-17T15:00:00.000Z", depth: "free" });
const BIZ = { id: 1, kind: "business", domain: "prairieedgelawn.example" };

describe("the lead window: Is it a fit?", () => {
  test("Pro: the verdict and its line, Why with the page linked, what their website shows, the opener with Copy, Checked ... Check again", () => {
    const m = ui.mountPanel({ lead: { ...BIZ, fit_verdict: "strong", fit_json: DEEP, fit_shows_json: SHOWS_DEEP, fit_checked_at: "2026-11-18T15:00:00.000Z" }, showIntel: true });
    const t = text(m.host);
    assert.match(t, /^Is it a fit\?/);
    assert.match(t, /Strong fit Their website shows every must have this search asks for\./);
    assert.match(t, /Why Their Team page lists 6 crew members\. Source: prairieedgelawn\.example\/our-team/);
    const a = m.host.querySelector('[data-testid="lead-fit-why"] a');
    assert.equal(a.getAttribute("href"), "https://prairieedgelawn.example/our-team");
    assert.match(a.getAttribute("rel"), /noopener/);
    assert.match(t, /What their website shows Books online Team page: 6 people/);
    assert.match(t, /Open the call with Copy I noticed your website's booking button goes to Jobber\./);
    assert.match(t, /Checked \S+ from 3 pages Check again/);
    m.unmount();
  });

  test("after only the free check: the approved line and Check fit; pressing it posts and draws the answer", async () => {
    api.calls = [];
    api.answer = async () => ({ data: { lead_id: 5, fit_verdict: "strong", fit_json: DEEP, fit_shows_json: SHOWS_DEEP, fit_checked_at: "2026-11-18T15:00:00.000Z" }, usage: { used_today: 1, cap: 300 } });
    const m = ui.mountPanel({ lead: { ...BIZ, id: 5, fit_verdict: "not_checked", fit_json: null, fit_shows_json: SHOWS_FREE }, showIntel: true });
    assert.match(text(m.host), /Free check only\. Check fit reads up to 3 more pages of their website \(About, Team, Careers\): about half a cent, paid by IA\. Check fit/);
    await click(buttons(m.host, "Check fit")[0]);
    assert.deepEqual(api.calls, [{ method: "POST", path: "/api/v1/leads/5/fit-check", body: { refresh: false } }]);
    assert.match(text(m.host), /Strong fit/);
    assert.match(text(m.host), /Check again/);
    api.calls = [];
    await click(buttons(m.host, "Check again")[0]);
    assert.deepEqual(api.calls[0].body, { refresh: true }, "Check again reads the site again");
    m.unmount();
  });

  test("the daily cap: the server's sentence, as given", async () => {
    api.answer = async () => { throw new Error('SPARK API 429: {"error":"You have used today\'s 300 fit checks. More tomorrow.","code":"fit_daily_cap"}'); };
    const m = ui.mountPanel({ lead: { ...BIZ, fit_verdict: null, fit_json: null, fit_shows_json: SHOWS_FREE }, showIntel: true });
    await click(buttons(m.host, "Check fit")[0]);
    assert.equal(text(m.host.querySelector('[data-testid="lead-fit-error"]')), "You have used today's 300 fit checks. More tomorrow.");
    m.unmount();
  });

  test("Standard sees what their website shows and the SPARK Pro line, never the verdict, reasons or opener", () => {
    // The server already nulls fit_verdict and fit_json for Standard; even when sent, they are not drawn.
    const m = ui.mountPanel({ lead: { ...BIZ, fit_verdict: "strong", fit_json: DEEP, fit_shows_json: SHOWS_DEEP }, showIntel: false });
    const t = text(m.host);
    assert.match(t, /What their website shows Books online/);
    assert.match(t, /The verdict, the reasons and the line to open the call with come with SPARK Pro ?./);
    assert.doesNotMatch(t, /Strong fit|Why|Open the call with Copy/);
    m.unmount();
  });

  test("a homeowner lead, or a lead with no website: one sentence and no button", () => {
    for (const [lead, words] of [
      [{ id: 2, kind: "person", domain: null }, "Is it a fit? Homeowner This lead is a Homeowner. Fit is checked for business leads with a website, so a Homeowner gets no verdict."],
      [{ id: 3, kind: "business", domain: "" }, "Is it a fit? Business This lead is a Business with no website on file. Fit is read from the website, so there is no verdict until one is added."],
    ]) {
      const m = ui.mountPanel({ lead, showIntel: true });
      assert.equal(text(m.host), words);
      assert.equal(m.host.querySelectorAll("button").length, 0);
      m.unmount();
    }
  });
});

describe("Find leads: Strong fit questions (up to five)", () => {
  const SUGGEST = { data: {
    suggestions: [
      { text: "Offers recurring service plans?", weight: "nice", why: "Suggested by IDA: your best-earning job type is a monthly plan.", origin: "ida" },
      { text: "Commercial only?", weight: "dealbreaker", why: "Suggested by IDA: none of your won deals were commercial only.", origin: "ida" },
    ],
    enough_data: true, note: null, based_on: { won_deals: 11, paid_invoices: 38, job_types: 6 },
    presets: [{ key: "crew_owners", label: "Service owners with a crew", ask: "Would a 10-minute cost check against one system be useful?", questions: [
      { text: "Has a crew or team (not a one-person business)?", weight: "must", why: "Preset." },
      { text: "Takes payments or books online?", weight: "must", why: "Preset." },
      { text: "Shows a scheduling or books tool such as Jobber, Housecall Pro or QuickBooks?", weight: "must", why: "Preset." },
    ] }],
  } };

  test("the block, its help line, Ask IDA's suggestions (dashed, Accept), a preset, Remove and Undo, Add a question", async () => {
    let value = null;
    api.calls = [];
    api.answer = async (method, p) => { api.calls.push({ method, path: p }); return SUGGEST; };
    const m = ui.mountQuestions({ fitRows: [], fitAsk: "", fitPreset: null }, (v) => { value = v; });
    let t = text(m.host);
    assert.match(t, /^Strong fit questions \(up to five\)/);
    assert.match(t, /The free check runs on every new lead at no cost\. The deeper read \(your questions, answered from up to 3 more pages of their website\) runs when you click Check fit\. Business leads with a website only: homeowner leads get no verdict\./);
    assert.match(t, /5 more questions can be added\. Add a question/);

    await click(buttons(m.host, "Start from a preset")[0]);
    assert.equal(api.calls[0].path, "/api/v1/leads/fit-questions/suggest?profile_id=42");
    await click(m.host.querySelector('[data-fit-preset-option="crew_owners"]'));
    assert.equal(value.fitRows.length, 3);
    assert.equal(value.fitPreset, "crew_owners");
    assert.equal(value.fitAsk, "Would a 10-minute cost check against one system be useful?");

    await click(buttons(m.host, "Ask IDA to suggest")[0]);
    t = text(m.host);
    assert.match(t, /IDA read your own data: 11 won deals, 38 paid invoices, 6 kinds of job\./);
    assert.equal(m.host.querySelectorAll('[data-fit-question="suggested"]').length, 2, "two dashed rows");
    assert.match(t, /Suggested by IDA Accept/);
    await click(buttons(m.host, "Accept")[0]);
    assert.equal(value.fitRows.filter((r) => r.status === "accepted").length, 4);

    // Deal-breaker on the first question.
    await click(m.host.querySelectorAll('[data-fit-weight="dealbreaker"]')[0]);
    assert.equal(value.fitRows[0].weight, "dealbreaker");

    await click(buttons(m.host, "Remove")[1]);
    assert.equal(value.fitRows[1].status, "removed");
    assert.match(text(m.host), /Removed Undo/);
    await click(buttons(m.host, "Undo")[0]);
    assert.equal(value.fitRows[1].status, "accepted");
    m.unmount();
  });

  test("too little of the business's own data: the server's note, as given", async () => {
    api.answer = async () => ({ data: { suggestions: [], enough_data: false, note: "IDA needs a few more won deals of your own before it can suggest questions.", based_on: null, presets: [] } });
    const m = ui.mountQuestions({ fitRows: [], fitAsk: "", fitPreset: null }, () => {});
    await click(buttons(m.host, "Ask IDA to suggest")[0]);
    assert.equal(text(m.host.querySelector('[data-testid="leadgen-fit-note"]')), "IDA needs a few more won deals of your own before it can suggest questions.");
    m.unmount();
  });
});
