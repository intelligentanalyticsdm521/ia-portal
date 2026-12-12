// D-IDA-NEEDS-YOU-STALE-AFTER-OWNER-ANSWER (found clicking feat/ida-in-client-r1 on review/1117, 19 Nov 2026, on
// http://localhost:5173 as the consultant Jordan Reyes in Harbor Point Coffee): Dana approved Riley Park in her own
// portal; about 30 seconds later the consultant's chat said "Dana approved. Riley Park is active ...", while Ask IDA >
// Needs you just above it still said "Waiting on Dana · just now · from this chat · Take it back" with its count of 1.
// EXPECTED: when an owner's answer reaches the consultant's chat, Needs you reads its list again (age 0), so the
// answered item leaves it and the count drops.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

const turn = (parts) => ({ from: "argus", parts });
const SENT = { type: "sent_for_approval", actionId: "act-1", title: "Sent to Dana for approval", lines: [], links: [] };
const ANSWER = { type: "owner_answer", actionId: "act-1", approved: true, title: "Dana approved", text: "Riley Park is active on Harbor Point Coffee's crew list.", links: [] };

async function withWindow(fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, "window");
  const prev = globalThis.window;
  const w = new EventTarget();
  globalThis.window = w;
  try { return await fn(w); } finally { if (had) globalThis.window = prev; else delete globalThis.window; }
}

test("the chat says on the window when an owner's answer arrives, and only then", async () => {
  const { createDoStore, OWNER_ANSWER_EVENT } = await import("../src/lib/argusDoStore.ts");
  assert.equal(OWNER_ANSWER_EVENT, "ida:owner-answer");
  await withWindow(async (w) => {
    const heard = [];
    w.addEventListener(OWNER_ANSWER_EVENT, (e) => heard.push(e.detail));
    let turns = [turn([SENT])];
    const api = { conversation: async () => ({ conversationId: "conv-1", turns, decisions: {}, cards: {}, usage: null }) };
    const store = createDoStore("conv-1");
    await store.load(api);
    await store.refreshOwnerAnswers(api);
    assert.equal(heard.length, 0, "nothing answered yet: no word");
    turns = [turn([SENT]), turn([ANSWER])];
    await store.refreshOwnerAnswers(api);
    assert.deepEqual(heard, [{ conversationId: "conv-1" }], "the answer arrived: one word");
    await store.refreshOwnerAnswers(api);
    assert.equal(heard.length, 1, "the same answer again: no second word");
    assert.ok(store.get().entries.some((e) => e.from === "argus" && e.parts.some((p) => p.type === "owner_answer")));
  });
});

test("Needs you reads its list again (age 0) on that word", () => {
  const hook = read("hooks", "useIdaNeedsYou.ts");
  assert.match(hook, /import \{ OWNER_ANSWER_EVENT, storeForConversation \} from "\.\.\/lib\/argusDoStore";/);
  assert.match(hook, /const onAnswer = \(\) => \{ void store\.load\(readers, 0\); \};/);
  assert.match(hook, /window\.addEventListener\(OWNER_ANSWER_EVENT, onAnswer\);/);
  assert.match(hook, /return \(\) => window\.removeEventListener\(OWNER_ANSWER_EVENT, onAnswer\);/);
});

test("MUTATION: a read of age 0 is what takes the answered item off (the store's own rule)", async () => {
  const { needsStoreFor } = await import("../src/lib/idaNeedsYou.ts");
  const store = needsStoreFor("needs-you-owner-answer-test");
  let reads = 0;
  const readers = { waiting: async () => { reads++; return []; }, agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] };
  await store.load(readers, Number.POSITIVE_INFINITY);
  await store.load(readers, 60_000);
  assert.equal(reads, 1, "the one-minute rule alone keeps the stale list (the defect)");
  await store.load(readers, 0);
  assert.equal(reads, 2, "the owner-answer word reads it again");
});
