// N-IDA-BASIC-BUBBLE-CHAT-EMPTY-AFTER-RELOAD (found clicking the IDA Basic walk on :5173, 19 Nov 2026): on Summit (IDA
// does the work there: an "IDA does it" business) the bubble's IDA Basic chats were saved in the chats document
// (platform core.argus_chat_state) with messages [] and only "asks", so a chat reopened after a reload showed the empty
// welcome screen. Bluebird Dental (IDA Basic level) kept its messages.
// CAUSE: where IDA does it is on, every chat is a doer chat (lib/askArgus.ts isDoChat): its turns are the server's
// conversation (LUMEN argus.do_conversation) and the chat keeps none here. But IDA Basic's free answers in that chat
// ("how do I ...", plans and usage, tickets) are never sent to the server (no AI), so they lived only in this page
// load's store (lib/argusDoStore.ts addLocal), and most such chats had no conversation at all (do_conversation_id null).
// Not the 19 Nov sessionStorage change (50f7c165): that note only says WHICH chat is open.
// FIX: the free answers and the words that asked them are kept with the chat (Chat.messages, saved with the chats
// document as Bluebird's are); a doer chat read back shows them in time order with the server's turns. Each sign-in
// still opens a new chat (the open-chat note is untouched); the chat stays in the list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createArgusDoApi } from "../src/lib/argusDo.ts";
import { createDoStore, keptEntries, keptMessages } from "../src/lib/argusDoStore.ts";
import { EMPTY_STATE, keepDoMessages, newChat, mergeStates } from "../src/lib/askArgus.ts";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

function fakeTransport(answers = {}) {
  const calls = [];
  const reply = (method, path, body) => {
    calls.push({ method, path, body });
    const a = answers[`${method} ${path}`] ?? answers[path];
    if (a instanceof Error) return Promise.reject(a);
    return Promise.resolve(typeof a === "function" ? a(body) : a);
  };
  return { calls, get: (p) => reply("GET", p), post: (p, b) => reply("POST", p, b), put: (p, b) => reply("PUT", p, b) };
}

const HELP = { text: "Go to Account menu > Business settings > Business Profile.", pages: [], suggestions: ["Show me"] };

test("a free answer in a doer chat is handed to the chat to keep (the words and the answer), with its time", async () => {
  const handed = [];
  const store = createDoStore(null);
  store.setOnKept((msgs) => handed.push(...msgs));
  await store.load(createArgusDoApi(fakeTransport()));
  store.addLocal([{ from: "you", text: "how do I set my business hours" }, { from: "help", message: HELP }]);
  assert.equal(handed.length, 2);
  assert.equal(handed[0].from, "you");
  assert.equal(handed[0].text, "how do I set my business hours");
  assert.equal(handed[1].from, "argus");
  assert.equal(handed[1].text, HELP.text);
  assert.deepEqual(handed[1].suggestions, ["Show me"]);
  assert.ok(handed.every((m) => typeof m.at === "string" && m.at && typeof m.id === "string" && m.id));
  // the ids are the entries' own, so the chat and the store agree on what is shown
  assert.deepEqual(handed.map((m) => m.id), store.get().entries.map((e) => e.id));
});

test("a question that went to the server is not kept here (the server has it); a failure note is not kept", async () => {
  const t = fakeTransport({ "POST /api/v1/argus/do": { data: { conversationId: "conv-1", turn: { parts: [{ type: "text", text: "Done." }] } } } });
  const handed = [];
  const store = createDoStore(null);
  store.setOnKept((msgs) => handed.push(...msgs));
  await store.load(createArgusDoApi(t));
  await store.ask(createArgusDoApi(t), "write my social posts");
  assert.equal(handed.length, 0);
});

test("the chat keeps them: keepDoMessages adds them once, keeps the title, and they survive a merge", () => {
  let s = newChat(EMPTY_STATE, { id: "chat_1", now: "2026-11-19T23:41:26.000Z", via: "bubble", doer: true, title: "how do I set my business hours" });
  const msgs = [
    { id: "you-1", from: "you", text: "how do I set my business hours", at: "2026-11-19T23:41:27.000Z" },
    { id: "help-2", from: "argus", text: HELP.text, at: "2026-11-19T23:41:27.100Z" },
  ];
  s = keepDoMessages(s, "chat_1", msgs);
  s = keepDoMessages(s, "chat_1", msgs);
  const c = s.chats[0];
  assert.equal(c.messages.length, 2, "added once");
  assert.equal(c.title, "how do I set my business hours");
  assert.equal(c.do_conversation_id, null, "still a doer chat");
  assert.equal(keepDoMessages(s, "nope", msgs), s, "no chat: unchanged");
  const merged = mergeStates(s, { chats: [{ ...c, messages: [] }], projects: [] });
  assert.equal(merged.chats[0].messages.length, 2, "an older copy without them never drops them");
});

