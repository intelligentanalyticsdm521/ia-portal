// test/argus-runs-it-chats.test.mjs - "Every Ask ARGUS is a new chat" and the
// phone chat list (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS sections 2 and 5,
// approved mockup MOCKUP_ARGUS_RUNS_IT_2026-11-09 "Every Ask ARGUS is a new
// chat" and "Phone, tablet and computer").
//
// esbuild bundles the real Ask ARGUS bubble (AskArgusPanel) and the real ARGUS >
// AI Projects and Chat page (AskArgusPage); React draws them into jsdom side by
// side, as a person has them on one screen. The servers are faked: the chats
// document (platform-api /me/argus/chats) is an in-memory copy, and LUMEN's
// /argus/do* answers as its contract says. Nothing reads a real server, .env or
// database.
//
//   A  pure: the title cut at a word, the list line, the session (current chat,
//      draft id, claim), the merge keeps a doer conversation id, the old shared
//      conversation becomes one chat once and never comes back once deleted
//   B  bubble -> list: a question with no chat open starts a NEW chat named from
//      the ask, listed with "Started in Ask ARGUS · just now"; the open chat wears
//      the chip; a page chat says "AI Projects and Chat"; saved to the server
//   C  the same chat: open one on the page, the bubble shows it, and the reverse;
//      + New chat starts another; a reload reopens the chat you were last in
//   D  ARGUS does it on: each chat its own conversation (no conversationId on a new
//      chat's first question, the id kept on the chat, sent with the next); the
//      old shared conversation is one chat, "Ask ARGUS history"
//   E  phone: the list first, a tap opens the chat full width with Back to chats
//      top left, Back returns; a tablet keeps the list beside the chat
//
// Mutation-checked by hand (9 Nov 2026, the report lists each): the hiding filter
// put back in chatsIn turns B red; setDoConversation made a no-op turns D red; the
// phone toggle forced side by side turns E red; the current chat not written to
// this browser turns C3 red.
import { test, describe, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

import {
  chatTitleFrom, chatListLine, chatWhenWords, chatsIn, newChat, addMessage, mergeStates, deleteChat, setDoConversation, touchChat, isDoChat,
  EMPTY_STATE, STARTED_IN_ASK_ARGUS, SHARED_HISTORY_TITLE,
} from "../src/lib/askArgus.ts";
import { createChatSession, currentKey } from "../src/lib/askArgusSession.ts";
import { withSharedHistory, historyChatId } from "../src/lib/argusDoChats.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };

describe("A. the rules, pure", () => {
  test("A1 a chat is named from its ask: short, cut at a word boundary", () => {
    assert.equal(chatTitleFrom(null, "Overdue invoices this week"), "Overdue invoices this week");
    const t = chatTitleFrom(null, "New proposal for Billy Joe for snow removal, add sidewalk staking");
    assert.equal(t, "New proposal for Billy Joe for snow removal…");
    assert.ok(t.length <= 48);
    assert.equal(chatTitleFrom(null, "  "), "New chat");
  });
  test("A2 the list line: where it started and when (just now, today, yesterday, Nov 6)", () => {
    const now = new Date(2026, 10, 9, 15, 0);
    const at = (d) => d.toISOString();
    // 11 Nov 2026: both are Ask IDA (the approved mockup); the line says which size it started in.
    assert.equal(chatListLine({ via: "bubble", updated_at: at(new Date(2026, 10, 9, 14, 59, 30)) }, now), "Started in the Ask IDA bubble · just now");
    assert.equal(chatListLine({ via: "bubble", updated_at: at(new Date(2026, 10, 8, 9, 0)) }, now), "Started in the Ask IDA bubble · yesterday");
    assert.equal(chatListLine({ updated_at: at(new Date(2026, 10, 6, 9, 0)) }, now), "Started on Ask IDA's full page · Nov 6");
    assert.equal(chatWhenWords(at(new Date(2026, 10, 9, 8, 0)), now), "today");
    assert.equal(chatWhenWords(at(new Date(2025, 10, 4, 8, 0)), now), "Nov 4, 2025");
    assert.equal(chatWhenWords("not a date", now), "");
  });
  test("A3 every chat is listed, wherever it started", () => {
    let s = newChat(EMPTY_STATE, { id: "page", now: "2026-11-09T10:00:00Z" });
    s = newChat(s, { id: "bub", now: "2026-11-09T10:01:00Z", via: "bubble" });
    assert.deepEqual(chatsIn(s, null).map((c) => c.id), ["bub", "page"]);
  });
  test("A4 a doer chat: made with doer, named from its ask, its conversation id kept (and never lost in a merge)", () => {
    let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-11-09T10:00:00Z", via: "bubble", doer: true, title: "Chase my late invoices" });
    assert.equal(isDoChat(s.chats[0]), true);
    assert.equal(s.chats[0].do_conversation_id, null);
    assert.equal(s.chats[0].title, "Chase my late invoices");
    const withId = setDoConversation(s, "c1", "conv-1", "2026-11-09T10:00:05Z");
    assert.equal(withId.chats[0].do_conversation_id, "conv-1");
    assert.equal(setDoConversation(withId, "c1", "conv-1"), withId, "the same id changes nothing");
    // Another copy touched later, before it heard the id: the merge keeps the id.
    const other = touchChat(s, "c1", "2026-11-09T10:00:09Z");
    assert.equal(mergeStates(other, withId).chats[0].do_conversation_id, "conv-1");
    assert.equal(mergeStates(withId, other).chats[0].do_conversation_id, "conv-1");
    // A doer chat made empty in a project is named by its first question.
    const named = touchChat(newChat(EMPTY_STATE, { id: "p1", now: "n", doer: true }), "p1", "n2", "Spring cleanup email");
    assert.equal(named.chats[0].title, "Spring cleanup email");
    assert.equal(isDoChat(addMessage(newChat(EMPTY_STATE, { id: "x", now: "n" }), "x", { id: "m", at: "t", from: "you", text: "hi" }).chats[0]), false);
  });
  test("A5 the session: the chat you were last in is kept in this browser; + New chat is an empty chat with a fresh id; the first question claims it", async () => {
    const storage = mem();
    let n = 0;
    const cache = { read: () => ({ state: EMPTY_STATE, imported: true, pending: false }), write: () => true };
    const s = createChatSession({ businessId: "biz-1", cache, storage, makeId: () => `chat_${(n += 1)}` });
    s.start({ ready: false });
    assert.equal(s.get().loaded, true, "no store to ask: kept here");
    assert.equal(s.get().currentId, null);
    const draft = s.get().draftId;
    const id = s.claimDraft((st, nid) => newChat(st, { id: nid, now: "2026-11-09T10:00:00Z", via: "bubble" }));
    assert.equal(id, draft);
    assert.equal(s.get().currentId, draft);
    assert.notEqual(s.get().draftId, draft, "the next new chat gets another id");
    assert.equal(storage.getItem(currentKey("biz-1")), draft);
    s.newDraft();
    assert.equal(s.get().currentId, null);
    assert.equal(storage.getItem(currentKey("biz-1")), "");
    s.setCurrent(draft);
    const again = createChatSession({ businessId: "biz-1", cache, storage });
    assert.equal(again.get().currentId, draft, "a reload reopens it");
  });
  test("A6 the session reads the server first, keeps what was said before it answered, and drops a current chat the server does not have", async () => {
    const storage = mem();
    storage.setItem(currentKey("biz-1"), "gone");
    const server = { chats: [{ id: "s1", title: "From the phone", project_id: null, context: null, messages: [], created_at: "2026-11-09T09:00:00Z", updated_at: "2026-11-09T09:00:00Z", via: "bubble" }], projects: [] };
    const saved = [];
    const api = { ready: true, load: async () => ({ data: { state: server, version: 3 } }), save: async (st, v) => { saved.push({ st, v }); return { data: { version: v + 1 } }; } };
    const cache = { read: () => ({ state: EMPTY_STATE, imported: true, pending: false }), write: () => true };
    const timers = { set: (fn) => { timers.fn = fn; return 1; }, clear: () => {} };
    const s = createChatSession({ businessId: "biz-1", cache, storage, timers });
    s.update((st) => newChat(st, { id: "early", now: "2026-11-09T10:00:00Z", via: "bubble" }));
    s.start(api);
    await s.whenLoaded();
    assert.deepEqual(s.get().state.chats.map((c) => c.id).sort(), ["early", "s1"]);
    assert.equal(s.get().currentId, null);
    timers.fn();
    await s.flushNow();
    assert.equal(saved.at(-1).v, 3, "saved against the version it read");
    assert.deepEqual(saved.at(-1).st.chats.map((c) => c.id).sort(), ["early", "s1"]);
  });
  test("A7 the old shared conversation becomes one chat once; a second device adds the same one; a deleted one never comes back", () => {
    const conv = { conversationId: "conv-old", firstAt: "2026-11-06T15:00:00Z", lastAt: "2026-11-07T09:00:00Z" };
    const s = withSharedHistory(EMPTY_STATE, conv, "2026-11-09T10:00:00Z");
    const c = s.chats[0];
    assert.deepEqual([c.id, c.title, c.via, c.do_conversation_id, c.updated_at], [historyChatId("conv-old"), SHARED_HISTORY_TITLE, "bubble", "conv-old", "2026-11-07T09:00:00Z"]);
    assert.equal(withSharedHistory(s, conv, "x"), s, "once");
    assert.equal(withSharedHistory(deleteChat(s, c.id), conv, "x").chats.length, 0, "deleted stays deleted");
  });
});

// ── the screens ─────────────────────────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "getComputedStyle", "CustomEvent"]) {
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
const setWidth = (w) => { Object.defineProperty(dom.window, "innerWidth", { value: w, configurable: true }); Object.defineProperty(dom.window, "innerHeight", { value: 844, configurable: true }); };

const STUBS = {
  "hooks/useSparkApi": "export function useSparkApi() { return globalThis.__SPARK; }",
  "hooks/useFlows": "const api = { ready: false }; export function useFlowsApi() { return api; }",
  "hooks/useCredits": "const api = { ready: false }; export function useCredits() { return api; }",
  "hooks/useTeam": "const none = { ready: false }; export function useArgusChatsApi() { return globalThis.__CHATS || none; } export function useArgusDocumentsApi() { return none; }",
  // Ask IDA v2 (16 Nov 2026): Needs you reads four products; the page's list is faked here (test/ask-ida-v2.test.mjs draws it).
  "hooks/useIdaNeedsYou": "export function useIdaNeedsYou() { return globalThis.__NEEDS || { state: { items: [], counts: { all: 0, chat: 0, agent: 0, workflow: 0 }, loading: false, loaded: true, failures: [], said: {}, busy: null, readAt: 0 }, refresh() {}, answer() {}, decideApproval() {}, decideRun() {}, decideHeld() {} }; }",
  "hooks/useAgentKnowledge": "const api = { ready: false }; export function useAgentKnowledge() { return api; }",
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
        import { MemoryRouter } from "react-router-dom";
        import { AskArgusPanel } from "./src/components/argus/AskArgusPanel.tsx";
        import { AskArgusPage } from "./src/pages/argus/AskArgusPage.tsx";
        import { forgetArgusDoEnabled } from "./src/hooks/useArgusDo.ts";
        import { forgetDoStores } from "./src/lib/argusDoStore.ts";
        import { forgetChatSessions } from "./src/lib/askArgusSession.ts";
        import { forgetImports } from "./src/lib/argusDoChats.ts";
        export { act, forgetArgusDoEnabled, forgetDoStores, forgetChatSessions, forgetImports };
        const NO_NEEDS = { state: { items: [], counts: { all: 0, chat: 0, agent: 0, workflow: 0 }, loading: false, loaded: true, failures: [], said: {}, busy: null, readAt: 0 }, refresh() {}, answer() {}, decideApproval() {}, decideRun() {}, decideHeld() {} };
        export function mount(props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          const kids = [];
          if (props.bubble !== false) kids.push(createElement("div", { key: "b", "data-side": "bubble" }, createElement(AskArgusPanel, { size: "panel", onSize: () => {}, onFullPage: () => {}, needs: globalThis.__NEEDS || NO_NEEDS })));
          if (props.page !== false) kids.push(createElement("div", { key: "p", "data-side": "page" }, createElement(AskArgusPage)));
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [props.at || "/app/services/argus_chat?view=chats"] }, ...kids)); });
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "argus-runs-it-chats-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

