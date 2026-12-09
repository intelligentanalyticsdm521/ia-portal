// Ask IDA > Needs you: twins leave the list (owner defect, 9 Dec 2026: 124 rows, "Plan January 2027 ...?" x8, "Post this on
// Facebook now?" x8, SPARK draft notes x3-6). The same ask is one row (the newest stays); two agent rows about the same draft are one;
// and the badge (counts.all) is the length of the list. Red before: every twin was its own row.
import test from "node:test";
import assert from "node:assert/strict";
import { needsStoreFor, collapseTwins, filterItems, NO_SEL } from "../src/lib/idaNeedsYou.ts";

const card = (id, createdAt, over = {}) => ({
  id, conversationId: null, createdAt, product: "arion", kind: "content.plan_month",
  request: { id, kind: "content.plan_month", tool: "plan_content_month", title: "Plan January 2027 for Blog Posts and Social Media?", bullets: ["Blog Posts", "Social Media"], previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: null, askedBy: null, ...over },
});
const agentRow = (id, at, href) => ({ agent: "campaign", agent_label: "SPARK campaign agent", product: "spark", kind: "proposal", id, source: "spark", summary: "I wrote the draft Fall aeration in SPARK.", detail: { subject: "Fall aeration" }, links: [{ label: "Open the draft campaign", href }], proposed_at: at, status: "proposed" });
const readers = (cards, rows) => ({ waiting: async () => cards, agents: async () => ({ rows, failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] });

test("eight identical chat asks are ONE row, the newest, and the badge counts the list", async () => {
  const cards = Array.from({ length: 8 }, (_, n) => card(`c${n}`, `2026-12-0${n + 1}T10:00:00Z`));
  cards.push(card("other", "2026-12-09T10:00:00Z", { title: "Post this on Facebook now?", tool: "post_social_now", bullets: ["Fall cleanup slots are open!"] }));
  const store = needsStoreFor("twins-1");
  await store.load(readers(cards, []), 0);
  const s = store.get();
  assert.equal(s.items.length, 2);
  assert.equal(s.counts.all, filterItems(s.items, NO_SEL).length, "the badge is the length of the list");
  const plan = s.items.find((i) => /Plan January/.test(i.title));
  assert.equal(plan.action.request.id, "c7", "the newest chat keeps the live one");
});

test("the same title with other lines, or another tool, or another approver is a different ask", () => {
  const mk = (c, owner = false) => ({ key: `chat:${c.id}`, from: "chat", product: "arion", title: c.request.title, sub: null, source: "", at: c.createdAt, action: { kind: "permission", request: c.request, conversationId: null, chatId: null, ...(owner ? { owner: true } : {}) } });
  const a = mk(card("a", "2026-12-01T00:00:00Z"));
  const b = mk(card("b", "2026-12-02T00:00:00Z", { bullets: ["Blog Posts"] }));
  const c = mk(card("c", "2026-12-03T00:00:00Z", { tool: "other_tool" }));
  const d = mk(card("d", "2026-12-04T00:00:00Z"), true);
  assert.equal(collapseTwins([a, b, c, d]).length, 4);
});

test("agent notes about the same draft collapse to one (the newest); another draft stays", async () => {
  const rows = [agentRow("o1", "2026-12-01T10:00:00Z", "/app/services/spark_campaigns?campaign=24040&open=1"), agentRow("o2", "2026-12-02T10:00:00Z", "/app/services/spark_campaigns?campaign=24040&open=1"), agentRow("o3", "2026-12-03T10:00:00Z", "/app/services/spark_campaigns?campaign=24041&open=1")];
  const store = needsStoreFor("twins-2");
  await store.load(readers([], rows), 0);
  const s = store.get();
  assert.equal(s.items.length, 2);
  assert.ok(s.items.some((i) => i.key === "agent:spark:o2") && !s.items.some((i) => i.key === "agent:spark:o1"));
  assert.equal(s.counts.agent, 2);
});
