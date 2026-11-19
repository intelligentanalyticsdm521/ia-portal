// Ask IDA opens on a new chat at every sign-in (Brandon, 19 Nov 2026: "just like a regular AI
// it opens to a new screen on every login"). Earlier chats stay in the list; only the note of
// WHICH chat is open is per visit (sessionStorage) and forgotten at sign-out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { forgetOpenChats, OPEN_CHAT_PREFIX } from "../src/lib/askArgusOpenChat.ts";
import { currentKey, createChatSession } from "../src/lib/askArgusSession.ts";

function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    keys: () => [...m.keys()],
  };
}

test("forgetOpenChats removes every business's open-chat note and nothing else", () => {
  const s = fakeStorage({
    [`${OPEN_CHAT_PREFIX}biz-a`]: "chat_1",
    [`${OPEN_CHAT_PREFIX}biz-b`]: "chat_2",
    "ask-argus:chats:v1:biz-a": "{\"chats\":[]}",
    "unrelated": "x",
  });
  forgetOpenChats(s, null, undefined);
  assert.deepEqual(s.keys().sort(), ["ask-argus:chats:v1:biz-a", "unrelated"]);
});

test("the open-chat key is the shared prefix", () => {
  assert.equal(currentKey("biz-a"), `${OPEN_CHAT_PREFIX}biz-a`);
});

test("a session opens on the chat noted in the storage it is given (so the storage decides the visit)", () => {
  const visit = fakeStorage({ [currentKey("biz-a")]: "chat_9" });
  const cache = { read: () => null, write: () => {}, clear: () => {} };
  const s = createChatSession({ businessId: "biz-a", cache, storage: visit, makeId: () => "draft" });
  assert.equal(s.get().currentId, "chat_9");
  const fresh = createChatSession({ businessId: "biz-a", cache, storage: fakeStorage(), makeId: () => "draft" });
  assert.equal(fresh.get().currentId, null, "a new visit has no open chat: Ask IDA starts a new one");
});

test("the Ask IDA hook notes the open chat in sessionStorage, never localStorage, and forgets an old localStorage note", () => {
  const src = readFileSync(path.join(process.cwd(), "src/hooks/useAskArgusChats.ts"), "utf8");
  assert.match(src, /storage:\s*visit/);
  assert.match(src, /session:\s*visit\s*}\s*=\s*browserStores\(\)/);
  assert.match(src, /forgetOpenChats\(local\)/);
});

test("signing out forgets the open chat in both storages", () => {
  const src = readFileSync(path.join(process.cwd(), "src/auth/pca.ts"), "utf8");
  const body = src.slice(src.indexOf("export async function hardLogout"));
  assert.match(body.slice(0, 4000), /forgetOpenChats\(st\.session,\s*st\.local\)/);
});
