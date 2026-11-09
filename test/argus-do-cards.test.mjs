// test/argus-do-cards.test.mjs - the proposal job's cards (ARGUS runs the business,
// approved by Brandon 9 Nov 2026: SCOPE_ARGUS_RUNS_THE_BUSINESS_2026-11-09 section 3,
// the mockup's "Your example, step by step"), READ and then RENDERED and clicked.
//
// esbuild bundles the real ArgusDoChat (the conversation the Ask ARGUS bubble and
// ARGUS AI draw) with the real ArgusDoParts / ArgusDoCards; React draws it into
// jsdom; the SPARK/LUMEN client is a recorder that answers /argus/do and
// /argus/do/cards/:id as LUMEN's playbook does. The test types the ask, presses
// every button on every card and reads what was sent and what the screen says.
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; see the report):
//   C1 readPart drops the card part              -> "the card part is read" RED
//   C2 an answered card still offers its buttons -> "an answered card offers nothing again" RED
//   C3 the save tick is not sent                 -> "the words card" RED
//   C4 Measure it on the map opens no address    -> "the map card" RED
import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { readPart, readConversation, createArgusDoApi, DO_PATHS, KIND_ORDER, DEFAULT_MODES, KIND_LIMITS } from "../src/lib/argusDo.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const JOB = "f96d3d18-7c9e-4d65-a6f6-2e8d81184560";
const BILLY = "dddddddd-eeee-4fff-8000-111111111111";
const STAKE = "aaaaaaaa-0000-4000-8000-000000000002";
const SNOW = "aaaaaaaa-0000-4000-8000-000000000001";

/** The cards as LUMEN's playbook sends them (services/argus/doer/playbooks/proposal.js), mockup words. */
const CARDS = {
  pick: { id: `${JOB}.1`, job: "proposal", kind: "customer_pick", lead: "Making a proposal for Billy Joe: Snow removal, with Sidewalk staking added. Is this who you mean?", options: [{ id: BILLY, title: "Billy Joe Harmon", detail: "412 Pine Ridge Rd · customer since Jan 2025" }, { id: "x2", title: "Billy Joe's Diner", detail: "88 Main St · company" }], picked: null, someoneElse: "Someone else" },
  form: { id: `${JOB}.2`, job: "proposal", kind: "customer_form", lead: "I don't have a Billy Joe yet. Add them?", fields: [{ key: "name", label: "Name", value: "Billy Joe" }, { key: "contact", label: "Phone or email", value: "" }, { key: "address", label: "Service address", value: "" }], add: "Add Billy Joe", notNow: "Not now", problem: null },
  sizes: { id: `${JOB}.3`, job: "proposal", kind: "sizes", lead: "How big is it? (412 Pine Ridge Rd has no measurement yet.)", fields: [{ key: STAKE, label: "Sidewalk (ft)", value: "" }], use: "Use these", map: "Measure on the map instead", problem: null },
  map: { id: `${JOB}.4`, job: "proposal", kind: "map", lead: "412 Pine Ridge Rd has no measurement yet.", measure: "Measure it on the map", type: "Type the sizes", saved: "I saved it", map: { route: "/app/services/spark_sales_property_measure", contactId: BILLY, contactName: "Billy Joe Harmon", address: "412 Pine Ridge Rd" }, note: null },
  template: { id: `${JOB}.5`, job: "proposal", kind: "template", lead: "Template and look:", options: [{ id: "t1", title: "Snow season" }, { id: "t2", title: "Commercial" }, { id: "t3", title: "Simple quote" }], picked: "t1", theme: "Theme: your brand kit (colors, fonts, logo). Change either with one tap.", use: "Use this template" },
  words: { id: `${JOB}.6`, job: "proposal", kind: "words", items: [
    { offeringId: SNOW, name: "Snow removal", status: "standard", quote: "We clear your driveway and front walk after every snowfall of 2 inches or more, before 7 am on weekdays.", from: "standard", save: false, saveLabel: "Save as the standard text for Snow removal" },
    { offeringId: STAKE, name: "Sidewalk staking", status: "none", quote: null, from: null, save: false, saveLabel: "Save as the standard text for Sidewalk staking" },
  ], writeAi: "Write it with AI", writeOwn: "I'll write it", use: "Use these words", problem: null },
  written: { id: `${JOB}.7`, job: "proposal", kind: "words", items: [
    { offeringId: SNOW, name: "Snow removal", status: "standard", quote: "We clear your driveway.", from: "standard", save: false, saveLabel: "Save as the standard text for Snow removal" },
    { offeringId: STAKE, name: "Sidewalk staking", status: "written", quote: "Before the first snow we set reflective stakes along both edges of your walk.", from: "ai", save: true, saveLabel: "Save as the standard text for Sidewalk staking" },
  ], writeAi: "Write it with AI", writeOwn: "I'll write it", use: "Use these words", problem: null },
  draft: { id: `${JOB}.8`, job: "proposal", kind: "draft", lead: "Your draft is ready: Proposal PROP-00042 for Billy Joe Harmon.", lines: [{ label: "Snow removal (per visit)", amount: "$65.00" }, { label: "Sidewalk staking, 140 ft", amount: "$119.00" }], suggestion: { label: "Also add? Ice melt on walks, per visit", amount: "$18.00" }, totals: [{ label: "Total, per visit", amount: "$65.00" }, { label: "Total, one time", amount: "$119.00" }], review: "Review and send", open: { label: "Open in the proposal builder", href: "/app/services/oliver_quotes?edit=cccccccc-0000-4000-8000-000000000001" }, usage: "Saved as a draft in OLIVER → Proposals. Nothing is sent until you say yes. This used a very small part of your AI usage." },
};

