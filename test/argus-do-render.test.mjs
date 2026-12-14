// test/argus-do-render.test.mjs - ARGUS does it, RENDERED and clicked (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup tabs 1 to 7).
//
// esbuild bundles the real AskArgusPanel (the Ask ARGUS bubble's window), the
// real ArgusDoChat inside ARGUS AI's section, the real Settings > ARGUS > What
// ARGUS may do table and Home's daily summary card. React draws them into
// jsdom. The server is faked: the SPARK/LUMEN client (hooks/useSparkApi) is a
// recorder that answers each /argus/do* path as the contract says, and the few
// hooks that would sign in (the plan answer, the chats store, the business)
// are stubbed. The test types, presses Enter and Send, presses every button on
// every card, then reads what the screen says and what was sent.
//
//   A  the gate: enabled false (or unreadable) keeps today's free panel, word for
//      word, and sends nothing to /argus/do but the one question; enabled true swaps it
//   B  every Part drawn as the mockup: text (bold), link, sources, suggestion cards,
//      the permission card, steps, done with Open it and Undo, refused
//   C  the buttons send the right calls: Do it / Show me first / Turn it on (the ask),
//      Allow once, Always, No, Change something (opens the box, sends the change), Undo;
//      a link opens the page and the panel stays
//   D  busy, plain-words errors, keyboard (Enter sends, Escape closes the change box),
//      screen reader (a live log, labeled cards); a free how-do-I never reaches ARGUS
//   E  (moved, 9 Nov 2026: every Ask ARGUS is a new chat, each with its own
//      conversation) test/argus-runs-it-chats.test.mjs draws the bubble and AI
//      Projects and Chat together and checks the per-chat conversations
//   F  Settings: the rules, defaults marked, refunds Never with the note, Always not
//      offered where nothing can be undone, the campaign's most people, Save sends PUT
//   G  Home: the daily summary, Allow opens the permission card, its answer is sent
//
// Mutation-checked: scripts/dev/argus-do-mutation-check.mjs.
import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { ALL_PARTS } from "./helpers/argusDoParts.mjs";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "getComputedStyle"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
dom.window.scrollTo = () => {};
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

