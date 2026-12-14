// Needs you must not hide a waiting ask (owner defect, 9 Dec 2026): the list read 50 chat cards and the badge counted what was read.
// With 120 pending asks: the badge and the All chip read 120 from the first page, Show more adds the next page in place, newest first,
// and reaches the oldest. Red before: the store had no pages, no total and no Show more.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createNeedsStore, filterItems, NO_SEL, filterLabel } from "../src/lib/idaNeedsYou.ts";
import { readWaitingPage, DO_PATHS } from "../src/lib/argusDo.ts";

const TOTAL = 120;
const card = (n) => ({
  id: `c${n}`, conversationId: null, createdAt: new Date(Date.UTC(2026, 11, 9, 10, 0, 0) + n * 1000).toISOString(), product: "arion", kind: "send.campaign",
  request: { id: `c${n}`, kind: "send.campaign", tool: "schedule_campaign", title: `Ask ${n}`, bullets: [`Campaign ${n}`], previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: null, askedBy: null },
});
/** The server: 120 pending, newest first, 50 a page, a cursor that is the oldest card's id on the page. */
function server() {
  const all = Array.from({ length: TOTAL }, (_, i) => card(TOTAL - 1 - i));
  const pageAfter = (cursor) => {
    const from = cursor ? all.findIndex((c) => c.id === cursor) + 1 : 0;
    const cards = all.slice(from, from + 50);
    return { cards, total: TOTAL, next: from + 50 < all.length ? cards.at(-1).id : null };
  };
  const calls = [];
  return { calls, readers: { waiting: async () => { calls.push("first"); return pageAfter(null); }, waitingMore: async (c) => { calls.push(c); return pageAfter(c); }, agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] } };
}

test("120 pending asks: the badge and the All chip read 120 at once, though one page of 50 is listed", async () => {
  const store = createNeedsStore(); const s = server();
  await store.load(s.readers, 0);
  const st = store.get();
  assert.equal(st.items.length, 50);
  assert.equal(st.counts.all, 120, "the badge is the true total, not the page");
  assert.equal(st.counts.chat, 120);
  assert.equal(filterLabel("all", st.counts), "All 120");
  assert.equal(filterLabel("chat", st.counts), "From your chats 120");
  assert.equal(st.more, true);
  assert.equal(st.items[0].title, "Ask 119", "newest first");
});

test("Show more adds the next page in place until the oldest is listed; the badge never moves; no repeats", async () => {
  const store = createNeedsStore(); const s = server();
  await store.load(s.readers, 0);
  assert.equal(await store.loadMore(s.readers), "read", "13 Dec: each read says what it did (read / end / failed)");
  assert.ok(store.get().rev > 0, "13 Dec r7: each published page raises the revision Show more waits for");
  assert.equal(store.get().items.length, 100);
  assert.equal(store.get().counts.all, 120);
  assert.equal(store.get().more, true);
  assert.equal(await store.loadMore(s.readers), "end");
  const st = store.get();
  assert.equal(st.counts.chat, st.items.filter((i) => i.from === "chat").length, "r16: after the last page the chat total is what was read");
  assert.equal(st.items.length, 120);
  assert.equal(st.items.at(-1).title, "Ask 0", "the oldest is reached");
  assert.equal(st.more, false, "and Show more is gone");
  assert.equal(st.counts.all, 120);
  assert.equal(filterItems(st.items, NO_SEL).length, st.counts.all, "once everything is listed the badge is the list");
  assert.equal(new Set(st.items.map((i) => i.key)).size, 120);
  assert.equal(await store.loadMore(s.readers), "end");
  assert.equal(s.calls.length, 3, "no read past the end");
});

test("an older server (a plain list with no total) reads as before: badge = the list, no Show more", async () => {
  const store = createNeedsStore();
  await store.load({ waiting: async () => [card(1), card(2)], agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] }, 0);
  assert.deepEqual([store.get().items.length, store.get().counts.all, store.get().more], [2, 2, false]);
});

test("the Portal reads the page's total and cursor; the screen has a Show more button wired to the store", () => {
  const p = readWaitingPage({ data: { rows: [{ id: "a", request: { id: "a", kind: "k", tool: "t", title: "T", bullets: [], previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: null } }], total: 120, next: "2026-12-09T10:00:00.1234567" } });
  assert.deepEqual([p.cards.length, p.total, p.next], [1, 120, "2026-12-09T10:00:00.1234567"]);
  assert.equal(readWaitingPage({ data: { rows: [] } }).total, null);
  assert.match(DO_PATHS.waitingPage("2026-12-09T10:00:00.1234567"), /waiting\?before=2026-12-09T10%3A00%3A00\.1234567$/);
  const ui = fs.readFileSync(new URL("../src/components/ida/IdaNeedsYou.tsx", import.meta.url), "utf8");
  // 13 Dec 2026: the list shows 8 first; Show more adds 20 from what is read, then asks the store for the next page.
  assert.match(ui, /const more = async \(from: Element\) => \{[\s\S]{0,2400}needs\.showMore\(\)/);
  assert.match(ui, /onClick=\{\(e\) => \{ void more\(e\.currentTarget\); \}\}[\s\S]{0,200}data-ida-needs-more/);
  const hook = fs.readFileSync(new URL("../src/hooks/useIdaNeedsYou.ts", import.meta.url), "utf8");
  assert.match(hook, /waitingMore:[\s\S]{0,120}doApi\.waitingPage\(cursor\)/);
});

test("the From and type chips agree with the badge before Show more (unlisted chat cards count as asks from chats)", async () => {
  const { facetsOf } = await import("../src/lib/idaNeedsYou.ts");
  const store = createNeedsStore(); const s = server();
  await store.load(s.readers, 0);
  const st = store.get();
  const f = facetsOf(st.items, NO_SEL, st.counts.all - st.items.length);
  assert.equal(f.from.all, 120);
  assert.equal(f.from.chat, 120);
});
