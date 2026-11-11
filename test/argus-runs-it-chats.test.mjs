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
import { test, describe, before, after, beforeEach } from "node:test";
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
        export function mount(props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          const kids = [];
          if (props.bubble !== false) kids.push(createElement("div", { key: "b", "data-side": "bubble" }, createElement(AskArgusPanel, { size: "panel", onSize: () => {}, onFullPage: () => {} })));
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
    assert.equal(side(m.host, "bubble").querySelector('[data-ida-lists="this"] [data-chat-row][aria-current]').getAttribute("data-chat-row"), rows(m.host)[0].getAttribute("data-chat-row"), "the panel marks the same chat");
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
  const panelOpen = (h) => side(h, "bubble").querySelector('[data-ida-lists="this"] [data-chat-row][aria-current]')?.getAttribute("data-chat-row") || null;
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
  test("D2 the old shared conversation is one chat, Ask ARGUS history, started in the bubble, with its turns; it is added once", async () => {
    window.localStorage.setItem("iadm.argusDo.conversation.biz-1", "conv-old");
    lumen({ ...ON, "GET /api/v1/argus/do/conversations/conv-old": { data: { conversationId: "conv-old", turns: [{ id: "t1", from: "you", text: "What are my projected sales next quarter?", parts: null, at: "2026-11-06T15:00:00Z" }, { id: "t2", from: "argus", text: null, parts: [{ type: "text", text: "About $41,000." }], at: "2026-11-06T15:00:05Z" }] } } });
    chatsDoc();
    m = ui.mount();
    await settle();
    await settle();
    const r = rows(m.host);
    assert.equal(r.length, 1);
    assert.match(text(r[0]), /^Ask ARGUS history /);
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
  const order = (page) => [...page.querySelector("[data-ask-ida-page]").children].map((c) => c.getAttribute("aria-label"));
  test("E1 at 1280 wide: projects and chats, the conversation, Where this went, side by side", async () => {
    lumen(OFF);
    chatsDoc(two);
    m = ui.mount({ bubble: false });
    await settle();
    const page = side(m.host, "page");
    assert.equal(page.querySelector("[data-chats-layout]").getAttribute("data-chats-layout"), "three-columns");
    assert.deepEqual(order(page), ["Your chats", "Chat", "Where this went"]);
    assert.match(read("src/pages/argus/AskArgusPage.tsx"), /min-\[1000px\]:grid-cols-\[250px_minmax\(0,1fr\)_270px\]/, "the mockup's columns from 1000 wide");
    assert.match(text(page.querySelector('[aria-label="Where this went"]')), /^Where this went IDA's routing for this chat/);
  });
  test("E2 at 800 (a tablet) and 390 (a phone): the same three parts, stacked in one column, chats first", async () => {
    for (const w of [800, 390]) {
      setWidth(w);
      lumen(OFF);
      chatsDoc(two);
      m = ui.mount({ bubble: false });
      await settle();
      const page = side(m.host, "page");
      assert.equal(page.querySelector("[data-chats-layout]").getAttribute("data-chats-layout"), "stacked", `${w}`);
      assert.deepEqual(order(page), ["Your chats", "Chat", "Where this went"], `${w}`);
      await click(page.querySelector('[data-chat-row="a"]'));
      assert.match(text(page.querySelector('[aria-label="Chat"]')), /Overdue invoices this week/);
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
    window.localStorage.setItem("ask-argus:current:v1:biz-1", "c1");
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
    assert.match(text(page.querySelector('[aria-label="Where this went"]')), /OLIVER Open Invoices · done/);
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