describe("reading the cards (lib/argusDo.ts)", () => {
  test("the card part is read with every field the playbook sends; an unknown kind or a missing id is dropped", () => {
    const p = readPart({ type: "card", card: CARDS.draft });
    assert.equal(p.type, "card");
    assert.equal(p.card.kind, "draft");
    assert.deepEqual(p.card.lines, CARDS.draft.lines);
    assert.deepEqual(p.card.suggestion, CARDS.draft.suggestion);
    assert.deepEqual(p.card.open, CARDS.draft.open);
    assert.equal(p.card.words.review, "Review and send");
    assert.equal(readPart({ type: "card", card: { ...CARDS.draft, kind: "spaceship" } }), null);
    assert.equal(readPart({ type: "card", card: { ...CARDS.draft, id: "" } }), null);
    // A map route that is not a Portal path is never followed.
    assert.equal(readPart({ type: "card", card: { ...CARDS.map, map: { ...CARDS.map.map, route: "https://evil.example" } } }).card.map, null);
  });

  test("the conversation read back carries what each card was answered with; the card door is POST /argus/do/cards/:id { answer }", async () => {
    const c = readConversation({ data: { conversationId: "c1", turns: [], decisions: {}, cards: { [`${JOB}.1`.toUpperCase()]: "Billy Joe Harmon", bad: 3 } } });
    assert.deepEqual(c.cards, { [`${JOB}.1`]: "Billy Joe Harmon" });
    const sent = [];
    const api = createArgusDoApi({ get: async () => ({}), put: async () => ({}), post: async (p, b) => { sent.push([p, b]); return { data: { conversationId: "c1", turn: { parts: [] }, usage: {} } }; } });
    await api.answerCard(`${JOB}.1`, { pick: BILLY });
    assert.deepEqual(sent, [[`/api/v1/argus/do/cards/${encodeURIComponent(`${JOB}.1`)}`, { answer: { pick: BILLY } }]]);
    assert.equal(DO_PATHS.card("a b"), "/api/v1/argus/do/cards/a%20b");
  });

  test("What ARGUS may do lists Send proposals, asked first, with a money limit (LUMEN kinds.js send.proposal)", () => {
    assert.ok(KIND_ORDER.includes("send.proposal"));
    assert.equal(DEFAULT_MODES["send.proposal"], "ask");
    assert.equal(KIND_LIMITS["send.proposal"], "maxAmountCents");
  });
});

/* ── rendered and clicked ─────────────────────────────────────────────────── */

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

