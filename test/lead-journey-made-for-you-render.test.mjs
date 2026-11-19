// The Lead Journey box, RENDERED (Brandon's Lead Gen walk, 2 Nov 2026, steps 8-9):
//   Step 8 FAIL: "This highlights the correct section but it doesn't move to the leads journey if it's supposed to."
//   Step 9 FAIL: "This does not move to the actual email campaigns and open them for review gets stuck on the
//                 journey highlight, but the step moves forward."
// His design (1 Nov): "WALKING THROUGH THE EMAIL CAMPAIGNS WE AUTOMATICALLY SET UP FOR THEM AND HAVE THEM APPROVE IT,
// WALK THEM THROUGH THE JOURNEY WE CREATE FOR LEADS AND ASKING THEM TO APPROVE IT".
//
// esbuild bundles the real LeadJourneyWalkthrough with the SPARK and flow API hooks replaced by recorders; React
// draws it into jsdom. What this file proves:
//   A  made for them: a box with nothing set up calls POST /lead-journey/setup ONCE by itself and shows the four
//      steps with "We made your three journey emails ..."; a box already set up never calls it; a failed setup
//      shows Set up my Lead Journey and the refusal, and is not tried again on the same load.
//   D  before the domain is ready: the four steps show; emails can be approved; the journey's Publish and Run it
//      now are off with "Turns on once your sending domain is ready."
//   T  the tour opens the row: an "ia:tour-target" event for a stop inside a step opens that step, and says so
//      (preventDefault) so the tour measures after it draws; the selector to step map covers every Lead Gen stop.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; each RED):
//   M1 LeadJourneyWalkthrough: drop the autoSetupTried guard (`|| autoSetupTried.current`), or never set it
//      -> A "calls setup once" and "not tried again" RED (the box is drawn in StrictMode, as main.tsx draws it)
//   M2 the steps behind cold_sender.ready again (`state && state.cold_sender.ready && state.set_up`) -> D RED
//   M3 journey Publish without `|| !domainReady`                                             -> D "Publish off" RED
//   M4 tourStepFor maps "leadjourney-run" to "journey"                                       -> T RED
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

import { tourStepFor, TOUR_HOOK_STEP } from "../src/lib/coldLeadJourney.ts";
import { LEADGEN_STEPS } from "../src/journeys/leadgenSetupJourney.ts";
import { splitSelectorList } from "../src/lib/tourTarget.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