// The hooks that would sign in or read the plan, stubbed; everything else is the real code.
const STUBS = {
  "hooks/useSparkApi": "export function useSparkApi() { return globalThis.__SPARK; }",
  "hooks/useFlows": "const api = { ready: false }; export function useFlowsApi() { return api; }",
  "hooks/useCredits": "const api = { ready: false }; export function useCredits() { return api; }",
  "hooks/useTeam": "const api = { ready: false }; export function useArgusChatsApi() { return api; } export function useArgusDocumentsApi() { return api; }",
  // globalThis.__LOCKED: the products the business does not have (decided), for Ask IDA's plain answer.
  "hooks/useProductAccess": "export function useProductAccess() { return { payload: null, isLockedOnRail: (p) => (globalThis.__LOCKED && globalThis.__LOCKED[p]) ?? null }; }",
  "lib/tenantContext": "export function useEffectiveTenantId() { return globalThis.__BIZ === undefined ? 'biz-1' : globalThis.__BIZ; }",
  "app/AppState": "export function useAppState() { return { active: null, activeTenantId: 'biz-1', ownedProducts: new Set() }; }",
  // IDA's warning before work goes automatic (16 Nov 2026): the answer is globalThis.__AUTO_ANSWER (default Turn on anyway),
  // and every ask is kept in globalThis.__AUTO_ASKED so a test can read that Always asked first.
  "components/ida/AutomaticWarning": "export function useConfirmAutomatic() { return async (c) => { (globalThis.__AUTO_ASKED ||= []).push(c); return globalThis.__AUTO_ANSWER ?? true; }; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter, useLocation } from "react-router-dom";
        import { AskArgusPanel } from "./src/components/argus/AskArgusPanel.tsx";
        import { IdaPermissionsView } from "./src/pages/ida/IdaPermissionsView.tsx";
        import { ArgusDailySummary } from "./src/components/argus/do/ArgusDailySummary.tsx";
        import { useArgusDoApi, forgetArgusDoEnabled } from "./src/hooks/useArgusDo.ts";
        import { forgetDoStores } from "./src/lib/argusDoStore.ts";
        import { forgetChatSessions } from "./src/lib/askArgusSession.ts";
        import { forgetImports } from "./src/lib/argusDoChats.ts";
        import { matchIntent } from "./src/components/argus/argusIntents.ts";
        import { searchJourneySteps } from "./src/journeys/index.ts";
        import { HELP_INDEX } from "./src/hooks/useFreeAnswers.ts";
        export { act, forgetArgusDoEnabled, forgetDoStores, forgetChatSessions, forgetImports };
        function Where() { const l = useLocation(); return createElement("output", { "data-where": l.pathname + l.search }); }
        const free = { localDeps: { matchIntent, searchSteps: searchJourneySteps, help: { index: HELP_INDEX, features: null, flowNames: [] } }, sources: () => ({ lumenGet: () => Promise.reject(new Error("no")), flows: null, needsYou: async () => 0, usage: null, features: null, products: null, usagePlan: null }) };
        function Rules({ enabled }) { const api = useArgusDoApi(); return createElement(IdaPermissionsView, { api, enabled }); }
        function Summary() { const api = useArgusDoApi(); return createElement(ArgusDailySummary, { api, now: new Date(2026, 10, 12, 7) }); }
        const NO_NEEDS = { state: { items: [], counts: { all: 0, chat: 0, agent: 0, workflow: 0 }, loading: false, loaded: true, failures: [], said: {}, busy: null, readAt: 0 }, refresh() {}, answer() {}, decideApproval() {}, decideRun() {}, decideHeld() {} };
        const VIEWS = {
          // Ask IDA (11 Nov 2026): the small chat (state A) by default; size "panel" is the docked side panel (state B).
          panel: (p) => createElement(AskArgusPanel, { size: p.size || "small", onSize: (s) => { (p.onSize || (() => {}))(s); if (s === "closed") (p.onClose || (() => {}))(); }, onFullPage: p.onFullPage || (() => {}), needs: p.needs || globalThis.__NEEDS || NO_NEEDS }),
          rules: (p) => createElement(Rules, { enabled: p.enabled === undefined ? true : p.enabled }),
          summary: () => createElement(Summary),
        };
        export function mount(view, props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [props.at || "/app/overview"] }, createElement(Where), VIEWS[view](props))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
        // A stub keeps the real module's other exports and replaces only the signed-in hook.
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};\n${STUBS[a.pluginData]}`, loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "argus-do-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

// ── the server, faked ───────────────────────────────────────────────────────
let calls;
let routes;
function server(r) {
  calls = [];
  routes = r;
  const reply = (method, p, body) => {
    calls.push({ method, path: p, body });
    const a = routes[`${method} ${p}`];
    if (a === undefined) return Promise.reject(new Error(`SPARK API 404: no fake for ${method} ${p}`));
    if (a instanceof Error) return Promise.reject(a);
    return Promise.resolve(typeof a === "function" ? a(body) : a);
  };
  globalThis.__SPARK = { ready: true, get: (p) => reply("GET", p), post: (p, b) => reply("POST", p, b), put: (p, b) => reply("PUT", p, b) };
}
const ON = { "GET /api/v1/argus/do/enabled": { data: { enabled: true } } };
const OFF = { "GET /api/v1/argus/do/enabled": { data: { enabled: false } } };
const turn = (parts, conversationId = "conv-1") => ({ data: { conversationId, turn: { parts }, usage: { percentOfMonth: 14, costUsd: 0.01 } } });
/** What was asked of ARGUS (the enabled question and reading the conversation back are not). */
const doCalls = () => calls.filter((c) => c.path.startsWith("/api/v1/argus/do") && c.path !== "/api/v1/argus/do/enabled" && !(c.method === "GET" && c.path.startsWith("/api/v1/argus/do/conversations/")));

// ── an owner's hands ────────────────────────────────────────────────────────
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 10) => { for (let i = 0; i < n; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : el.tagName === "SELECT" ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
  await ui.act(async () => { Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value); el.dispatchEvent(new window.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); await ticks(2); });
}
async function key(el, k) { await ui.act(async () => { el.dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true })); await ticks(); }); }
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const button = (el, words) => [...el.querySelectorAll("button, a")].find((b) => text(b) === words);
const where = (host) => host.querySelector("[data-where]").getAttribute("data-where");
async function ask(host, words) {
  await type(host.querySelector("[data-do-input]"), words);
  await click(host.querySelector("[data-do-send]"));
}

let m;
beforeEach(() => {
  ui.forgetArgusDoEnabled();
  ui.forgetDoStores();
  ui.forgetChatSessions();
  ui.forgetImports();
  window.localStorage.clear();
  globalThis.__BIZ = undefined;
  globalThis.__LOCKED = undefined;
  m?.unmount();
  m = null;
});

describe("A. the gate keeps today's panel unless the server says yes", () => {
  test("A1 enabled false: the free Ask IDA chat (IDA Basic), and nothing sent to /argus/do", async () => {
    server(OFF);
    m = ui.mount("panel");
    await settle();
    const panel = m.host.querySelector("[data-ask-argus-panel]");
    assert.ok(panel, "the panel");
    assert.equal(panel.hasAttribute("data-ask-argus-does-it"), false);
    assert.match(text(panel), /What can I help you find\?/);
    assert.match(text(panel), /IDA Basic answers for free: no AI usage\./);
    assert.equal(m.host.querySelector("[data-argus-do]"), null);
    assert.equal(panel.querySelector('textarea[aria-label="Message Ask IDA"]').placeholder, "Ask IDA anything, or ask it to do it.");
    assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), ["GET /api/v1/argus/do/enabled"]);
  });
  test("A2 the question can't be answered (no route yet, an outage): today's panel too", async () => {
    server({ "GET /api/v1/argus/do/enabled": new Error("SPARK API 500: x") });
    m = ui.mount("panel");
    await settle();
    assert.equal(m.host.querySelector("[data-ask-argus-does-it]"), null);
    assert.match(text(m.host), /What can I help you find\?/);
  });
  test("A3 no business picked: today's panel, and the question is never asked", async () => {
    globalThis.__BIZ = null;
    server(ON);
    m = ui.mount("panel");
    await settle();
    assert.equal(m.host.querySelector("[data-ask-argus-does-it]"), null);
    assert.deepEqual(calls, []);
  });
  test("A4 enabled true: the small chat's dark head (Ask IDA, the chat's name, Panel, Open full chat, Close), the box and Send", async () => {
    server(ON);
    m = ui.mount("panel");
    await settle();
    const panel = m.host.querySelector("[data-ask-argus-does-it]");
    assert.ok(panel, "the do panel");
    assert.equal(panel.getAttribute("role"), "dialog");
    // v2 (16 Nov 2026): the head names the open chat ("New chat"), and Full page reads Open full chat (question 2).
    assert.equal(text(panel.querySelector("[data-ida-head]")), "Ask IDA New chat Panel Open full chat Close");
    assert.equal(panel.querySelector("[data-do-input]").placeholder, "Ask IDA anything, or ask it to do it.");
    assert.equal(panel.querySelector("[data-do-send]").getAttribute("aria-label"), "Send");
    assert.ok(button(panel, "What are my projected sales next quarter?"), "the scope's examples to start");
  });
});

describe("B. every Part drawn as the mockup", () => {
  test("B1 one turn with all eight Parts", async () => {
    server({ ...ON, "POST /api/v1/argus/do": turn(ALL_PARTS) });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "How can we increase sales?");
    const h = m.host;
    // text: plain text, exactly as sent (LUMEN sends no markdown)
    assert.equal(text(h.querySelector('[data-do-part="text"]')), "About $48,200 for January to March, 12% more than last year.");
    // link
    const link = h.querySelector('[data-do-part="link"] a');
    assert.equal(link.getAttribute("href"), "/app/services/spark_sales_forecast");
    assert.match(text(link), /^Open the forecast in Insights/);
    // sources
    // v2 (question 4): the From line is the "Looked at: ... Show work" line; Show work opens each thing read.
    assert.equal(text(h.querySelector('[data-do-part="sources"]')), "Looked at: Insights > Sales forecast, your booked jobs and 9 open quotes. Show work");
    await click(h.querySelector('[data-do-part="sources"] [data-ida-show-work]'));
    assert.deepEqual([...h.querySelectorAll('[data-ida-looked-item]')].map(text), ["Insights > Sales forecast", "your booked jobs and 9 open quotes."]);
    // suggestions
    const s1 = h.querySelector('[data-do-suggestion="s1"]');
    assert.match(text(s1), /^Win back 142 customers Quiet for 90\+ days\. Do it Show me first$/);
    assert.match(text(h.querySelector('[data-do-suggestion="s2"]')), /Turn it on$/);
    // permission card
    const card = h.querySelector('[data-do-permission="req-1"]');
    assert.equal(card.getAttribute("role"), "group");
    assert.equal(text(card.querySelector("h4")), "ARGUS wants to send an email campaign");
    assert.equal(card.getAttribute("aria-labelledby"), card.querySelector("h4").id, "the card is named by its title");
    assert.match(text(card), /To 142 customers quiet 90\+ days/);
    assert.equal(card.querySelector("[data-do-previews] a").getAttribute("href"), "/app/services/spark_campaigns?id=c1");
    assert.equal(text(card.querySelector("[data-do-usage]")), "Uses about 1% of this month's AI usage. You can undo it until it sends.");
    assert.deepEqual([...card.querySelectorAll("[data-do-choice]")].map(text), ["Allow once", "Always allow campaigns under 200 people", "Change something", "No"]);
    // steps
    assert.deepEqual([...h.querySelectorAll("[data-do-step]")].map((li) => li.getAttribute("data-do-step")), ["done", "working", "failed"]);
    assert.ok(h.querySelector('[data-do-step="done"] [aria-label="Done"]'), "each state is read out");
    // done
    const done = h.querySelector("[data-do-done]");
    assert.match(text(done), /^Done\. "Spring is coming" goes to 142 customers Tuesday at 9:00 am\. Open it Undo \(until it sends\)$/);
    // refused
    assert.match(text(h.querySelector('[data-do-part="refused"]')), /Refunds are Never for your business/);
    // the owner's own words on the right
    assert.match(text(h.querySelector("[data-do-you]")), /How can we increase sales\?/);
  });
  test("B1b a failed action reads Not done, never Done (dev click 6 Nov 2026)", async () => {
    server({ ...ON, "POST /api/v1/argus/do": turn([{ type: "done", summary: "The email could not go out just now, so nothing was sent. The draft is still waiting.", links: [], undo: null, ok: false }]) });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "Send it");
    const done = m.host.querySelector("[data-do-done]");
    assert.equal(done.getAttribute("data-do-done"), "failed");
    assert.match(text(done), /^Not done\. The email could not go out just now/);
    assert.doesNotMatch(text(done), /^Done\./);
  });
  test("B2 a helper's card reads Turn it on / Change something / Not now (mockup tab 4); no Always unless the server names it", async () => {
    const req = { id: "req-h", kind: "helpers.turn_on", tool: "helpers.turn_on", title: "Turn on Quote follow-up?", bullets: ["Emails a customer 3, 7 and 14 days after a quote"], previews: [], usageText: "About 2 cents of AI usage per email.", undoText: "", alwaysLabel: null, limit: null };
    server({ ...ON, "POST /api/v1/argus/do": turn([{ type: "permission", request: req }]) });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "Turn on Quote follow-up");
    assert.deepEqual([...m.host.querySelectorAll('[data-do-permission="req-h"] [data-do-choice]')].map(text), ["Turn it on", "Change something", "Not now"]);
  });
});

describe("C. the buttons send the right calls", () => {
  async function withCard(extra = {}) {
    server({ ...ON, "POST /api/v1/argus/do": turn(ALL_PARTS), "POST /api/v1/argus/do/permissions/req-1": turn([ALL_PARTS[5], ALL_PARTS[6]]), ...extra });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "How can we increase sales?");
    return m.host.querySelector('[data-do-permission="req-1"]');
  }
  test("C1 Allow once: POST permissions/req-1 { choice: allow_once }, the card says so, what ARGUS did is drawn", async () => {
    const card = await withCard();
    await click(card.querySelector('[data-do-choice="allow_once"]'));
    const sent = doCalls().filter((c) => c.path.includes("/permissions/"));
    assert.deepEqual(sent, [{ method: "POST", path: "/api/v1/argus/do/permissions/req-1", body: { choice: "allow_once" } }]);
    assert.equal(text(m.host.querySelector('[data-do-permission="req-1"] [data-do-answered]')), "You allowed it once.");
    assert.equal(m.host.querySelector('[data-do-permission="req-1"] [data-do-choice]'), null, "the buttons are gone once answered");
    assert.equal(m.host.querySelectorAll("[data-do-done]").length, 2, "the new done card");
  });
  test("C2 Always: { choice: always }", async () => {
    const card = await withCard();
    await click(card.querySelector('[data-do-choice="always"]'));
    assert.deepEqual(doCalls().at(-1).body, { choice: "always" });
    assert.equal(text(m.host.querySelector("[data-do-answered]")), "You said: Always allow campaigns under 200 people.");
  });
  test("C3 No: { choice: no }, and it says nothing was done", async () => {
    const card = await withCard({ "POST /api/v1/argus/do/permissions/req-1": turn([{ type: "text", text: "OK, I won't send it." }]) });
    await click(card.querySelector('[data-do-choice="no"]'));
    assert.deepEqual(doCalls().at(-1).body, { choice: "no" });
    assert.equal(text(m.host.querySelector("[data-do-answered]")), "You said no. Nothing was done.");
  });
  test("C4 Change something opens the box; its Send sends the change, never an allow; Escape closes it", async () => {
    const card = await withCard({ "POST /api/v1/argus/do/permissions/req-1": turn([{ type: "permission", request: { ...ALL_PARTS[4].request, id: "req-2", bullets: ["Wednesday, Nov 11 at 9:00 am"] } }]) });
    const change = card.querySelector('[data-do-choice="change"]');
    assert.equal(change.getAttribute("aria-expanded"), "false");
    await click(change);
    assert.equal(change.getAttribute("aria-expanded"), "true");
    const box = card.querySelector("[data-do-change-box] textarea");
    assert.equal(document.activeElement, box, "the box takes the focus");
    await key(box, "Escape");
    assert.equal(card.querySelector("[data-do-change-box]"), null, "Escape closes it");
    await click(change);
    await type(card.querySelector("[data-do-change-box] textarea"), "Send it Wednesday instead");
    await click(card.querySelector("[data-do-change-send]"));
    assert.deepEqual(doCalls().at(-1), { method: "POST", path: "/api/v1/argus/do/permissions/req-1", body: { choice: "no", change: "Send it Wednesday instead" } });
    assert.equal(text(m.host.querySelector('[data-do-permission="req-1"] [data-do-answered]')), "You asked for a change: Send it Wednesday instead");
    assert.ok(m.host.querySelector('[data-do-permission="req-2"]'), "the revised plan asks again");
  });
  // Series video 13 Nov 2026: with 15 reminders waiting, "Put STELLA's suggested categories on the bank lines" was
  // sent as a change to the reminders (declined) and the bank lines were never done. Mutation check: the old
  // `if (pending && raw === undefined) { choose(pending, "no", text); return; }` turns C5 red.
  test("C5 with a card waiting, a new question is asked as new (the card keeps waiting); only a plain yes or no answers the card", async () => {
    const card = await withCard();
    const input = m.host.querySelector("[data-do-input]");
    assert.equal(input.placeholder, "Say yes or no, or ask something else...");
    assert.equal(input.getAttribute("aria-label"), "Answer yes or no, or message IDA");
    const before = doCalls().length;
    await type(input, "Put STELLA's suggested categories on the bank lines");
    await key(input, "Enter");
    const asked = doCalls().slice(before);
    assert.ok(!asked.some((c) => c.path.includes("/permissions/")), "the card was not answered");
    assert.equal(asked.at(-1).path, "/api/v1/argus/do");
    assert.equal(asked.at(-1).body.message, "Put STELLA's suggested categories on the bank lines");
    assert.equal(card.querySelector("[data-do-answered]"), null, "the card still waits");
    void card;
  });
  test("C5b with a card waiting, a typed plain yes allows it once", async () => {
    await withCard();
    const input = m.host.querySelector("[data-do-input]");
    await type(input, "Yes, go ahead.");
    await key(input, "Enter");
    assert.deepEqual(doCalls().at(-1), { method: "POST", path: "/api/v1/argus/do/permissions/req-1", body: { choice: "allow_once" } });
  });
  test("C5c with a card waiting, a typed plain no says no", async () => {
    await withCard({ "POST /api/v1/argus/do/permissions/req-1": turn([{ type: "text", text: "OK, I won't send it." }]) });
    const box = m.host.querySelector("[data-do-input]");
    await type(box, "no thanks");
    await key(box, "Enter");
    assert.deepEqual(doCalls().at(-1), { method: "POST", path: "/api/v1/argus/do/permissions/req-1", body: { choice: "no" } });
  });
  test("C6 Do it, Show me first and Turn it on send the suggestion's ask to /argus/do", async () => {
    await withCard();
    const before = doCalls().length;
    await click(m.host.querySelector('[data-do-suggestion="s1"] [data-do-suggest="do"]'));
    await click(m.host.querySelector('[data-do-suggestion="s1"] [data-do-suggest="show"]'));
    await click(m.host.querySelector('[data-do-suggestion="s2"] [data-do-suggest="turn_on"]'));
    const asks = doCalls().slice(before);
    assert.deepEqual(asks.map((c) => c.path), ["/api/v1/argus/do", "/api/v1/argus/do", "/api/v1/argus/do"]);
    assert.equal(asks[0].body.message, "Email the 142 quiet customers a win-back offer");
    assert.match(asks[1].body.message, /^Show me first.*Email the 142 quiet customers a win-back offer$/);
    assert.equal(asks[2].body.message, "Turn on Quote follow-up");
    for (const c of asks) assert.equal(c.body.conversationId, "conv-1", "the same conversation");
  });
  test("C7 Undo: POST actions/act-1/undo, then the server's words; Open it and a link open the page, and the panel stays", async () => {
    await withCard({ "POST /api/v1/argus/do/actions/act-1/undo": { data: { ok: true, summary: "Unscheduled. Nothing was sent." } } });
    await click(m.host.querySelector('[data-do-undo="act-1"]'));
    assert.deepEqual(doCalls().at(-1), { method: "POST", path: "/api/v1/argus/do/actions/act-1/undo", body: undefined });
    assert.equal(text(m.host.querySelector("[data-do-undone]")), "Unscheduled. Nothing was sent.");
    assert.equal(m.host.querySelector('[data-do-undo="act-1"]'), null);
    await click(m.host.querySelector('[data-do-part="link"] a'));
    assert.equal(where(m.host), "/app/services/spark_sales_forecast");
    assert.ok(m.host.querySelector("[data-ask-argus-does-it]"), "the panel is still open");
    assert.ok(m.host.querySelector('[data-do-permission="req-1"]'), "with the conversation");
    await click(m.host.querySelector("[data-do-open]"));
    assert.equal(where(m.host), "/app/services/spark_campaigns?id=c1");
  });
});

describe("D. busy, errors, keyboard, screen reader, free help", () => {
  test("D1 busy: Send waits and 'IDA is working on it...' is read out until the answer comes", async () => {
    let release;
    server({ ...ON, "POST /api/v1/argus/do": () => new Promise((r) => { release = () => r(turn([ALL_PARTS[0]])); }) });
    m = ui.mount("panel");
    await settle();
    const input = m.host.querySelector("[data-do-input]");
    await type(input, "What are my projected sales next quarter?");
    await key(input, "Enter");
    assert.equal(text(m.host.querySelector("[data-do-busy]")), "IDA is working on it...");
    assert.equal(m.host.querySelector("[data-do-busy]").getAttribute("role"), "status");
    await type(input, "another");
    assert.equal(m.host.querySelector("[data-do-send]").disabled, true);
    await ui.act(async () => { release(); await ticks(); });
    assert.equal(m.host.querySelector("[data-do-busy]"), null);
    assert.equal(doCalls().length, 1);
  });
  test("D2 the conversation is a live log, labeled", async () => {
    server(ON);
    m = ui.mount("panel");
    await settle();
    const log = m.host.querySelector('[role="log"]');
    assert.equal(log.getAttribute("aria-live"), "polite");
    assert.equal(log.getAttribute("aria-label"), "Conversation with IDA");
    for (const b of m.host.querySelectorAll("[data-ask-argus-does-it] button")) assert.equal(b.getAttribute("type") === "button" || b.getAttribute("type") === "submit", true);
  });
  test("D3 a failure is one plain sentence, never the raw answer; out of usage is said as such", async () => {
    server({ ...ON, "POST /api/v1/argus/do": new Error("SPARK API 500: <html>TypeError at line 4</html>") });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "Chase my late invoices");
    const note = m.host.querySelector("[data-do-note]");
    assert.equal(note.getAttribute("role"), "alert");
    assert.equal(text(note), "IDA couldn't answer just now. Try again in a minute. Try again", "the sentence, then the Try again button (ask-ida-pass9-1209)");
    assert.ok(note.querySelector("[data-do-try-again]"));
    assert.doesNotMatch(text(m.host), /TypeError|500|html/);
    routes["POST /api/v1/argus/do"] = new Error("SPARK API 402: {}");
    await ask(m.host, "Chase my late invoices");
    assert.match(text(m.host.querySelectorAll("[data-do-note]")[1]), /usage is used up/);
  });
  test("D4 a how-do-I question is answered free from the help index and never reaches ARGUS", async () => {
    server(ON);
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "how do I send an email campaign");
    assert.ok(m.host.querySelector("[data-do-help]"), "the free answer");
    // 16 Nov 2026 (Brandon): the answer never says "No AI usage was used"; usage shows in the usage meter only.
    assert.doesNotMatch(text(m.host.querySelector("[data-do-help]")), /No AI usage|platform's help/);
    assert.equal(m.host.querySelector("[data-chat-note]"), null);
    assert.deepEqual(doCalls(), []);
  });
  // ask-ida-pass2-1208 (Codex im-stuck): IDA asks what is wrong in the chat first; the ticket form is the button beside it.
  test("D5 I'm stuck asks what is wrong here, free; the ticket is the second choice", async () => {
    server(ON);
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "I'm stuck");
    assert.match(text(m.host), /What are you stuck on?/);
    assert.match(text(m.host), /Send a support ticket/);
    assert.deepEqual(doCalls(), []);
  });
});

// Settings > IDA > What IDA may do (11 Nov 2026, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html):
// one block per agent, Area | What IDA can do | Allowed | Limit, a choice saves at once, Always that
// needs a limit waits for it, a Coming line has no switch. The server's rules carry product and area.
const R = (kind, label, product, area, extra = {}) => ({ kind, label, mode: "ask", limit: null, setBy: null, setAt: null, default: true, product, area, live: true, guard: null, ...extra });
const IDA_RULES = { data: { rules: [
  R("read", "Look at your business's data and answer", "ida", "Answers and drafts", { mode: "always", fixed: true, note: "Free" }),
  R("draft", "Write drafts in any product (nothing is sent)", "ida", "Answers and drafts", { mode: "always", note: "Drafts wait for you" }),
  R("helpers.turn_on", "Switch on an agent's job", "ida", "Agents"),
  R("website.edit", "Edit pages (you approve each change)", "arion", "Website", { mode: "always" }),
  R("arion.social_post", "Write and schedule posts", "arion", "Social", { live: false }),
  R("send.campaign", "Schedule email campaigns", "spark", "Campaigns", { limitField: "maxRecipients", limitLabel: "Most people per send" }),
  R("send.inquiry_reply", "Answer new inquiries", "spark", "Sales", { limitField: "maxPerDay", limitLabel: "Most per day" }),
  R("send.invoice", "Send invoices", "oliver", "Invoices and payments", { limitField: "maxAmountCents", limitLabel: "Most per invoice" }),
  R("money.refund", "Refunds", "oliver", "Invoices and payments", { mode: "never", live: false }),
  R("internal.bank_lines", "Sort bank lines into categories", "stella", "Books"),
  R("stella.bills_pay", "Pay bills", "stella", "Bills", { live: false, guard: "bank" }),
  // A line the Portal's copy of the registry does not have: shown in its product and area, no new screen.
  R("spark.new_thing", "Tag new contacts", "spark", "Contacts"),
] } };
const row = (h, kind) => h.querySelector(`[data-rule="${kind}"]`);
const seg = (r, mode) => r.querySelector(`[data-rule-mode-button="${mode}"]`);
const picked = (r) => r.querySelector('[data-rule-mode-button][aria-checked="true"]')?.getAttribute("data-rule-mode-button") || null;
const openBlock = (h, p) => click(h.querySelector(`[data-ida-product-toggle="${p}"]`));
const saved = (kind) => (b) => ({ data: { rule: { kind, label: kind, mode: b.mode, limit: b.limit || null, setBy: "owner@example.com", setAt: "2026-11-11T15:00:00Z", default: false } } });

describe("F. Settings > IDA > What IDA may do", () => {
  test("F1 one block per agent, the first open; Area, What IDA can do, Allowed, Limit; answering is fixed; the owner note", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES });
    m = ui.mount("rules");
    await settle();
    assert.deepEqual([...m.host.querySelectorAll("[data-ida-product]")].map((b) => b.getAttribute("data-ida-product")), ["ida", "arion", "spark", "oliver", "stella", "forge", "argus"]);
    // Save your plan (asked each time) is the fourth: live, never on Always.
    assert.equal(text(m.host.querySelector('[data-ida-product="ida"] [data-ida-product-words]')), "7 things IDA can do, 3 on Always"); // 22 Nov 2026: + Save drafts from your AI apps (Always) and Put a rewrite on a draft (LUMEN lines kept in step). 19 Nov 2026: + Write a morning summary of yesterday with AI (Never)
    assert.deepEqual([...m.host.querySelectorAll('[data-ida-product="ida"] thead th')].map(text), ["Area", "What IDA can do", "Allowed", "Limit", "When a consultant's IDA works in your business"]); // the last column: 17 Nov 2026, test/ida-in-client.test.mjs F
    assert.deepEqual([...m.host.querySelectorAll("[data-rule]")].map((r) => r.getAttribute("data-rule")), ["read", "draft", "ida.morning_summary", "draft.handoff", "draft.rewrite", "helpers.turn_on", "manager.plan_save"], "only Every product is open");
    assert.ok(row(m.host, "read").querySelector("[data-rule-fixed]"), "answering is always on: no switch");
    assert.equal(seg(row(m.host, "read"), "never"), null);
    assert.match(text(row(m.host, "read").querySelector("[data-fixed-note]")), /can't change/);
    assert.equal(text(row(m.host, "read").querySelector("[data-rule-limit]")), "Free");
    assert.equal(picked(row(m.host, "draft")), "always");
    assert.equal(text(row(m.host, "draft").querySelector("[data-rule-set]")), "Default");
    assert.equal(row(m.host, "draft").querySelector("[data-rule-seg]").getAttribute("aria-label"), "What IDA may do: Write drafts in any product (nothing is sent)");
    assert.equal(text(m.host.querySelector("[data-owner-always]")), "Always asks the owner, whatever is set: users and sign-in, deleting data, paying out of the bank, plans and billing.");
    // The agents' counts say what is coming.
    assert.match(text(m.host.querySelector('[data-ida-product="arion"] [data-ida-product-words]')), /^5 things IDA can do, 1 on Always, \d+ coming$/);  // 22 Nov 2026: + Plan a month of posts (content.plan_month). 9 Dec 2026: 5, + Post your words to social now (social.post_now, LUMEN's line, copied into the Portal registry by c0597e18)
    assert.equal(text(m.host.querySelector('[data-ida-product="forge"] [data-ida-product-words]')), "0 things IDA can do, 0 on Always, 1 coming");
  });
  test("F2 Coming lines have no switch; a guarded line says it always asks; a new server line shows in its area", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES });
    m = ui.mount("rules");
    await settle();
    await openBlock(m.host, "arion");
    const social = row(m.host, "arion.social_post");
    assert.equal(text(social.querySelector("[data-rule-coming]")), "Coming");
    assert.equal(social.querySelectorAll("button").length, 0, "never a switch that does nothing");
    assert.equal(row(m.host, "website.edit").getAttribute("data-rule-live"), "yes");
    await openBlock(m.host, "oliver");
    assert.equal(text(row(m.host, "money.refund").querySelector("[data-rule-coming]")), "Coming", "the server says refunds are Coming");
    assert.equal(row(m.host, "money.refund").querySelector("[data-rule-max]"), null);
    await openBlock(m.host, "stella");
    assert.equal(text(row(m.host, "stella.bills_pay").querySelector("[data-rule-coming]")), "Always asks you");
    await openBlock(m.host, "spark");
    assert.ok(row(m.host, "spark.new_thing"), "a line the server added shows without a new screen");
    assert.equal(calls.filter((c) => c.method === "PUT").length, 0);
  });
  test("F2b the three lines IDA asks about EVERY time show, live, saying so, with no switch (D-IDA-SETTINGS-REGISTRY-DRIFT)", async () => {
    // LUMEN sends no rule for them (kinds.js rulesFrom leaves eachTime out): the Portal's copy draws them.
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES });
    m = ui.mount("rules");
    await settle();
    await openBlock(m.host, "arion");
    await openBlock(m.host, "stella");
    for (const [kind, label] of [["manager.plan_save", "Save your plan"], ["social.plan_save", "Save your Social plan"], ["books.close_month", "Close a month's books"]]) {
      const r = row(m.host, kind);
      assert.ok(r, kind);
      assert.equal(r.getAttribute("data-rule-live"), "yes", kind);
      assert.match(text(r), new RegExp(label.replace(/'/g, ".")), kind);
      assert.equal(text(r.querySelector("[data-rule-each-time]")), "Asks you each time", kind);
      assert.equal(r.querySelectorAll("button").length, 0, `${kind}: no switch (no Always, no standing rule)`);
    }
    assert.equal(calls.filter((c) => c.method === "PUT").length, 0);
  });
  test("F3 campaigns: Always waits for the most people (nothing sent); Save sends PUT { mode, limit } and says Saved.", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES, "PUT /api/v1/argus/do/permissions/send.campaign": saved("send.campaign") });
    m = ui.mount("rules");
    await settle();
    await openBlock(m.host, "spark");
    const r = row(m.host, "send.campaign");
    assert.equal(r.querySelector("[data-rule-max]").getAttribute("aria-label"), "Most people per send: Schedule email campaigns");
    globalThis.__AUTO_ASKED = [];
    await click(seg(r, "always"));
    assert.deepEqual(globalThis.__AUTO_ASKED.map((c) => [c.kind, c.id]), [["permission", "send.campaign"]], "Always asks IDA's warning first");
    assert.match(text(row(m.host, "send.campaign").querySelector("[data-rule-problem]")), /most people/);
    assert.equal(calls.filter((c) => c.method === "PUT").length, 0, "Always without its limit is never sent");
    await type(row(m.host, "send.campaign").querySelector("[data-rule-max]"), "200");
    await click(row(m.host, "send.campaign").querySelector("[data-rule-save]"));
    assert.deepEqual(calls.at(-1), { method: "PUT", path: "/api/v1/argus/do/permissions/send.campaign", body: { mode: "always", limit: { maxRecipients: 200 } } });
    const after = row(m.host, "send.campaign");
    assert.equal(picked(after), "always");
    assert.match(text(after.querySelector("[data-rule-set]")), /^Set Nov \d+ by owner@example\.com$/);
    assert.equal(text(after.querySelector('[data-rule-said="ok"]')), "Saved.");
    assert.match(text(m.host.querySelector('[data-ida-product="spark"] [data-ida-product-words]')), /1 on Always/);
  });
  test("F3b Keep reviewing at IDA's warning changes nothing: no PUT, the line stays where it was", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES, "PUT /api/v1/argus/do/permissions/send.campaign": saved("send.campaign") });
    m = ui.mount("rules");
    await settle();
    await openBlock(m.host, "spark");
    const before = picked(row(m.host, "send.campaign"));
    globalThis.__AUTO_ANSWER = false;
    try {
      await click(seg(row(m.host, "send.campaign"), "always"));
    } finally { globalThis.__AUTO_ANSWER = undefined; }
    assert.equal(picked(row(m.host, "send.campaign")), before);
    assert.equal(calls.filter((c) => c.method === "PUT").length, 0);
  });
  test("F4 an invoice on Always needs the most money: typed in dollars, sent in cents { maxAmountCents }", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES, "PUT /api/v1/argus/do/permissions/send.invoice": saved("send.invoice") });
    m = ui.mount("rules");
    await settle();
    await openBlock(m.host, "oliver");
    await click(seg(row(m.host, "send.invoice"), "always"));
    assert.match(text(row(m.host, "send.invoice").querySelector("[data-rule-problem]")), /most money/);
    await type(row(m.host, "send.invoice").querySelector("[data-rule-max]"), "1,000");
    await click(row(m.host, "send.invoice").querySelector("[data-rule-save]"));
    assert.deepEqual(calls.at(-1), { method: "PUT", path: "/api/v1/argus/do/permissions/send.invoice", body: { mode: "always", limit: { maxAmountCents: 100000 } } });
    assert.equal(row(m.host, "send.invoice").querySelector("[data-rule-max]").value, "1000");
  });
  test("F5 a line with no limit saves on the choice; the server's refusal is said in its own words and the switch goes back", async () => {
    server({ "GET /api/v1/argus/do/permissions": IDA_RULES, "PUT /api/v1/argus/do/permissions/helpers.turn_on": new Error('SPARK API 403: {"error":{"code":"admin_only","message":"Only an admin can change what IDA may do.","status":403}}') });
    m = ui.mount("rules");
    await settle();
    await click(seg(row(m.host, "helpers.turn_on"), "always"));
    assert.deepEqual(calls.at(-1), { method: "PUT", path: "/api/v1/argus/do/permissions/helpers.turn_on", body: { mode: "always" } });
    assert.equal(text(row(m.host, "helpers.turn_on").querySelector('[data-rule-said="bad"]')), "Only an admin can change what IDA may do.");
    assert.equal(picked(row(m.host, "helpers.turn_on")), "ask", "the saved rule is unchanged");
  });
  test("F6 not on for the business: it says so, reads nothing, and every switch is off", async () => {
    server({});
    m = ui.mount("rules", { enabled: false });
    await settle();
    assert.ok(m.host.querySelector("[data-permissions-off]"));
    assert.deepEqual(calls, []);
    assert.ok([...m.host.querySelectorAll("[data-rule-mode-button]")].every((b) => b.disabled));
  });
  test("F7 GUARD read only (IDA Basic, no rules read): each line shows its own default, the morning summary Never, drafts Always (D-IDA-SETTINGS-READONLY-DEFAULTS)", async () => {
    server({});
    m = ui.mount("rules", { enabled: false });
    await settle();
    const on = (kind) => m.host.querySelector(`[data-rule="${kind}"] [role=radio][aria-checked=true]`)?.getAttribute("data-rule-mode-button");
    assert.equal(on("ida.morning_summary"), "never", "the morning summary is Never by default, as in LUMEN");
    assert.equal(on("draft"), "always", "drafts are Always by default");
    assert.equal(on("helpers.turn_on"), "ask", "an agent's job is Ask first by default");
  });
});

describe("G. Home: IDA, this morning", () => {
  const SUMMARY = { data: { done: ["Sent \"Spring is coming\" to 142 customers (4 replies, 2 booked)."], waiting: [{ ...ALL_PARTS[4].request, id: "req-9", title: "Invoice for Lee, $480", kind: "send.invoice", alwaysLabel: null }], worthALook: ["Fertilizer costs are up 18% this month."], usagePercent: 14 } };
  test("G1 done yesterday, waiting for your OK with Allow, worth a look, the usage", async () => {
    server({ "GET /api/v1/argus/do/summary?date=2026-11-11": SUMMARY });
    m = ui.mount("summary");
    await settle();
    assert.deepEqual(calls.map((c) => c.path), ["/api/v1/argus/do/summary?date=2026-11-11"], "yesterday's summary");
    const card = m.host.querySelector("[data-argus-summary]");
    assert.match(text(card), /^IDA, this morning Thursday, Nov 12/);
    assert.match(text(card.querySelector("[data-summary-done]")), /^Done yesterday All agents Sent "Spring is coming"/);
    assert.match(text(card.querySelector("[data-summary-waiting]")), /^Waiting for your OK \(1\) Open Needs you Invoice for Lee, \$480 Allow$/);
    assert.equal(text(card.querySelector("[data-summary-worth]")), "Worth a look Fertilizer costs are up 18% this month.");
    assert.equal(text(card.querySelector("[data-summary-usage]")), "This month: 14% of your AI usage.");
  });
  test("G2 Allow opens the permission card; Allow once sends it and draws what ARGUS did", async () => {
    server({ "GET /api/v1/argus/do/summary?date=2026-11-11": SUMMARY, "POST /api/v1/argus/do/permissions/req-9": turn([{ type: "done", summary: "Sent the invoice to Lee.", links: [{ label: "Open it", href: "/app/services/oliver_invoices" }], undo: null }]) });
    m = ui.mount("summary");
    await settle();
    const allow = m.host.querySelector("[data-summary-allow]");
    assert.equal(allow.getAttribute("aria-expanded"), "false");
    await click(allow);
    const card = m.host.querySelector('[data-do-permission="req-9"]');
    assert.ok(card, "the permission card opens");
    assert.deepEqual([...card.querySelectorAll("[data-do-choice]")].map(text), ["Allow once", "Change something", "No"]);
    await click(card.querySelector('[data-do-choice="allow_once"]'));
    assert.deepEqual(calls.at(-1), { method: "POST", path: "/api/v1/argus/do/permissions/req-9", body: { choice: "allow_once" } });
    assert.match(text(m.host.querySelector("[data-do-done]")), /Sent the invoice to Lee\./);
    assert.equal(m.host.querySelector("[data-summary-allow]"), null);
  });
  test("G3 nothing yet: it says so", async () => {
    server({ "GET /api/v1/argus/do/summary?date=2026-11-11": { data: { done: [], waiting: [], worthALook: [], usagePercent: null } } });
    m = ui.mount("summary");
    await settle();
    assert.match(text(m.host.querySelector("[data-summary-empty]")), /^Nothing yet\./);
  });
});

describe("H. where the screens are wired", () => {
  const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");
  test("H1 Home draws the card only when it is on; Ask IDA's full page draws an IDA does it chat (new, or one with its own conversation) only when it is on", () => {
    assert.match(read("src/pages/OverviewPage.tsx"), /const argusDoOn = useArgusDoEnabled\(useEffectiveTenantId\(\)\) === true;[\s\S]*\{argusDoOn && <ArgusDailySummary api=\{argusDoApi\} \/>\}/);
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.match(page, /const doOn = useArgusDoEnabled\(businessId\) === true;[\s\S]*const doChat = doOn && \(!chat \|\| isDoChat\(chat\) \|\| !chat\.context\);/);
    assert.match(page, /\) : doChat \? \(\s*<>\s*\{chatHead\(chat\)\}\s*\{projectStrip\}\s*<ArgusDoChat\s+variant="page"/);
  });
  // 12 Nov 2026 (approved simple Settings > IDA menu): What IDA may do is the first row of Settings > IDA (no tabs).
  test("H2 Settings > IDA is a view of the settings page (every business sees it); the old What IDA may do address lands on its first row", () => {
    const nav = read("src/components/SubNav.tsx");
    assert.match(nav, /\{ key: "argus_settings", id: "ida_settings", label: "What IDA may do", route: "\/app\/services\/argus_settings\?view=ida&tab=do" \}/);
    assert.doesNotMatch(nav, /id: "argus_permissions"/, "the old row is gone");
    const page = read("src/pages/argus/ArgusSettingsPage.tsx");
    assert.match(page, /if \(params\.get\("view"\) === IDA_SETTINGS_VIEW\) \{ return <IdaSettingsPage \/>; \}/);
    assert.match(page, /if \(params\.get\("view"\) === PERMISSIONS_VIEW\) \{ return <Navigate to=\{IDA_PERMISSIONS_ROUTE\} replace \/>; \}/);
    assert.match(read("src/pages/ida/IdaSettingsPage.tsx"), /\{tab === "do" && <IdaPermissionsView api=\{api\} enabled=\{enabled\} offWords=\{basicOnly\} \/>\}/);
  });
  test("H3 no em dash and never 'tenant' in the words on these screens", () => {
    for (const f of ["src/lib/argusDo.ts", "src/components/argus/do/ArgusDoParts.tsx", "src/components/argus/do/ArgusDoChat.tsx", "src/components/argus/AskArgusPanel.tsx", "src/components/argus/do/ArgusDailySummary.tsx", "src/pages/ida/IdaPermissionsView.tsx", "src/pages/ida/IdaSettingsPage.tsx", "src/lib/idaSettings.ts", "src/lib/askIda.ts", "src/lib/idaRouting.ts", "src/components/ida/IdaParts.tsx", "src/pages/argus/AskArgusPage.tsx", "src/components/argus/ArgusChatbot.tsx"]) {
      const code = read(f).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^import [\s\S]*?;$/gm, "");
      const strings = [...code.matchAll(/"([^"\n]*)"|`([^`]*)`|>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((x) => x[1] ?? x[2] ?? x[3]);
      for (const s of strings) {
        assert.doesNotMatch(s, /—/, `${f}: ${s}`);
        assert.doesNotMatch(s, /\btenant/i, `${f}: ${s}`);
      }
    }
  });
});

// Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, 11 Nov 2026): the same chat,
// rendered and clicked in its small size (state A) and docked (state B).
describe("I. Ask IDA: where IDA sent it, the side panel, a product the business does not have", () => {
  const REMIND = { type: "permission", request: { id: "req-r", kind: "send.invoice_reminder", tool: "send_invoice_reminders", title: "Send reminders for 3 past-due invoices", bullets: ["$1,240 in all"], previews: [{ label: "See them", href: "/app/services/oliver_invoices" }], usageText: "", undoText: "", alwaysLabel: null, limit: null } };
  test("I1 a look-up says IDA asked OLIVER; work says IDA sent this to, with OLIVER's card and its status", async () => {
    server({ ...ON, "POST /api/v1/argus/do": turn([{ type: "text", text: "3 invoices are past due." }, { type: "link", label: "Open Invoices", href: "/app/services/oliver_invoices" }]) });
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "Who owes me money?");
    const asked = m.host.querySelector('[data-ida-route="asked"]');
    assert.ok(asked, "IDA asked");
    assert.equal(text(asked), "IDA asked OLIVER");
    routes["POST /api/v1/argus/do"] = turn([{ type: "text", text: "Send reminders?" }, REMIND]);
    routes["POST /api/v1/argus/do/permissions/req-r"] = turn([{ type: "steps", items: [{ label: "Send reminders for 3 past-due invoices", state: "done" }] }, { type: "done", summary: "3 reminders sent.", links: [{ label: "Open Invoices", href: "/app/services/oliver_invoices" }], undo: null, ok: true }]);
    await ask(m.host, "Send them reminders");
    const sent = [...m.host.querySelectorAll('[data-ida-route="sent"]')].at(-1);
    assert.match(text(sent), /^IDA sent this to OLIVER Waiting for your OK Send reminders for 3 past-due invoices$/);
    const card = sent.querySelector('[data-ida-task="oliver"]');
    assert.equal(card.querySelector("a").getAttribute("href"), "/app/services/oliver_invoices", "the line opens the item in its product");
    // The permission card under it keeps its buttons; its title is for screen readers only (the route card says it).
    const perm = m.host.querySelector('[data-do-permission="req-r"]');
    assert.equal(perm.querySelector("h4").className, "sr-only");
    assert.deepEqual([...perm.querySelectorAll("[data-do-choice]")].map(text), ["Allow once", "Change something", "No"]);
    await click(perm.querySelector('[data-do-choice="allow_once"]'));
    assert.equal(sent.querySelector("[data-ida-status]").getAttribute("data-ida-status"), "allowed", "the route card follows the answer");
    const after = [...m.host.querySelectorAll('[data-ida-route="sent"]')].at(-1);
    assert.equal(after.querySelector("[data-ida-status]").getAttribute("data-ida-status"), "done");
  });
  test("I2 the small chat's buttons: Panel docks it, Open full chat opens the page, Close puts it away", async () => {
    server(ON);
    const sizes = [];
    let full = 0;
    m = ui.mount("panel", { onSize: (s) => sizes.push(s), onFullPage: () => { full += 1; } });
    await settle();
    const head = m.host.querySelector("[data-ida-head]");
    await click(head.querySelector('[data-ida-size="panel"]'));
    await click(head.querySelector('[data-ida-size="page"]'));
    await click(head.querySelector('[data-ida-size="close"]'));
    assert.deepEqual(sizes, ["panel", "closed"]);
    assert.equal(full, 1);
  });
  test("I3 the bigger panel (v2): Open full chat and Close, Recent | Chats | Projects | Needs you | + New chat, Hide the list, and the chats listed", async () => {
    server(ON);
    m = ui.mount("panel", { size: "panel" });
    await settle();
    const panel = m.host.querySelector("[data-ask-argus-panel]");
    assert.equal(panel.getAttribute("data-ask-ida"), "panel");
    assert.equal(panel.getAttribute("role"), "complementary", "docked beside the page, not over it");
    assert.equal(text(panel.querySelector("[data-ida-head]")), "Ask IDA New chat Open full chat Close");
    assert.equal(panel.style.width, "460px", "the bigger panel");
    assert.equal(text(panel.querySelector("[data-ida-seg]")), "Recent Chats Projects Needs you + New chat");
    assert.equal(panel.querySelector('[data-ida-list="recent"]').getAttribute("aria-pressed"), "true");
    assert.ok(panel.querySelector('[data-ida-lists="recent"]'), "Recent lists the projects and the recent chats");
    assert.ok(panel.querySelector("[data-ida-all-chats]"), "All chats");
    await click(panel.querySelector("[data-ida-hide-list]"));
    assert.equal(panel.querySelector("[data-ida-lists]"), null, "Hide the list gives the chat the full height");
    assert.equal(text(panel.querySelector("[data-ida-hide-list]")), "Show the list");
    await click(panel.querySelector("[data-ida-hide-list]"));
    server({ ...ON, "POST /api/v1/argus/do": turn([{ type: "text", text: "Here." }]) });
    await ask(m.host, "How much did we invoice this month?");
    const rows = [...panel.querySelectorAll('[data-ida-lists="recent"] [data-chat-row]')];
    assert.equal(rows.length, 1);
    assert.match(text(rows[0]), /^How much did we invoice this month\? now$/);
    assert.equal(rows[0].getAttribute("aria-current"), "true", "the open chat is marked");
    await click(panel.querySelector('[data-ida-list="projects"]'));
    assert.ok(panel.querySelector('[data-ida-lists="projects"] [data-new-project]'), "+ New project");
    assert.equal(panel.querySelector('[data-ida-list="projects"]').getAttribute("aria-pressed"), "true");
  });
  test("I4 only for a product the business does not have: a plain answer and its plans, nothing sent to IDA", async () => {
    globalThis.__LOCKED = { oliver: true };
    server(ON);
    m = ui.mount("panel");
    await settle();
    await ask(m.host, "Chase my late invoices");
    assert.deepEqual(doCalls(), [], "nothing asked of IDA, nothing used");
    const help = [...m.host.querySelectorAll("[data-do-help]")].at(-1);
    assert.match(text(help), /That is OLIVER's work .*your business doesn't have OLIVER yet, so IDA can't do it for you\..*Nothing was used or charged\./);
    assert.equal(help.querySelector("[data-help-cta]").getAttribute("href"), "/app/services/oliver_usage");
    // A product it does have goes ahead.
    globalThis.__LOCKED = { oliver: false };
    routes["POST /api/v1/argus/do"] = turn([{ type: "text", text: "On it." }]);
    await ask(m.host, "Chase my late invoices");
    assert.equal(doCalls().length, 1);
  });
});

// Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026 with each question's Recommended answer), rendered
// and clicked: the bigger panel's Needs you, Show work on an answer, the empty chat, and the phone's screens.
describe("J. Ask IDA v2: Needs you in the panel, Show work, the empty chat, the phone", () => {
  const REQ = { id: "req-n", kind: "send.campaign", tool: "schedule_campaign", title: "Send \"Snow routes are open\" to 42 people?", bullets: [], previews: [], usageText: "Uses about 0.1% of this month's AI usage.", undoText: "", alwaysLabel: "Always allow up to 50 people", limit: null };
  function fakeNeeds(items) {
    const seen = [];
    const counts = { all: items.length, chat: items.filter((i) => i.from === "chat").length, agent: items.filter((i) => i.from === "agent").length, workflow: items.filter((i) => i.from === "workflow").length };
    return {
      seen,
      state: { items, counts, loading: false, loaded: true, failures: ["Your workflows could not be read just now."], said: {}, busy: null, readAt: 1 },
      refresh(maxAgeMs) { seen.push(maxAgeMs === undefined ? ["refresh"] : ["refresh", maxAgeMs]); },
      answer(item, choice, change) { seen.push(["answer", item.key, choice, change ?? null]); },
      decideApproval(item, d) { seen.push(["approval", item.key, d]); },
      decideRun(item, d) { seen.push(["run", item.key, d]); },
      decideHeld(item, d) { seen.push(["held", item.key, d]); },
    };
  }
  const ITEMS = [
    { key: "chat:req-n", from: "chat", product: "spark", title: "Send \"Snow routes are open\" to 42 people", sub: null, source: "Chat \"Open snow season\" · 2 h ago", at: null, action: { kind: "permission", request: REQ, conversationId: "conv-9", chatId: "gone" } },
    { key: "agent:arion:d1", from: "agent", product: "arion", title: "3 posts for next week are drafted", sub: null, source: "Social Marketing agent · 3 h ago", at: null, action: { kind: "review", href: "/app/services/argus_agent_arion?role=arion.social", openHref: null, openLabel: null } },
    { key: "flow:a1", from: "workflow", product: "oliver", title: "4 emails are held for your OK (2026-11-17)", sub: null, source: "Workflow \"Late invoices\" · send day", at: null, action: { kind: "approval", flowId: "f1", approvalId: "a1" } },
  ];
  test("J1 GUARD the panel's Needs you: the count on the switch, a row per item with its quick answers, its failures said; Review and Open the full list open the full chat", async () => {
    server(ON);
    const needs = fakeNeeds(ITEMS);
    const full = [];
    m = ui.mount("panel", { size: "panel", needs, onFullPage: (v) => full.push(v) });
    await settle();
    const panel = m.host.querySelector("[data-ask-argus-panel]");
    assert.deepEqual(needs.seen[0], ["refresh"], "opening the panel reads the list again when it is a minute old");
    assert.equal(text(panel.querySelector('[data-ida-list="needs"]')), "Needs you 3+", "13 Dec: a source failed in this fixture, so the count is a floor");
    await click(panel.querySelector('[data-ida-list="needs"]'));
    const list = panel.querySelector('[data-ida-lists="needs"]');
    assert.match(text(list), /^Waiting for your OK Open the full list Your workflows could not be read just now\./);
    assert.deepEqual([...list.querySelectorAll("[data-ida-needs-row]")].map((r) => r.getAttribute("data-ida-needs-row")), ["chat", "agent", "workflow"]);
    assert.match(text(list.querySelector('[data-ida-needs-row="chat"]')), /Chat "Open snow season" · 2 h ago · Allow once · Review$/);
    await click(list.querySelector('[data-ida-needs-quick="allow_once"]'));
    await click(list.querySelector('[data-ida-needs-quick="send"]'));
    await click(list.querySelector('[data-ida-needs-quick="dont"]'));
    // Pressing Needs you reads the list again whatever its age (19 Nov 2026, D-IDA-NEEDS-YOU-STALE-AFTER-SEND).
    assert.deepEqual(needs.seen[1], ["refresh", 0], "pressing Needs you reads it again now");
    assert.deepEqual(needs.seen.slice(2), [["answer", "chat:req-n", "allow_once", null], ["approval", "flow:a1", "approve"], ["approval", "flow:a1", "decline"]]);
    assert.equal(list.querySelector('[data-ida-needs-row="agent"] a').getAttribute("href"), "/app/services/argus_agent_arion?role=arion.social", "an agent's draft is reviewed on its role's Needs you");
    await click(list.querySelector('button[data-ida-needs-quick="review"]'));
    await click(list.querySelector("[data-ida-needs-full]"));
    assert.deepEqual(full, ["needs", "needs"], "a chat not in this list, and the full list, open the full chat's Needs you");
  });
  test("J2 Show work under an answer: what IDA read, each with Open; the chat's share so far; See it all in the full chat", async () => {
    server({ ...ON, "POST /api/v1/argus/do": { data: { conversationId: "conv-1", turn: { parts: [{ type: "text", text: "About $55,000." }, { type: "sources", text: "From: SPARK > Sales forecast, Your customers by stage", items: [{ source: "SPARK > Sales forecast", href: "/app/services/spark_sales_forecast", label: "Open the Sales forecast" }, { source: "Your customers by stage", href: null, label: null }] }] }, usage: { percentOfMonth: 18, costUsd: 0.01, ofMonth: 0.3 } } } });
    const full = [];
    m = ui.mount("panel", { size: "panel", needs: fakeNeeds([]), onFullPage: (v) => full.push(v) });
    await settle();
    await ask(m.host, "What are my projected sales next quarter?");
    const line = m.host.querySelector("[data-ida-looked]");
    assert.equal(text(line), "Looked at: SPARK > Sales forecast, Your customers by stage Show work");
    await click(line.querySelector("[data-ida-show-work]"));
    const work = m.host.querySelector("[data-ida-work-inline]");
    assert.equal(text(work.querySelector('[data-ida-looked-item="spark"]')), "SPARK: Sales forecast Open");
    assert.equal(work.querySelector("[data-ida-looked-open]").getAttribute("href"), "/app/services/spark_sales_forecast");
    assert.equal(text(work.querySelector('[data-ida-looked-item="none"]')), "Your customers by stage", "no page, no Open");
    // 20 Nov 2026 (Brandon: "we don't have to show the model and the what this chat used. It just uses IDA"): no usage or model line.
    assert.equal(work.querySelector("[data-ida-chat-share]"), null);
    assert.doesNotMatch(text(work), /IDA Advanced|IDA Basic|AI usage/);
    await click(work.querySelector("[data-ida-see-all]"));
    assert.deepEqual(full, ["chats"]);
    assert.equal(text(line.querySelector("[data-ida-show-work]")), "Hide work");
  });
  test("J3 the empty chat: the HD IDA AI logo, then the starts, I'm stuck last", async () => {
    server(ON);
    m = ui.mount("panel", { size: "panel", needs: fakeNeeds([]) });
    await settle();
    const empty = m.host.querySelector("[data-do-empty]");
    assert.equal(empty.querySelector("[data-ida-hd-logo]").getAttribute("src"), "/ida-logo-hd-400.webp");
    const starts = [...empty.querySelectorAll("button")].map(text);
    assert.equal(starts.at(-1), "I'm stuck");
    assert.ok(starts.includes("Chase my late invoices"));
  });
  test("J4 the phone: no switch row; ‹ Chats opens one list (+ New chat, Search chats, Needs you, chats); Needs you and Back", async () => {
    const was = window.innerWidth;
    Object.defineProperty(dom.window, "innerWidth", { value: 390, configurable: true });
    try {
      server(ON);
      const needs = fakeNeeds(ITEMS);
      m = ui.mount("panel", { size: "panel", needs });
      await settle();
      const panel = m.host.querySelector("[data-ask-argus-panel]");
      assert.equal(panel.getAttribute("data-ida-phone-screen"), "chat");
      assert.equal(panel.querySelector("[data-ida-seg]"), null, "no switch row on a phone");
      assert.equal(text(panel.querySelector("[data-ida-head]")), "‹ Chats Ask IDA New chat Close");
      await click(panel.querySelector('[data-ida-size="chats"]'));
      assert.equal(panel.getAttribute("data-ida-phone-screen"), "list");
      const list = panel.querySelector('[data-ida-phone="list"]');
      assert.ok(list.querySelector("[data-ida-search]"), "Search chats");
      assert.equal(text(list.querySelector("[data-ida-needs-head]")), "Needs you 3+", "13 Dec: a source failed in this fixture, so the count is a floor");
      await click(list.querySelector("[data-ida-needs-head]"));
      assert.equal(panel.getAttribute("data-ida-phone-screen"), "needs");
      assert.equal(panel.querySelectorAll("[data-ida-needs-row]").length, 3);
      await click(panel.querySelector('[data-ida-size="back"]'));
      assert.equal(panel.getAttribute("data-ida-phone-screen"), "list");
      await click(panel.querySelector('[data-ida-phone="list"] [data-ask-argus-new]'));
      assert.equal(panel.getAttribute("data-ida-phone-screen"), "chat", "+ New chat goes back to the chat");
    } finally {
      Object.defineProperty(dom.window, "innerWidth", { value: was, configurable: true });
    }
  });
});