// ── the servers, faked ──────────────────────────────────────────────────────
let calls;
let routes;
function lumen(r) {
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
let chatsServer;
function chatsDoc(initial = { chats: [], projects: [] }) {
  chatsServer = { doc: JSON.parse(JSON.stringify(initial)), version: initial.chats.length ? 1 : 0, saves: 0 };
  globalThis.__CHATS = {
    ready: true,
    load: async () => ({ data: { state: chatsServer.doc, version: chatsServer.version } }),
    save: async (state, version) => {
      chatsServer.saves += 1;
      chatsServer.doc = JSON.parse(JSON.stringify(state));
      chatsServer.version = version + 1;
      return { data: { version: chatsServer.version } };
    },
  };
}
const ON = { "GET /api/v1/argus/do/enabled": { data: { enabled: true } } };
const OFF = { "GET /api/v1/argus/do/enabled": { data: { enabled: false } } };
const turn = (text, conversationId) => ({ data: { conversationId, turn: { parts: [{ type: "text", text }] }, usage: { percentOfMonth: 1, costUsd: 0.01 } } });
const doAsks = () => calls.filter((c) => c.method === "POST" && c.path === "/api/v1/argus/do");

// ── a person's hands ────────────────────────────────────────────────────────
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 12) => { for (let i = 0; i < n; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await ui.act(async () => { Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value); el.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(2); });
}
async function choose(el, value) {
  assert.ok(el, "the dropdown is on the screen");
  await ui.act(async () => { Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set.call(el, value); el.dispatchEvent(new window.Event("change", { bubbles: true })); await ticks(); });
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const side = (h, which) => h.querySelector(`[data-side="${which}"]`);
const rows = (h) => [...side(h, "page").querySelectorAll("[data-chat-row]")];
const rowWords = (h) => rows(h).map((r) => text(r));
async function askBubble(h, words) {
  const b = side(h, "bubble");
  const box = b.querySelector("[data-do-input]") || b.querySelector('textarea[aria-label="Message Ask IDA"]');
  await type(box, words);
  await click(b.querySelector("[data-do-send]") || b.querySelector('button[aria-label="Send"]'));
}
async function askPage(h, words) {
  const p = side(h, "page");
  const box = p.querySelector("[data-do-input]") || p.querySelector('textarea[aria-label="Message IDA"]');
  await type(box, words);
  await click(p.querySelector("[data-do-send]") || p.querySelector('[data-tour="argus-send"]'));
}

let m;
beforeEach(() => {
  ui.forgetArgusDoEnabled();
  ui.forgetDoStores();
  ui.forgetChatSessions();
  ui.forgetImports();
  window.localStorage.clear();
  window.sessionStorage.clear();
  setWidth(1280);
  m?.unmount();
  m = null;
});

// 11 Nov 2026 (approved Ask IDA mockup, walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html): the chat beside the
// page is the docked side panel (state B, it has + New chat and the lists), the page is Ask IDA's full
// page (state C). The lists name each chat and when it was last used ("now", "today", "Mon").
describe("B. a question in the bubble starts a new chat, listed on the full page", () => {
  test("B1 no chat open: the ask starts a NEW chat named from it; the full page lists it, open; it is saved as started in the bubble", async () => {
    lumen(OFF);
    chatsDoc({ chats: [{ id: "old", title: "Why did bookings drop?", project_id: null, context: null, messages: [{ id: "m1", from: "you", text: "Why did bookings drop?", at: "2026-11-04T10:00:00Z" }], created_at: "2026-11-04T10:00:00Z", updated_at: "2026-11-04T10:00:00Z" }], projects: [] });
    m = ui.mount();
    await settle();
    // The page opened the newest chat, so the panel shows it too: + New chat for a new question.
    await click(side(m.host, "bubble").querySelector("[data-ask-argus-new]"));
    await askBubble(m.host, "Where is my call list?");
    const words = rowWords(m.host);
    assert.equal(words.length, 2, "the bubble's chat is in the list");
    assert.equal(words[0], "Where is my call list? now");
    assert.match(words[1], /^Why did bookings drop\? /);
    assert.equal(rows(m.host)[0].getAttribute("data-chat-started"), "ask-argus");
    assert.equal(rows(m.host)[0].getAttribute("title"), "Started in the Ask IDA bubble · just now", "where it started, on the row's tip");
    assert.equal(rows(m.host)[0].getAttribute("aria-current"), "true", "the page shows the chat the bubble is in");
    const head = side(m.host, "page").querySelector("[data-chat-head]");
    assert.match(text(head), /^Where is my call list\?/);
    assert.equal(side(m.host, "bubble").querySelector('[data-ida-lists="recent"] [data-chat-row][aria-current]').getAttribute("data-chat-row"), rows(m.host)[0].getAttribute("data-chat-row"), "the panel marks the same chat");
    await ui.act(async () => { await new Promise((r) => setTimeout(r, 1200)); await ticks(); });
    const saved = chatsServer.doc.chats.find((c) => c.title === "Where is my call list?");
    assert.ok(saved, "saved to the server: a phone and a computer read the same list");
    assert.equal(saved.via, "bubble");
  });
  test("B2 the open chat's head has no Started chip (the mockup's head: the orb, the title, its project, Panel); the old hiding rule is gone", async () => {
    lumen(OFF);
    chatsDoc({ chats: [{ id: "p1", title: "Spring cleanup email", project_id: null, context: null, messages: [{ id: "m", from: "you", text: "x", at: "2026-11-06T10:00:00Z" }], created_at: "2026-11-06T10:00:00Z", updated_at: "2026-11-06T10:00:00Z" }], projects: [] });
    m = ui.mount();
    await settle();
    assert.equal(side(m.host, "page").querySelector("[data-chat-started-chip]"), null);
    assert.ok(side(m.host, "page").querySelector('[data-chat-head] [data-ida-size="panel"]'), "Panel in the head");
    assert.doesNotMatch(read("src/lib/askArgus.ts"), /!isBubbleChat\(c\)/);
  });
});

describe("C. the bubble and the page show the same chat", () => {
  const two = { chats: [
    { id: "a", title: "Overdue invoices this week", project_id: null, context: null, messages: [{ id: "ma", from: "you", text: "Overdue invoices this week", at: "2026-11-08T10:00:00Z" }], created_at: "2026-11-08T10:00:00Z", updated_at: "2026-11-08T10:00:00Z", via: "bubble" },
    { id: "b", title: "Spring cleanup email", project_id: null, context: null, messages: [{ id: "mb", from: "you", text: "Spring cleanup email", at: "2026-11-06T10:00:00Z" }], created_at: "2026-11-06T10:00:00Z", updated_at: "2026-11-06T10:00:00Z" },
  ], projects: [] };
  const panelOpen = (h) => side(h, "bubble").querySelector('[data-ida-lists="recent"] [data-chat-row][aria-current]')?.getAttribute("data-chat-row") || null;
  test("C1 open a chat on the page: the panel shows it; a question in the panel goes into that chat", async () => {
    lumen(OFF);
    chatsDoc(two);
    m = ui.mount();
    await settle();
    await click(side(m.host, "page").querySelector('[data-chat-row="b"]'));
    assert.equal(panelOpen(m.host), "b");
    assert.match(text(side(m.host, "bubble")), /Spring cleanup email/);
    await askBubble(m.host, "how do I export my contacts");
    assert.equal(rows(m.host).length, 2, "no new chat: it went into the open one");
    assert.match(text(side(m.host, "page").querySelector('[aria-label="Chat"]')), /how do I export my contacts/, "the page shows what was asked in the panel");
  });
  test("C2 + New chat in the panel: an empty chat; the next question starts another chat", async () => {
    lumen(OFF);
    chatsDoc(two);
    m = ui.mount();
    await settle();
    await click(side(m.host, "bubble").querySelector("[data-ask-argus-new]"));
    assert.equal(side(m.host, "page").querySelector("[data-chat-row][aria-current]"), null, "the page shows the new, empty chat too");
    await askBubble(m.host, "What did we invoice this month?");
    assert.equal(rows(m.host).length, 3);
  });
  test("C3 a reload reopens the chat you were last in", async () => {
    lumen(OFF);
    chatsDoc(two);
    m = ui.mount();
    await settle();
    await click(side(m.host, "page").querySelector('[data-chat-row="b"]'));
    m.unmount();
    ui.forgetChatSessions();
    m = ui.mount({ page: false });
    await settle();
    assert.equal(panelOpen(m.host), "b");
  });
  test("C4 Chats in the panel lists every chat; Projects lists the folders; a chat opened there opens on the page", async () => {
    lumen(OFF);
    chatsDoc({ ...two, projects: [{ id: "proj-1", name: "Winter snow routes", instructions: "", pinned: [], created_at: "2026-11-01T10:00:00Z", updated_at: "2026-11-01T10:00:00Z" }] });
    m = ui.mount();
    await settle();
    const b = side(m.host, "bubble");
    await click(b.querySelector('[data-ida-list="chats"]'));
    assert.deepEqual([...b.querySelectorAll('[data-ida-lists="chats"] [data-chat-row]')].map((r) => r.getAttribute("data-chat-row")), ["a", "b"], "newest first");
    await click(b.querySelector('[data-ida-lists="chats"] [data-chat-row="b"]'));
    assert.equal(side(m.host, "page").querySelector("[data-chat-row][aria-current]").getAttribute("data-chat-row"), "b");
    await click(b.querySelector('[data-ida-list="projects"]'));
    assert.equal(text(b.querySelector('[data-ida-lists="projects"] [data-project-row="proj-1"]')), "Winter snow routes 0 chats");
    await click(b.querySelector('[data-ida-lists="projects"] [data-project-row="proj-1"]'));
    await click(b.querySelector('[data-project-new-chat="proj-1"]'));
    await askBubble(m.host, "Which routes are full?");
    await ui.act(async () => { await new Promise((r) => setTimeout(r, 1200)); await ticks(); });
    assert.equal(chatsServer.doc.chats.find((c) => c.title === "Which routes are full?")?.project_id, "proj-1", "a chat started from a project lives in it");
    // The full page's left column: the project, its chats, then the others.
    assert.ok(side(m.host, "page").querySelector('[data-project="proj-1"]'));
  });
});

describe("D. IDA does it: each chat its own conversation", () => {
  test("D1 a new chat's first question starts its own conversation, kept on the chat; New chat starts another; going back sends the first one's id", async () => {
    let n = 0;
    lumen({ ...ON, "GET /api/v1/argus/do/conversations/latest": { data: { conversationId: null, turns: [] } }, "POST /api/v1/argus/do": (b) => turn(`answer ${b.message}`, b.conversationId || `conv-${(n += 1)}`) });
    chatsDoc();
    m = ui.mount();
    await settle();
    await askBubble(m.host, "Chase my late invoices");
    assert.equal(doAsks()[0].body.conversationId, undefined, "a new chat never joins another chat's conversation");
    await click(side(m.host, "bubble").querySelector("[data-ask-argus-new]"));
    await askBubble(m.host, "Email the quiet customers");
    assert.equal(doAsks()[1].body.conversationId, undefined);
    assert.deepEqual(rowWords(m.host).map((w) => w.replace(/ now$/, "")), ["Email the quiet customers", "Chase my late invoices"]);
    const first = rows(m.host)[1];
    await click(first);
    await askPage(m.host, "and the ones from last month");
    assert.equal(doAsks()[2].body.conversationId, "conv-1", "the first chat's own conversation");
    assert.match(text(side(m.host, "bubble")), /answer and the ones from last month/, "the panel shows the chat open on the page");
    await ui.act(async () => { await new Promise((r) => setTimeout(r, 1200)); await ticks(); });
    assert.deepEqual(chatsServer.doc.chats.map((c) => [c.title, c.do_conversation_id]).sort(), [["Chase my late invoices", "conv-1"], ["Email the quiet customers", "conv-2"]]);
  });
  test("D2 the old shared conversation is one chat, Ask IDA history, started in the bubble, with its turns; it is added once", async () => {
    window.localStorage.setItem("iadm.argusDo.conversation.biz-1", "conv-old");
    lumen({ ...ON, "GET /api/v1/argus/do/conversations/conv-old": { data: { conversationId: "conv-old", turns: [{ id: "t1", from: "you", text: "What are my projected sales next quarter?", parts: null, at: "2026-11-06T15:00:00Z" }, { id: "t2", from: "argus", text: null, parts: [{ type: "text", text: "About $41,000." }], at: "2026-11-06T15:00:05Z" }] } } });
    chatsDoc();
    m = ui.mount();
    await settle();
    await settle();
    const r = rows(m.host);
    assert.equal(r.length, 1);
    assert.match(text(r[0]), /^Ask IDA history /);
    assert.match(r[0].getAttribute("title"), /^Started in the Ask IDA bubble · /);
    await click(r[0]);
    assert.match(text(side(m.host, "page")), /projected sales next quarter/);
    assert.match(text(side(m.host, "page")), /About \$41,000\./);
    assert.equal(window.localStorage.getItem("iadm.argusDo.conversation.biz-1"), null, "the old shared id is gone from this browser");
    const reads = calls.filter((c) => c.path === "/api/v1/argus/do/conversations/conv-old").length;
    m.unmount();
    ui.forgetChatSessions();
    m = ui.mount();
    await settle();
    assert.equal(rows(m.host).length, 1, "added once");
    assert.equal(calls.filter((c) => c.path.startsWith("/api/v1/argus/do/conversations/latest")).length, 0, "not asked again");
    assert.ok(reads >= 1);
  });
  test("D3 the shared-conversation words and the Start over button are gone", () => {
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.doesNotMatch(page, /The same conversation as the Ask ARGUS bubble/);
    assert.doesNotMatch(page, /Start over/);
    assert.doesNotMatch(read("src/lib/argusDoStore.ts"), /reset: \(\) =>|writeConversationId|"latest"/);
  });
});

describe("E. the full page: three columns on a wide screen, stacked in one column under 1000 wide", () => {
  const two = { chats: [
    { id: "a", title: "Overdue invoices this week", project_id: null, context: null, messages: [{ id: "ma", from: "you", text: "Overdue invoices this week", at: "2026-11-08T10:00:00Z" }], created_at: "2026-11-08T10:00:00Z", updated_at: "2026-11-08T10:00:00Z", via: "bubble" },
  ], projects: [] };
  const order = (page) => [...page.querySelector("[data-ask-ida-page]").children].map((c) => c.getAttribute("aria-label")).filter(Boolean);
  test("E1 at 1280 wide: projects and chats, the conversation, Where this went, side by side", async () => {
    lumen(OFF);
    chatsDoc(two);
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    assert.equal(page.querySelector("[data-chats-layout]").getAttribute("data-chats-layout"), "three-columns");
    // v2 (16 Nov 2026, question 4): the right column is "How IDA did this"; Where this went is its first part.
    // 20 Nov 2026 (approved MOCKUP_PLAN_INTERVIEW_IN_CHAT decision 6): the right pane is multi-purpose, Documents first;
    // How IDA did this is its second button.
    assert.deepEqual(order(page), ["Your chats", "Chat", "Documents and how IDA did this"]);
    assert.match(read("src/pages/argus/AskArgusPage.tsx"), /min-\[1000px\]:grid-cols-\[250px_minmax\(0,1fr\)_340px\]/, "your chats, the conversation, the pane, from 1000 wide");
    assert.deepEqual([...page.querySelectorAll("[data-pane-tab]")].map((b) => [text(b), b.getAttribute("aria-selected")]), [["Documents", "true"], ["How IDA did this", "false"]]);
    assert.equal(text(page.querySelector("[data-pane-hide]")), "Hide");
    await click(page.querySelector('[data-pane-tab="how"]'));
    assert.match(text(page.querySelector('[aria-label="How IDA did this"]')), /^Shows its work How IDA did this Where this went /);
  });
  // 20 Nov 2026 (approved MOCKUP_PLAN_INTERVIEW_IN_CHAT, phone view; Brandon: "stop building everything with massive scrolling
  // and do more clickable buttons that switch the panes"): under 1000 wide ONE thing shows at a time. The conversation first;
  // Your chats switches to the list; Documents opens the pane over the chat.
  test("E2 at 800 (a tablet) and 390 (a phone): one thing at a time, the conversation first; Your chats and Documents switch", async () => {
    for (const w of [800, 390]) {
      setWidth(w);
      lumen(OFF);
      chatsDoc(two);
      m = ui.mount({ bubble: false });
      await settle();
      const page = side(m.host, "page");
      assert.equal(page.querySelector("[data-chats-layout]").getAttribute("data-chats-layout"), "stacked", `${w}`);
      assert.deepEqual(order(page), ["Your chats", "Chat"], `${w}`);
      const shown = (label) => !/(^| )hidden( |$)/.test(page.querySelector(`[aria-label="${label}"]`).className.replace(/min-\[1000px\]:\S+/g, ""));
      assert.equal(shown("Chat"), true, `${w}: the conversation shows`);
      assert.equal(shown("Your chats"), false, `${w}: the list waits behind Your chats`);
      assert.equal(page.querySelector("[data-chat-pane]"), null, `${w}: the pane is shut`);
      await click(page.querySelector("[data-ida-phone-chats]"));
      assert.equal(shown("Your chats"), true, `${w}`);
      assert.equal(shown("Chat"), false, `${w}`);
      await click(page.querySelector('[data-chat-row="a"]'));
      assert.equal(shown("Chat"), true, `${w}: picking a chat goes back to the conversation`);
      assert.match(text(page.querySelector('[aria-label="Chat"]')), /Overdue invoices this week/);
      await click(page.querySelector("[data-pane-show]"));
      assert.match(page.querySelector("[data-chat-pane]").className, /absolute inset-0/, `${w}: the pane covers the conversation`);
      await click(page.querySelector("[data-pane-phone-back]"));
      assert.equal(page.querySelector("[data-chat-pane]"), null, `${w}`);
      m.unmount();
      m = null;
      ui.forgetChatSessions();
    }
  });
});

describe("G. the full page opened straight from the rail", () => {
  test("G1 the open chat's conversation shows, and Where this went lists it, even though IDA's does-it answer comes after the page draws", async () => {
    // Render check 11 Nov 2026: the column read the chat's conversation before the server said IDA can
    // do work, keyed the chat's store with no conversation, and the chat then showed empty.
    // The open chat is noted for this visit (sessionStorage, 19 Nov 2026); with no note the page opens on a new chat.
    window.sessionStorage.setItem("ask-argus:current:v1:biz-1", "c1");
    lumen({ ...ON, "GET /api/v1/argus/do/conversations/conv-1": { data: { conversationId: "conv-1", turns: [
      { id: "t1", from: "you", text: "Who owes me money?", parts: null, at: "2026-11-11T10:00:00Z" },
      { id: "t2", from: "argus", text: null, parts: [{ type: "text", text: "3 invoices are past due." }, { type: "link", label: "Open Invoices", href: "/app/services/oliver_invoices" }], at: "2026-11-11T10:00:05Z" },
    ] } } });
    chatsDoc({ chats: [{ id: "c1", title: "Who owes me money?", project_id: null, context: null, messages: [], created_at: "2026-11-11T10:00:00Z", updated_at: "2026-11-11T10:00:05Z", do_conversation_id: "conv-1" }], projects: [] });
    m = ui.mount({ bubble: false });
    await settle();
    await settle();
    const page = side(m.host, "page");
    assert.match(text(page.querySelector('[aria-label="Chat"]')), /3 invoices are past due\./);
    await click(page.querySelector('[data-pane-tab="how"]'));
    assert.match(text(page.querySelector('[aria-label="Where this went"]')), /OLIVER Looked at Invoices · looked it up, nothing was changed/);
  });
  // 19 Nov 2026 (integrator re-click of A-ASK-IDA-DAILY-HISTORY on :5173): a new tab, with no chat noted for the visit,
  // opened the full page on the newest chat. Brandon: "just like a regular AI it opens to a new screen on every login".
  // MUTATION-TESTED 19 Nov 2026: with the newest-chat fallback back in AskArgusPage, this case is red.
  test("G2 no chat noted for this visit: the page opens on a new chat, and the earlier chat stays in the list", async () => {
    lumen(OFF);
    chatsDoc({ chats: [{ id: "old", title: "Why did bookings drop?", project_id: null, context: null, messages: [{ id: "m1", from: "you", text: "Why did bookings drop?", at: "2026-11-04T10:00:00Z" }], created_at: "2026-11-04T10:00:00Z", updated_at: "2026-11-04T10:00:00Z" }], projects: [] });
    m = ui.mount({ bubble: false });
    await settle();
    await settle();
    const words = rowWords(m.host);
    assert.equal(words.length, 1, "the earlier chat is listed");
    assert.match(words[0], /^Why did bookings drop\? /);
    assert.equal(rows(m.host)[0].getAttribute("aria-current"), null, "the earlier chat is not the open one");
    assert.doesNotMatch(text(side(m.host, "page").querySelector('[aria-label="Chat"]') || side(m.host, "page")), /Why did bookings drop\?[\s\S]*Why did bookings drop\?/, "its conversation is not shown");
    assert.equal(window.sessionStorage.getItem("ask-argus:current:v1:biz-1"), null, "nothing is noted as open");
  });
});

describe("F. words", () => {
  test("F1 no em dash and never 'tenant' or 'credits' in the new words", () => {
    for (const f of ["src/lib/askArgusSession.ts", "src/lib/argusDoChats.ts", "src/lib/askArgusOpen.ts", "src/components/argus/AskArgusPanel.tsx", "src/lib/askIda.ts", "src/lib/idaRouting.ts", "src/components/ida/IdaParts.tsx", "src/journeys/askIdaJourney.ts", "src/help/howto/ask-ida.ts"]) {
      const code = read(f).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^import [\s\S]*?;$/gm, "");
      const strings = [...code.matchAll(/"([^"\n]*)"|`([^`]*)`|>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((x) => x[1] ?? x[2] ?? x[3]);
      for (const s of strings) {
        assert.doesNotMatch(s, /—/, `${f}: ${s}`);
        assert.doesNotMatch(s, /\btenant|\bcredits?\b/i, `${f}: ${s}`);
      }
    }
    for (const w of [STARTED_IN_ASK_ARGUS, SHARED_HISTORY_TITLE, "Back to chats"]) assert.doesNotMatch(w, /—|tenant/i);
  });
});

// Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026): the full chat's new parts, rendered and clicked.
describe("K. Ask IDA v2, the full chat: Search chats, Needs you, the project strip, How IDA did this", () => {
  const PROJ = { id: "proj-1", name: "Winter snow routes", instructions: "Routes start Dec 1.", pinned: [{ kind: "link", id: "/app/services/oliver_invoices", title: "Invoices", route: "/app/services/oliver_invoices" }], created_at: "2026-11-01T10:00:00Z", updated_at: "2026-11-01T10:00:00Z" };
  const DOC = { chats: [
    { id: "a", title: "Open snow season", project_id: "proj-1", context: null, messages: [{ id: "ma", from: "you", text: "Tell last year's snow customers", at: "2026-11-08T10:00:00Z" }, { id: "mb", from: "argus", text: "Snow brought in $31,860.", at: "2026-11-08T10:01:00Z", sources: [{ title: "STELLA > Income by service", url: null, route: "/app/services/stella_reports", kind: "yours" }, { title: "OLIVER > Invoices", url: null, route: null, kind: "yours" }], credits: 3 }], created_at: "2026-11-08T10:00:00Z", updated_at: "2026-11-08T10:00:00Z" },
    { id: "b", title: "Who owes me money?", project_id: null, context: null, messages: [{ id: "mc", from: "you", text: "Okafor aeration", at: "2026-11-06T10:00:00Z" }], created_at: "2026-11-06T10:00:00Z", updated_at: "2026-11-06T10:00:00Z" },
  ], projects: [PROJ] };
  const REQ = { id: "req-k", kind: "send.campaign", tool: "schedule_campaign", title: "Send \"Snow routes are open\" to 42 people?", bullets: [], previews: [], usageText: "Uses about 0.1% of this month's AI usage.", undoText: "", alwaysLabel: "Always allow up to 50 people", limit: null };
  function fakeNeeds() {
    const seen = [];
    const items = [
      { key: "chat:req-k", from: "chat", product: "spark", title: "Send \"Snow routes are open\" to 42 people", sub: null, source: "Chat \"Open snow season\" · 2 h ago", at: null, action: { kind: "permission", request: REQ, conversationId: "conv-a", chatId: "a" } },
      { key: "agent:arion:d1", from: "agent", product: "arion", title: "3 posts for next week are drafted", sub: "\"Frost is coming\"", source: "Social Marketing agent · 3 h ago", at: null, action: { kind: "review", href: "/app/services/argus_agent_arion?role=arion.social", openHref: "/app/services/arion_social", openLabel: "Open in Social Content" } },
      { key: "flow:a1", from: "workflow", product: "oliver", title: "4 emails are held for your OK (2026-11-17)", sub: "Okafor, Brandt, Lee, Ruiz", source: "Workflow \"Late invoices\" · send day", at: null, action: { kind: "approval", flowId: "f1", approvalId: "a1" } },
    ];
    return {
      seen,
      state: { items, counts: { all: 3, chat: 1, agent: 1, workflow: 1 }, loading: false, loaded: true, failures: [], said: {}, busy: null, readAt: 1 },
      refresh() { seen.push(["refresh"]); },
      answer(item, choice, change) { seen.push(["answer", item.key, choice, change ?? null]); },
      decideApproval(item, d) { seen.push(["approval", item.key, d]); },
      decideRun(item, d) { seen.push(["run", item.key, d]); },
      decideHeld(item, d) { seen.push(["held", item.key, d]); },
    };
  }
  afterEach(() => { globalThis.__NEEDS = undefined; });
  test("K1 GUARD Search chats finds a chat by its name or its words, on this device; no match says so", async () => {
    lumen(OFF);
    chatsDoc(DOC);
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    assert.equal(rows(m.host).length, 2);
    await type(page.querySelector("[data-ida-search]"), "okafor");
    assert.deepEqual(rows(m.host).map((r) => r.getAttribute("data-chat-row")), ["b"]);
    await type(page.querySelector("[data-ida-search]"), "snow customers");
    assert.deepEqual(rows(m.host).map((r) => r.getAttribute("data-chat-row")), ["a"]);
    await type(page.querySelector("[data-ida-search]"), "plow");
    assert.equal(rows(m.host).length, 0);
    assert.equal(text(page.querySelector("[data-ida-search-empty]")), "No chat has those words.");
    assert.deepEqual(calls.filter((c) => c.method !== "GET"), [], "nothing was asked of a server");
  });
  test("K2 GUARD Needs you on the left opens the approvals view: the words, the filters, a card per item with its answers; Open the chat and Back to the chat", async () => {
    lumen(OFF);
    chatsDoc(DOC);
    const needs = fakeNeeds();
    globalThis.__NEEDS = needs;
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    assert.equal(text(page.querySelector("[data-ida-needs-head]")), "Needs you 3");
    await click(page.querySelector("[data-ida-needs-head]"));
    const view = page.querySelector('[data-ida-needs="page"]');
    assert.ok(view, "the approvals view in the middle");
    assert.match(text(view), /^Needs you 3 Agents Back to the chat Everything waiting for your OK, from every chat, agent and workflow\./);
    // 13 Dec 2026: the four pill rows became one row (Held only + From / Product / Type dropdowns, the design Brandon approved).
    const fromSel = view.querySelector("select[data-ida-needs-filter]");
    assert.deepEqual([...fromSel.options].map((o) => o.textContent), ["Everywhere (3)", "Your chats (1)", "Your agents (1)", "Workflows (1)"]);
    assert.equal(view.querySelector("[data-ida-needs-held]").textContent, "Held only (0)");
    const chatCard = view.querySelector('[data-ida-needs-card="chat"]');
    assert.deepEqual([...chatCard.querySelectorAll("[data-do-choice]")].map(text), ["Allow once", "Always allow up to 50 people", "Change something", "No"]);
    await click(chatCard.querySelector('[data-do-choice="always"]'));
    assert.deepEqual(needs.seen.at(-1), ["answer", "chat:req-k", "always", null]);
    const agentCard = view.querySelector('[data-ida-needs-card="agent"]');
    assert.equal(agentCard.querySelector("[data-ida-needs-review]").getAttribute("href"), "/app/services/argus_agent_arion?role=arion.social");
    assert.match(text(agentCard), /Review and approve Open in Social Content$/);
    await click(view.querySelector("[data-ida-needs-send]"));
    assert.deepEqual(needs.seen.at(-1), ["approval", "flow:a1", "approve"]);
    await choose(view.querySelector("select[data-ida-needs-filter]"), "workflow");
    assert.deepEqual([...view.querySelectorAll("[data-ida-needs-card]")].map((c) => c.getAttribute("data-ida-needs-card")), ["workflow"]);
    assert.equal(text(view.querySelector("[data-ida-needs-showing]")), "Showing 1 of 1 matches (Workflows) · 3 waiting in all. Clear filters");
    await click(view.querySelector('[data-ida-needs-tag="from"]'));
    assert.equal(view.querySelectorAll("[data-ida-needs-card]").length, 3, "removing the tag shows everything again");
    await click(view.querySelector("[data-ida-needs-open-chat]"));
    assert.equal(page.querySelector('[data-ida-needs="page"]'), null, "back on the chat");
    assert.match(text(page.querySelector("[data-chat-head]")), /^Open snow season/);
    await click(page.querySelector("[data-ida-needs-head]"));
    await click(page.querySelector("[data-ida-back-to-chat]"));
    assert.equal(page.querySelector('[data-ida-needs="page"]'), null);
  });
  test("K3 the project strip on a chat in a project: Instructions, Pinned, Edit the project (the pop-up); none on a chat in no project", async () => {
    lumen(OFF);
    chatsDoc(DOC);
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    await click(page.querySelector('[data-chat-row="a"]'));
    const strip = page.querySelector("[data-ida-project-strip]");
    assert.equal(text(strip), "Instructions: Routes start Dec 1. Pinned: 1 Edit the project", "documents are left out when they can't be read here");
    await click(strip.querySelector("[data-ida-edit-project]"));
    assert.ok(m.host.querySelector('[role="dialog"][aria-label="Edit the project"]'), "the project's pop-up");
    await click(m.host.querySelector('[role="dialog"] button[aria-label="Close"]'));
    await click(page.querySelector('[data-chat-row="b"]'));
    assert.equal(page.querySelector("[data-ida-project-strip]"), null);
  });
  test("K4 How IDA did this (the pane's second button): Where this went, What IDA looked at (with Open), Rules IDA followed, and no model or usage lines; the answer's Looked at line with its Show work", async () => {
    lumen(OFF);
    chatsDoc(DOC);
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    await click(page.querySelector('[data-chat-row="a"]'));
    await click(page.querySelector('[data-pane-tab="how"]'));
    const col = page.querySelector('[aria-label="How IDA did this"]');
    assert.deepEqual([...col.querySelectorAll("[data-ida-work-block]")].map((b) => b.getAttribute("data-ida-work-block")), ["where", "looked", "rules"]);
    assert.equal(text(col.querySelector('[data-ida-work-looked="stella"]')), "STELLA: Income by service Open");
    assert.equal(text(col.querySelector('[data-ida-work-looked="oliver"]')), "OLIVER: Invoices", "no page, no Open");
    assert.equal(text(col.querySelector("[data-ida-no-web]")), "No web pages were used in this chat.");
    // Brandon 20 Nov 2026: "we don't have to show the model and the what this chat used. It just uses IDA and they get the model they pay for."
    assert.equal(col.querySelector("[data-ida-used]"), null);
    assert.doesNotMatch(text(col), /IDA Advanced|IDA Basic|What this chat used/);
    assert.equal(page.querySelector("[data-chat-meter]"), null, "no usage line under the chat's box");
    assert.equal(col.querySelector("[data-ida-rules-link]").getAttribute("href"), "/app/services/argus_settings?view=ida&tab=do");
    const answer = page.querySelector("[data-chat-sources]");
    assert.equal(text(answer.querySelector("[data-ida-looked-line]")), "Looked at: STELLA > Income by service, OLIVER > Invoices");
    assert.equal(answer.querySelector("[data-ida-work-inline]"), null, "the list waits for Show work");
    await click(answer.querySelector("[data-ida-show-work]"));
    assert.match(text(answer.querySelector("[data-ida-work-inline]")), /^STELLA > Income by service · your data OLIVER > Invoices · your data$/);
  });
});