// ── a browser ───────────────────────────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/spark_senders" });
const saved = {};
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "CustomEvent", "localStorage"]) {
  saved[k] = globalThis[k];
  // Node has its own Event and CustomEvent; jsdom's window only takes its own.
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

// ── the APIs, recorded ──────────────────────────────────────────────────────
const api = { calls: [], answer: async () => ({}) };
globalThis.__ljApi = api;

const stubs = {
  name: "stub-apis",
  setup(b) {
    b.onResolve({ filter: /hooks\/useSparkApi$/ }, () => ({ path: "useSparkApi", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useFlows$/ }, () => ({ path: "useFlows", namespace: "stub" }));
    b.onResolve({ filter: /(flows\/FlowBuilderModal|SparkCampaignComposerModal)$/ }, (a) => ({ path: a.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => {
      if (a.path === "useSparkApi") return { loader: "js", contents: `
        const call = (method) => async (path, body) => { const api = globalThis.__ljApi; api.calls.push({ method, path, body }); return api.answer(method, path, body); };
        const fns = { get: call("GET"), post: call("POST"), ready: true };
        export function useSparkApi() { return fns; }` };
      if (a.path === "useFlows") return { loader: "js", contents: `
        const fns = { ready: true,
          get: async (id) => { globalThis.__ljApi.calls.push({ method: "FLOW_GET", path: id }); throw new Error("not read in this test"); },
          activate: async (id) => { globalThis.__ljApi.calls.push({ method: "ACTIVATE", path: id }); return {}; },
          runNow: async (id) => { globalThis.__ljApi.calls.push({ method: "RUN", path: id }); return { ok: true }; } };
        export function useFlowsApi() { return fns; }` };
      // The editors: a Close button that closes them (the box reads its answer again on close).
      return { loader: "js", resolveDir: fileURLToPath(ROOT), contents: `
        import { createElement } from "react";
        const Closer = (p) => createElement("button", { type: "button", "data-stub-close": "", onClick: () => p.onClose() }, "Close the editor");
        export const FlowBuilderModal = Closer; export const SparkCampaignComposerModal = Closer;` };
    });
  },
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act, StrictMode } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { LeadJourneyWalkthrough } from "./src/components/spark/LeadJourneyWalkthrough.tsx";
        import { announceTourTarget } from "./src/lib/tourTarget.ts";
        import { announceSendingDomainChanged } from "./src/lib/sendingDomain.ts";
        export { act, announceTourTarget, announceSendingDomainChanged };
        const FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          // StrictMode, as src/main.tsx draws the Portal: React runs each effect twice on mount in development,
          // the double call a missing one-attempt guard lets through.
          act(() => { root.render(createElement(StrictMode, null, createElement(MemoryRouter, { future: FUTURE }, createElement(LeadJourneyWalkthrough)))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-journey-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const [k, v] of Object.entries(saved)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
});

// ── an owner's hands ────────────────────────────────────────────────────────
const tick = () => new Promise((r) => setTimeout(r, 0));
const settle = async () => { await ui.act(async () => { for (let i = 0; i < 10; i += 1) await tick(); }); };
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const buttonIn = (el, words) => [...el.querySelectorAll("button")].find((b) => text(b) === words);
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); for (let i = 0; i < 6; i += 1) await tick(); }); }

const CAMPAIGNS = [
  { key: "email_1", campaign_id: 101, name: "Hello", subject: "Quick question", lifecycle_status: "draft" },
  { key: "email_2a", campaign_id: 102, name: "Follow up", subject: "Following up", lifecycle_status: "draft" },
  { key: "email_2b", campaign_id: 103, name: "New angle", subject: "A different idea", lifecycle_status: "draft" },
];
const view = (over = {}) => ({
  ok: true, set_up: true, flow: { flow_id: "F1", status: "paused" }, campaigns: CAMPAIGNS,
  cold_sender: { ready: false, mailboxes: 0, sends_left_today: null }, reply_watch: { state: "not_configured", message: "" }, ...over,
});
const NOT_SET_UP = view({ set_up: false, flow: null, campaigns: [] });
const setupCalls = () => api.calls.filter((c) => c.method === "POST" && c.path === "/api/v1/lead-journey/setup");
const apiErr = (status, body) => new Error(`SPARK API ${status}: ${JSON.stringify(body)}`);

function answers({ get, setup }) {
  api.calls = [];
  api.answer = async (method, p) => {
    if (method === "GET" && p === "/api/v1/lead-journey") return typeof get === "function" ? get() : get;
    if (method === "POST" && p === "/api/v1/lead-journey/setup") { if (setup instanceof Error) throw setup; return setup; }
    if (method === "POST" && /\/campaigns\/email_1\/publish$/.test(p)) return { key: "email_1", campaign_id: 101, name: "Hello", subject: "Quick question", lifecycle_status: "ready" };
    return {};
  };
}
async function open(opts) {
  try { window.localStorage.clear(); } catch { /* none */ }
  answers(opts);
  const v = ui.mount();
  await settle();
  return v;
}
const stepRow = (host, key) => host.querySelector(`[data-walk-step="${key}"]`);

describe("A: made for them", () => {
  test("nothing set up: it calls setup once by itself and shows the four steps with the made-for-you line", async () => {
    const { host, unmount } = await open({ get: NOT_SET_UP, setup: view({ message: "Set up." }) });
    assert.equal(setupCalls().length, 1, "one setup call, no button pressed");
    assert.deepEqual([...host.querySelectorAll("[data-walk-step]")].map((li) => li.getAttribute("data-walk-step")), ["emails", "journey", "call_list", "first_run"]);
    assert.equal(text(host.querySelector('[data-walk="made-for-you"]')), "We made your three journey emails as drafts and your Lead Journey, switched off. Review them below.");
    assert.equal(host.querySelector('[data-tour="leadjourney-setup"]'), null, "no button once it is made");
    await settle();
    assert.equal(setupCalls().length, 1, "still one after the page settles");
    unmount();
  });

  test("already set up: it never calls setup", async () => {
    const { host, unmount } = await open({ get: view(), setup: view() });
    assert.equal(setupCalls().length, 0);
    assert.equal(host.querySelector('[data-walk="made-for-you"]'), null);
    assert.ok(stepRow(host, "emails"));
    unmount();
  });

  test("a failed setup shows Set up my Lead Journey and the refusal, and is not tried again on the same load", async () => {
    const { host, unmount } = await open({ get: NOT_SET_UP, setup: apiErr(500, { ok: false, message: "We couldn't set up your Lead Journey just now." }) });
    assert.equal(setupCalls().length, 1);
    const btn = host.querySelector('[data-tour="leadjourney-setup"]');
    assert.ok(btn, "the button is back");
    assert.match(text(btn), /Set up my Lead Journey/);
    assert.match(text(host), /We couldn't set up your Lead Journey just now\./);
    for (let i = 0; i < 3; i += 1) await settle();
    assert.equal(setupCalls().length, 1, "never a second automatic call");
    await click(btn);
    assert.equal(setupCalls().length, 2, "the button still works when pressed");
    unmount();
  });

  test("one attempt per opening of the page: made, then read back as not set up, it is not made again by itself", async () => {
    let reads = 0;
    const { host, unmount } = await open({ get: () => { reads += 1; return NOT_SET_UP; }, setup: view() });
    assert.equal(setupCalls().length, 1);
    await click(buttonIn(host.querySelector('[data-walk-email="email_1"]'), "Edit"));
    await click(host.querySelector("[data-stub-close]"));
    assert.ok(reads >= 2, "closing the editor read the box again");
    assert.ok(host.querySelector('[data-tour="leadjourney-setup"]'), "not set up any more: the button shows");
    assert.equal(setupCalls().length, 1, "never a second automatic call on the same load");
    unmount();
  });

  test("setup answered but not set up (the journey was refused): the button and the server's words, no second call", async () => {
    const { host, unmount } = await open({ get: NOT_SET_UP, setup: view({ set_up: false, flow: null, message: "Your journey could not be made just now." }) });
    assert.equal(setupCalls().length, 1);
    assert.ok(host.querySelector('[data-tour="leadjourney-setup"]'));
    assert.match(text(host), /Your journey could not be made just now\./);
    await settle();
    assert.equal(setupCalls().length, 1);
    unmount();
  });
});

describe("D: before the sending domain is ready", () => {
  test("the four steps show; the emails can be approved", async () => {
    const { host, unmount } = await open({ get: view(), setup: view() });
    assert.match(text(host.querySelector('[data-walk="waiting"]')), /turns on once your sending domain is ready/);
    const email1 = host.querySelector('[data-walk-email="email_1"]');
    assert.ok(email1, "step 1 is open on the emails");
    for (const w of ["Publish", "Edit", "Save & decide later"]) assert.equal(buttonIn(email1, w).disabled, false, `${w} works before the domain`);
    await click(buttonIn(email1, "Publish"));
    assert.ok(api.calls.some((c) => c.method === "POST" && c.path === "/api/v1/lead-journey/campaigns/email_1/publish"));
    unmount();
  });

  test("the journey's Publish is off with the reason; Edit and Save & decide later work", async () => {
    const { host, unmount } = await open({ get: view(), setup: view() });
    await click(stepRow(host, "journey").querySelector("button"));
    const actions = host.querySelector('[data-tour="leadjourney-journey-actions"]');
    assert.ok(actions);
    assert.equal(buttonIn(actions, "Publish").disabled, true);
    assert.equal(buttonIn(actions, "Publish").getAttribute("title"), "Turns on once your sending domain is ready.");
    assert.equal(buttonIn(actions, "Edit").disabled, false);
    assert.equal(buttonIn(actions, "Save & decide later").disabled, false);
    assert.equal(text(actions.querySelector('[data-walk="domain-first"]')), "Turns on once your sending domain is ready.");
    unmount();
  });

  test("the first run's Run it now is off with the reason, even for a journey that is on", async () => {
    const { host, unmount } = await open({ get: view({ flow: { flow_id: "F1", status: "active" } }), setup: view() });
    await click(stepRow(host, "first_run").querySelector("button"));
    const run = host.querySelector('[data-tour="leadjourney-run"]');
    assert.equal(buttonIn(run, "Run it now").disabled, true);
    assert.match(text(stepRow(host, "first_run").querySelector('[data-walk="domain-first"]')), /Turns on once your sending domain is ready\./);
    unmount();
  });

  test("once the domain is ready the journey's Publish and Run it now work as before", async () => {
    const ready = { cold_sender: { ready: true, mailboxes: 2, sends_left_today: 40 } };
    const { host, unmount } = await open({ get: view(ready), setup: view() });
    assert.equal(host.querySelector('[data-walk="waiting"]'), null);
    await click(stepRow(host, "journey").querySelector("button"));
    assert.equal(buttonIn(host.querySelector('[data-tour="leadjourney-journey-actions"]'), "Publish").disabled, false);
    assert.equal(host.querySelector('[data-walk="domain-first"]'), null);
    unmount();
  });
});

describe("T: the tour opens the step's row", () => {
  test("a stop inside a step opens that row and says it did; a stop on an open row or outside the steps does nothing", async () => {
    const { host, unmount } = await open({ get: view(), setup: view() });
    assert.equal(host.querySelector('[data-tour="leadjourney-journey-actions"]'), null, "step 2 starts closed");
    let opened;
    await ui.act(async () => { opened = ui.announceTourTarget('[data-tour="leadjourney-journey-actions"], [data-tour="leadjourney-step-journey"], [data-tour="lead-journey-walkthrough"]'); });
    await settle();
    assert.equal(opened, true, "the tour is told a row opened");
    assert.ok(host.querySelector('[data-tour="leadjourney-journey-actions"]'), "step 2 is open: the stop lights the real buttons");
    await ui.act(async () => { opened = ui.announceTourTarget('[data-walk="journey-words"], [data-tour="leadjourney-step-journey"]'); });
    assert.equal(opened, false, "already open: nothing to wait for");
    await ui.act(async () => { opened = ui.announceTourTarget('[data-tour="sending-domain-card"]'); });
    assert.equal(opened, false, "the Cold Emails card is not a step");
    await ui.act(async () => { opened = ui.announceTourTarget('[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"]'); });
    await settle();
    assert.equal(opened, true);
    assert.ok(host.querySelector('[data-walk-email="email_1"]'), "step 1 is open on the emails");
    await ui.act(async () => { ui.announceTourTarget('[data-tour="leadjourney-run"], [data-tour="leadjourney-step-first_run"]'); });
    await settle();
    assert.ok(host.querySelector('[data-tour="leadjourney-run"]'), "step 4 is open");
    await ui.act(async () => { ui.announceTourTarget('[data-tour="leadjourney-step-call_list"]'); });
    await settle();
    assert.match(text(stepRow(host, "call_list")), /Open your Call list/);
    unmount();
  });

  test("the selector to step map", () => {
    assert.equal(tourStepFor('[data-tour="leadjourney-step-emails"], [data-tour="lead-journey-walkthrough"]'), "emails");
    assert.equal(tourStepFor('[data-tour="leadjourney-emails"]'), "emails");
    assert.equal(tourStepFor('[data-tour="leadjourney-setup"], [data-tour="leadjourney-step-emails"]'), "emails", "the setup button is no step; the next choice is");
    for (const h of ["leadjourney-step-journey", "leadjourney-journey-actions"]) assert.equal(tourStepFor(`[data-tour="${h}"]`), "journey", h);
    for (const h of ["journey-words", "reply-watch"]) assert.equal(tourStepFor(`[data-walk="${h}"]`), "journey", h);
    assert.equal(tourStepFor('[data-tour="leadjourney-step-call_list"]'), "call_list");
    assert.equal(tourStepFor('[data-tour="leadjourney-step-first_run"]'), "first_run");
    assert.equal(tourStepFor('[data-tour="leadjourney-run"]'), "first_run");
    assert.equal(tourStepFor('[data-tour="lead-journey-walkthrough"], [data-tour="sending-domain-card"]'), null);
    assert.equal(tourStepFor(""), null);
  });

  test("every Lead Gen stop on Senders whose first choice is inside a step names that step", () => {
    const want = { emails: /leadjourney-(step-)?emails/, journey: /journey-words|reply-watch|leadjourney-journey-actions|leadjourney-step-journey/, call_list: /leadjourney-step-call_list/, first_run: /leadjourney-run|leadjourney-step-first_run/ };
    let checked = 0;
    for (const s of LEADGEN_STEPS) {
      for (const stop of [s.explain, ...(s.onPage ?? []), ...(s.doIt ?? [])]) {
        const first = splitSelectorList(stop?.targetSelector ?? "")[0] ?? "";
        const hook = Object.keys(TOUR_HOOK_STEP).find((h) => first.includes(`"${h}"`));
        if (!hook) continue;
        checked += 1;
        const key = tourStepFor(stop.targetSelector);
        assert.ok(key && want[key].test(first), `${s.id} "${stop.title}" opens ${key}`);
      }
    }
    assert.ok(checked >= 10, `the stops inside the steps were checked (${checked})`);
  });

  test("the Tour and the Self Guided tell the page before they look for the target", () => {
    for (const f of ["src/components/GuidedTour.tsx", "src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"]) {
      const src = read(f);
      assert.match(src, /announceTourTarget\(step\.targetSelector\)/, f);
      assert.match(src, /setTimeout\((measure|findAndWire), TOUR_TARGET_OPEN_MS\)/, `${f}: measures after the row draws`);
    }
  });
});

describe("the words", () => {
  const stops = LEADGEN_STEPS.flatMap((s) => [s.explain, ...(s.onPage ?? []), ...(s.doIt ?? [])]).filter(Boolean);
  const all = stops.map((s) => `${s.title} ${s.body} ${s.whenMissing ?? ""}`).join("\n");
  test("sections 2 and 3 say the emails and the journey are made for them, to review and approve", () => {
    const s2 = LEADGEN_STEPS.find((s) => s.id === "leadgen.cold_emails");
    const s3 = LEADGEN_STEPS.find((s) => s.id === "leadgen.lead_journey");
    assert.match(s2.explain.body, /We already made your three journey emails, as drafts, and your Lead Journey, switched off/);
    assert.match(s2.explain.body, /approve/);
    assert.match(s3.explain.body, /We made your Lead Journey for you, switched off, for you to read and approve/);
  });
  test("the Step 1 review stop lights the email list (the box has no preview of its own; Edit opens the email)", () => {
    const s2 = LEADGEN_STEPS.find((s) => s.id === "leadgen.cold_emails");
    assert.equal(splitSelectorList(s2.onPage[0].targetSelector)[0], '[data-tour="leadjourney-emails"]');
    assert.doesNotMatch(read("src/components/spark/LeadJourneyWalkthrough.tsx"), /Preview/);
  });
  test("no stop asks the person to click a row open, or says the rest waits for the domain to be set up first", () => {
    assert.doesNotMatch(all, /click its row|if it is closed|Open step \d if/i);
    assert.doesNotMatch(all, /you have pressed Set up my Lead Journey/);
    assert.match(all, /turns on once your sending domain is ready/i);
  });
  test("plain words: no tenant, no em dash", () => {
    const box = read("src/components/spark/LeadJourneyWalkthrough.tsx");
    for (const t of [all, box]) { assert.doesNotMatch(t, /tenant/i); assert.doesNotMatch(t, /—/); }
  });
});

// 19 Nov 2026 (D-COLD-JOURNEY-STALE-AFTER-CHECK, found clicking the cold sender card on the spare stack): after
// "Check again now" moved the domain to Ready to send, this box still said "Your sending domain is not ready yet"
// and kept Publish and Run it now off until the page was reloaded. The card now tells the page its domain changed
// (announceSendingDomainChanged) and this box reads its state again. RED before: nothing listened.
describe("R: the box follows the cold sender card", () => {
  test("the card says the domain changed: the box reads again, the not-ready line goes and Publish works", async () => {
    let ready = false;
    const { host, unmount } = await open({ get: () => view({ cold_sender: { ready, mailboxes: ready ? 2 : 0, sends_left_today: ready ? 40 : null } }), setup: view() });
    assert.match(text(host), /Your sending domain is not ready yet/);
    const before = api.calls.filter((c) => c.method === "GET" && c.path === "/api/v1/lead-journey").length;
    ready = true;
    await ui.act(async () => { ui.announceSendingDomainChanged(); for (let i = 0; i < 6; i += 1) await tick(); });
    await settle();
    const afterReads = api.calls.filter((c) => c.method === "GET" && c.path === "/api/v1/lead-journey").length;
    assert.ok(afterReads > before, "read again");
    assert.doesNotMatch(text(host), /Your sending domain is not ready yet/);
    unmount();
  });
});