const STUBS = {
  "hooks/useSparkApi": "export function useSparkApi() { return globalThis.__SPARK; }",
  "hooks/useFlows": "const api = { ready: false }; export function useFlowsApi() { return api; }",
  "hooks/useCredits": "const api = { ready: false }; export function useCredits() { return api; }",
  "hooks/useTeam": "const api = { ready: false }; export function useArgusChatsApi() { return api; } export function useArgusDocumentsApi() { return api; }",
  "hooks/useProductAccess": "export function useProductAccess() { return { payload: null, isLockedOnRail: () => null }; }",
  "lib/tenantContext": "export function useEffectiveTenantId() { return 'biz-1'; }",
  "app/AppState": "export function useAppState() { return { active: null, activeTenantId: 'biz-1', ownedProducts: new Set() }; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter, useLocation } from "react-router-dom";
        import { ArgusDoChat } from "./src/components/argus/do/ArgusDoChat.tsx";
        import { useArgusDoApi, forgetArgusDoEnabled } from "./src/hooks/useArgusDo.ts";
        import { forgetDoStores } from "./src/lib/argusDoStore.ts";
        import { matchIntent } from "./src/components/argus/argusIntents.ts";
        import { searchJourneySteps } from "./src/journeys/index.ts";
        import { HELP_INDEX } from "./src/hooks/useFreeAnswers.ts";
        export { act, forgetArgusDoEnabled, forgetDoStores };
        function Where() { const l = useLocation(); return createElement("output", { "data-where": l.pathname + l.search, "data-state": JSON.stringify(l.state || null) }); }
        const free = { localDeps: { matchIntent, searchSteps: searchJourneySteps, help: { index: HELP_INDEX, features: null, flowNames: [] } }, sources: () => ({ lumenGet: () => Promise.reject(new Error("no")), flows: null, needsYou: async () => 0, usage: null, features: null, products: null, usagePlan: null }) };
        // Every Ask ARGUS is its own chat (the chats merge, 9 Nov 2026): the chat carries its doer conversation id.
        export const chat = { id: "chat-1", conversationId: null, onConversation: (id) => { chat.conversationId = id; } };
        function PageChat() { const api = useArgusDoApi(); return createElement(ArgusDoChat, { variant: "panel", businessId: "biz-1", chat, api, free }); }
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: ["/app/overview"] }, createElement(Where), createElement(PageChat))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "argus-do-cards-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