test("after a reload a doer chat with no conversation shows its kept answers", async () => {
  const t = fakeTransport();
  const store = createDoStore(null);
  const kept = [
    { id: "you-1", from: "you", text: "how do I set my business hours", at: "2026-11-19T23:41:27.000Z" },
    { id: "help-2", from: "argus", text: HELP.text, pages: [], at: "2026-11-19T23:41:27.100Z" },
  ];
  await store.load(createArgusDoApi(t), kept);
  assert.equal(t.calls.length, 0, "nothing on the server to read");
  const e = store.get().entries;
  assert.deepEqual(e.map((x) => x.from), ["you", "help"]);
  assert.equal(e[0].text, "how do I set my business hours");
  assert.equal(e[1].message.text, HELP.text);
});

test("a doer chat with a conversation shows the kept answers and the server's turns in time order", async () => {
  const t = fakeTransport({ "GET /api/v1/argus/do/conversations/conv-1": { data: { turns: [
    { role: "user", message: "What's waiting from ChatGPT?", at: "2026-11-19T23:28:55.000Z" },
    { parts: [{ type: "text", text: "Six drafts." }], at: "2026-11-19T23:29:01.000Z" },
  ] } } });
  const kept = [
    { id: "you-9", from: "you", text: "how do I find my way around", at: "2026-11-19T23:30:00.000Z" },
    { id: "help-9", from: "argus", text: "Start at the left rail.", at: "2026-11-19T23:30:00.500Z" },
    { id: "you-0", from: "you", text: "how do I connect facebook", at: "2026-11-19T23:20:00.000Z" },
    { id: "help-0", from: "argus", text: "Settings > Social channels.", at: "2026-11-19T23:20:00.300Z" },
  ];
  const store = createDoStore("conv-1");
  await store.load(createArgusDoApi(t), kept);
  const words = store.get().entries.map((x) => (x.from === "you" ? x.text : x.from === "help" ? x.message.text : x.parts[0].text));
  assert.deepEqual(words, ["how do I connect facebook", "Settings > Social channels.", "What's waiting from ChatGPT?", "Six drafts.", "how do I find my way around", "Start at the left rail."]);
});

test("kept answers that reach the chat after the store was read are added once, in time order", async () => {
  const store = createDoStore(null);
  await store.load(createArgusDoApi(fakeTransport()));
  const kept = [{ id: "you-1", from: "you", text: "hi", at: "2026-11-19T23:41:27.000Z" }, { id: "help-2", from: "argus", text: "Hello.", at: "2026-11-19T23:41:28.000Z" }];
  store.keep(kept);
  store.keep(kept);
  assert.deepEqual(store.get().entries.map((x) => x.id), ["you-1", "help-2"]);
});

test("keptEntries / keptMessages round trip", () => {
  const msgs = keptMessages([{ id: "you-1", from: "you", text: "hi", at: "2026-11-19T23:41:27.000Z" }, { id: "help-2", from: "help", message: { text: "Hello.", ticket: true }, at: "2026-11-19T23:41:28.000Z" }, { id: "note-3", from: "note", words: "x", tone: "bad" }]);
  assert.equal(msgs.length, 2, "notes are not kept");
  const back = keptEntries(msgs);
  assert.deepEqual(back.map((e) => e.from), ["you", "help"]);
  assert.equal(back[1].message.ticket, true);
});

test("the bubble and the full page hand the chat's kept messages to its store and keep what it hands back", () => {
  for (const f of ["src/components/argus/AskArgusPanel.tsx", "src/pages/argus/AskArgusPage.tsx"]) {
    const src = read(f);
    assert.match(src, /keepDoMessages\(s, doChatId, msgs\)/, `${f} keeps the free answers`);
    assert.match(src, /kept: chat\?\.messages \?\? null, onKept/, `${f} passes the kept messages`);
    assert.doesNotMatch(src, /chat=\{\{ id: doChatId, conversationId: chat\?\.do_conversation_id \?\? null, onConversation \}\}/, `${f}: every ArgusDoChat gets the kept chat`);
  }
  const hook = read("src/hooks/useArgusDo.ts");
  assert.match(hook, /store\.setOnKept\(chat\.onKept \|\| null\)/);
  assert.match(hook, /store\.load\(api, keptRef\.current\)/);
  assert.match(hook, /store\.keep\(chat\.kept\)/);
});

test("the open-chat note is untouched by this fix (main: localStorage, a reload reopens the same chat; release and review: sessionStorage, each sign-in opens a new chat)", () => {
  // The 19 Nov sessionStorage note (50f7c165) is on release and review/1117; main (production before Friday's release)
  // keeps the open chat in localStorage. Either way the chat, when opened again, now shows its free answers.
  const hook = read("src/hooks/useAskArgusChats.ts");
  const visitNote = /storage: visit/.test(hook) && /forgetOpenChats\(local\)/.test(hook);
  const localNote = /createChatSession\(\{ businessId, cache: chatCache\(storage, businessId\), storage \}\)/.test(hook);
  assert.ok(visitNote || localNote, "useAskArgusChats keeps the open chat in sessionStorage (release) or localStorage (main)");
});