let calls;
function server(routes) {
  calls = [];
  const reply = (method, p, body) => {
    calls.push({ method, path: p, body });
    const a = routes[`${method} ${p}`];
    if (a === undefined) return Promise.reject(new Error(`SPARK API 404: no fake for ${method} ${p}`));
    if (a instanceof Error) return Promise.reject(a);
    return Promise.resolve(typeof a === "function" ? a(body) : a);
  };
  globalThis.__SPARK = { ready: true, get: (p) => reply("GET", p), post: (p, b) => reply("POST", p, b), put: (p, b) => reply("PUT", p, b) };
}
const turn = (parts) => ({ data: { conversationId: "conv-1", turn: { parts }, usage: { percentOfMonth: 14, costUsd: 0 } } });
const cardTurn = (c, text = null) => turn([...(text ? [{ type: "text", text }] : []), { type: "card", card: c }]);
const cardPath = (c) => `/api/v1/argus/do/cards/${encodeURIComponent(c.id)}`;
const BASE = { "GET /api/v1/argus/do/enabled": { data: { enabled: true } }, "GET /api/v1/argus/do/conversations/latest": { data: { conversationId: null, turns: [], decisions: {}, cards: {} } } };

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 10) => { for (let i = 0; i < n; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  assert.ok(el, "the field is on the screen");
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await ui.act(async () => { Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value); el.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(2); });
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const button = (el, words) => [...el.querySelectorAll("button, a")].find((b) => text(b) === words);
const lastCard = (host) => [...host.querySelectorAll("[data-do-card]")].pop();
const sentTo = (c) => calls.filter((x) => x.path === cardPath(c));

let m;
beforeEach(() => { ui.forgetArgusDoEnabled(); ui.forgetDoStores(); window.localStorage.clear(); ui.chat.conversationId = null; m?.unmount(); m = null; });

async function askBilly(routes) {
  server({ ...BASE, "POST /api/v1/argus/do": cardTurn(CARDS.pick), ...routes });
  m = ui.mount();
  await settle();
  await type(m.host.querySelector("[data-do-input]"), "New proposal for Billy Joe for snow removal, add sidewalk staking");
  await click(m.host.querySelector("[data-do-send]"));
  return m.host;
}

describe("the cards, rendered and clicked", () => {
  test("the pick list: the lead and each match with its address and since-date; a pick is sent and becomes the owner's words", async () => {
    const host = await askBilly({ [`POST ${cardPath(CARDS.pick)}`]: cardTurn(CARDS.sizes) });
    const c = lastCard(host);
    assert.equal(c.getAttribute("data-do-card"), "customer_pick");
    assert.match(text(c), /Making a proposal for Billy Joe: Snow removal, with Sidewalk staking added\. Is this who you mean\?/);
    assert.match(text(c), /Billy Joe Harmon 412 Pine Ridge Rd · customer since Jan 2025/);
    assert.match(text(c), /Billy Joe's Diner 88 Main St · company/);
    assert.ok(button(c, "Someone else"));
    assert.ok(!text(c).includes(BILLY), "an id is never on screen");
    await click(c.querySelector("[data-card-option]"));
    assert.deepEqual(sentTo(CARDS.pick)[0].body, { answer: { pick: BILLY } });
    assert.ok([...host.querySelectorAll("[data-do-you]")].some((y) => /Billy Joe Harmon/.test(text(y))), "the pick is the owner's turn");
    assert.equal(lastCard(host).getAttribute("data-do-card"), "sizes");
  });

  test("an answered card offers nothing again (here, and read back from the server)", async () => {
    const host = await askBilly({ [`POST ${cardPath(CARDS.pick)}`]: cardTurn(CARDS.sizes) });
    const pick = host.querySelector("[data-do-card='customer_pick']");
    await click(pick.querySelector("[data-card-option]"));
    assert.ok([...pick.querySelectorAll("button")].every((b) => b.disabled));
    await click(pick.querySelector("[data-card-someone-else]"));
    assert.equal(sentTo(CARDS.pick).length, 1, "answered once");

    m.unmount(); m = null; ui.forgetDoStores(); window.localStorage.clear();
    ui.chat.conversationId = "conv-1"; // the chat keeps its own conversation (no "latest" since the chats merge)
    server({ ...BASE, "GET /api/v1/argus/do/conversations/conv-1": { data: { conversationId: "conv-1", turns: [{ from: "you", text: "New proposal..." }, { from: "argus", parts: [{ type: "card", card: CARDS.pick }] }, { from: "you", text: "Billy Joe Harmon" }], decisions: {}, cards: { [CARDS.pick.id]: "Billy Joe Harmon" } } } });
    m = ui.mount();
    await settle();
    const again = m.host.querySelector("[data-do-card='customer_pick']");
    assert.ok(again, "the card is in the conversation read back");
    assert.ok([...again.querySelectorAll("button")].every((b) => b.disabled), "the decision shows: nothing to press");
  });

  test("the add form: the three questions, Add sends them; Not now says so; the server's problem is shown", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn({ ...CARDS.form, problem: "Give a phone number or an email, so the customer can be reached." }), [`POST ${cardPath(CARDS.form)}`]: cardTurn(CARDS.sizes, "Added Billy Joe Harmon to your customers, with 412 Pine Ridge Rd as the service address.") });
    const c = lastCard(host);
    assert.match(text(c), /I don't have a Billy Joe yet\. Add them\?/);
    assert.deepEqual([...c.querySelectorAll("label")].map((l) => text(l)), ["Name", "Phone or email", "Service address"]);
    assert.equal(c.querySelector("[data-card-problem]").getAttribute("role"), "alert");
    await type(c.querySelector("[data-card-field='name']"), "Billy Joe Harmon");
    await type(c.querySelector("[data-card-field='contact']"), "(555) 214-0193");
    await type(c.querySelector("[data-card-field='address']"), "412 Pine Ridge Rd");
    await click(button(c, "Add Billy Joe"));
    assert.deepEqual(sentTo(CARDS.form)[0].body, { answer: { name: "Billy Joe Harmon", contact: "(555) 214-0193", address: "412 Pine Ridge Rd" } });
    assert.match(text(host), /Added Billy Joe Harmon to your customers/);
  });

  test("the sizes card: only the sizes asked, Use these sends them; Measure on the map instead is an answer", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.sizes), [`POST ${cardPath(CARDS.sizes)}`]: cardTurn(CARDS.template) });
    const c = lastCard(host);
    assert.match(text(c), /How big is it\? \(412 Pine Ridge Rd has no measurement yet\.\)/);
    assert.equal(c.querySelectorAll("input").length, 1);
    await type(c.querySelector(`[data-card-field='${STAKE}']`), "140");
    await click(button(c, "Use these"));
    assert.deepEqual(sentTo(CARDS.sizes)[0].body, { answer: { sizes: { [STAKE]: "140" } } });
    assert.equal(lastCard(host).getAttribute("data-do-card"), "template");
  });

  test("the map card: Measure it on the map opens Property Maps on the customer's address; I saved it is the answer", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.map), [`POST ${cardPath(CARDS.map)}`]: cardTurn(CARDS.template, "Measured on Property Maps: Driveway 1,850 sq ft · Front walk 140 ft. Kept with Billy Joe Harmon for next season.") });
    const c = lastCard(host);
    await click(button(c, "Measure it on the map"));
    const where = host.querySelector("[data-where]");
    assert.equal(where.getAttribute("data-where"), "/app/services/spark_sales_property_measure?map=new");
    assert.deepEqual(JSON.parse(where.getAttribute("data-state")), { preset: { contact: { contactId: BILLY, name: "Billy Joe Harmon" }, address: "412 Pine Ridge Rd" } });
    assert.equal(sentTo(CARDS.map).length, 0, "opening the map answers nothing");
    await click(button(c, "I saved it"));
    assert.deepEqual(sentTo(CARDS.map)[0].body, { answer: { saved: true } });
    assert.match(text(host), /Measured on Property Maps: Driveway 1,850 sq ft · Front walk 140 ft\./);
  });

  test("the template strip: the default picked, the brand kit line; another pick is the one sent", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.template), [`POST ${cardPath(CARDS.template)}`]: cardTurn(CARDS.words) });
    const c = lastCard(host);
    assert.match(text(c), /Template and look:/);
    assert.equal(c.querySelector("[aria-checked='true']").textContent, "Snow season");
    assert.match(text(c), /Theme: your brand kit \(colors, fonts, logo\)\. Change either with one tap\./);
    await click(button(c, "Commercial"));
    await click(button(c, "Use this template"));
    assert.deepEqual(sentTo(CARDS.template)[0].body, { answer: { templateId: "t2" } });
  });

  test("the words card: your standard text, Write it with AI, the save tick (sent as ticked or not), I'll write it", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.words), [`POST ${cardPath(CARDS.words)}`]: cardTurn(CARDS.written), [`POST ${cardPath(CARDS.written)}`]: cardTurn(CARDS.draft) });
    let c = lastCard(host);
    assert.match(text(c), /Snow removal : your standard text/);
    assert.match(text(c), /We clear your driveway and front walk after every snowfall/);
    assert.match(text(c), /Sidewalk staking : no standard text yet\./);
    await click(button(c, "Write it with AI"));
    assert.deepEqual(sentTo(CARDS.words)[0].body, { answer: { write: STAKE, by: "ai" } });
    c = lastCard(host);
    const tick = c.querySelector(`[data-card-save='${STAKE}']`);
    assert.equal(tick.checked, true, "Save as the standard text is ticked");
    assert.match(text(tick.closest("label")), /Save as the standard text for Sidewalk staking/);
    await click(tick);
    await click(button(c, "Use these words"));
    assert.deepEqual(sentTo(CARDS.written)[0].body, { answer: { use: true, save: { [STAKE]: false } } });

    m.unmount(); m = null; ui.forgetDoStores();
    const h2 = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.words), [`POST ${cardPath(CARDS.words)}`]: cardTurn(CARDS.written) });
    const w = lastCard(h2);
    await click(button(w, "I'll write it"));
    await type(w.querySelector("[data-card-own-field='intro']"), "We stake your walk before the first snow.");
    await click(button(w, "Use my words"));
    assert.deepEqual(sentTo(CARDS.words)[0].body, { answer: { write: STAKE, by: "owner", text: { intro: "We stake your walk before the first snow.", included: "", terms: "" } } });
  });

  test("the draft card: the lines, Also add? (sent only when ticked), the totals, Review and send, Open in the proposal builder, the usage line", async () => {
    const after = { ...CARDS.draft, id: `${JOB}.9`, suggestion: null };
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.draft), [`POST ${cardPath(CARDS.draft)}`]: cardTurn(after), [`POST ${cardPath(after)}`]: turn([{ type: "permission", request: { id: "req-9", kind: "send.proposal", tool: "proposal.send", title: "Send proposal PROP-00042 to Billy Joe Harmon", bullets: ["To billy@example.com"], previews: [], usageText: "Sending uses none of your AI usage.", undoText: "This can't be undone once it is sent.", alwaysLabel: null, limit: null } }]) });
    let c = lastCard(host);
    assert.match(text(c), /Your draft is ready: Proposal PROP-00042 for Billy Joe Harmon\./);
    assert.match(text(c), /Snow removal \(per visit\) \$65\.00 Sidewalk staking, 140 ft \$119\.00 Also add\? Ice melt on walks, per visit \$18\.00 Total, per visit \$65\.00 Total, one time \$119\.00/);
    assert.equal(c.querySelector("[data-card-open]").getAttribute("href"), "/app/services/oliver_quotes?edit=cccccccc-0000-4000-8000-000000000001");
    assert.equal(text(c.querySelector("[data-card-usage]")), "Saved as a draft in OLIVER → Proposals. Nothing is sent until you say yes. This used a very small part of your AI usage.");
    assert.ok(!/credit/i.test(text(host)), "never the word credits");
    assert.equal(sentTo(CARDS.draft).length, 0, "nothing until a tick");
    await click(c.querySelector("[data-card-add-on]"));
    assert.deepEqual(sentTo(CARDS.draft)[0].body, { answer: { addOn: true } });
    c = lastCard(host);
    assert.equal(c.querySelector("[data-card-suggestion]"), null);
    await click(button(c, "Review and send"));
    assert.deepEqual(sentTo(after)[0].body, { answer: { review: true } });
    const allow = host.querySelector("[data-do-permission='req-9']");
    assert.ok(allow, "Review and send shows the allow card, like every send");
    assert.match(text(allow), /Send proposal PROP-00042 to Billy Joe Harmon/);
  });

  test("phone width first: every card fills the width and its buttons wrap", async () => {
    const host = await askBilly({ "POST /api/v1/argus/do": cardTurn(CARDS.draft) });
    const c = lastCard(host);
    assert.match(c.className, /\bw-full\b/);
    assert.ok([...c.querySelectorAll("div")].some((d) => /\bflex-wrap\b/.test(d.className)));
  });
});

describe("the two doors the cards open", () => {
  const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  test("Open in the proposal builder: Quotes & Proposals opens the builder on ?edit=<proposal id> (read once, then cleared)", () => {
    const src = read("src/pages/oliver/OliverQuotesProposalsPage.tsx");
    assert.match(src, /const id = linkParams\.get\("edit"\);/);
    assert.match(src, /setEditProposalId\(id\);/);
    assert.match(src, /next\.delete\("edit"\);/);
  });
  test("Measure it on the map: Property Maps starts on the address the card hands over", () => {
    assert.match(read("src/lib/propertyMeasure/propertyMaps.ts"), /address\?: string \| null;/);
    assert.match(read("src/components/propertyMeasure/PropertyMapEditor.tsx"), /startAddress: preset\.address \?\? null,/);
  });
});
