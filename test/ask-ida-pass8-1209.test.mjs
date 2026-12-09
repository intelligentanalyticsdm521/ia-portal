// ask-ida-pass8-1209 (9 Dec 2026; Codex general r9 + content r12). Each test goes red when its fix is reverted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { doEmptyStarts } from "../src/lib/argusDo.ts";
import { OWNER_WORDS } from "../src/lib/ownerWords.ts";
import { CHAT_VIEWS, chatViewFrom, chatViewRoute } from "../src/lib/agentNav.ts";
import { documentMonths, documentRows, matchDocuments, DOCS_LABEL } from "../src/lib/idaDocuments.ts";
import { originSummary, draftDoc } from "../src/lib/chatDocuments.ts";
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

const item = (id, o = {}) => ({ item_id: id, role_key: "arion.blog", plan_month: "2026-12", planned_at: `2026-12-${10 + Number(id.replace(/\D/g, "") || 0)}T15:00:00Z`, content_type: "blog", label: null, topic: `Topic ${id}`, keyword: null, brief: null, channels: [], website: { category: null, tags: [], author: null, slug: null }, status: "drafted", output_id: `o${id}`, error: null, draft_status: "pending", draft_title: `Title ${id}`, draft_body: "x", ...o });

test("pass8 write-this-months-posts 1: a blank New chat offers the blog suggestion", () => {
  assert.ok(doEmptyStarts(null).some((q) => q.label === "Write this month's blog posts" && q.text === "Write this month's blog posts"));
  assert.ok(doEmptyStarts("Home").some((q) => q.text === "Write this month's blog posts"));
});

test("pass8 write-this-months-posts 2: a tall answer opens at its first line, so its list is read before the card", () => {
  const s = src("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(s, /data-do-answer/);
  assert.match(s, /mine\.offsetHeight > box\.clientHeight \* 0\.85/);
  assert.match(s, /!mine\.querySelector\("\[data-do-permission\]"\)/);
});

test("pass8 write-this-months-posts 3: the Documents panel says which documents came from this request", () => {
  assert.equal(originSummary([{ origin: "new" }, { origin: "earlier" }, { origin: "earlier" }]), "From this request: 1 new. Already there before: 2.");
  assert.equal(originSummary([{}, {}]), null);
  assert.equal(draftDoc(item("1"), 0, null, "new").origin, "new");
  assert.equal(draftDoc(item("1"), 0, null).origin, undefined);
  assert.match(src("src/components/ida/ChatPane.tsx"), /data-doc-origin/);
  assert.match(src("src/components/argus/knowledge/ContentActionCard.tsx"), /originOf=\{originOf\}/);
});

test("pass8 take-drafts / ask-again: Write your notes sits under the article start, one press to the notes and answers", () => {
  assert.equal(OWNER_WORDS.writeNotes, "Write your notes");
  const s = src("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(s, /data-plan-write-notes/);
  assert.match(s, /onNotes=\{\(\) => setTab\("words"\)\}/);
});

test("pass8 direct Documents view: an entry in Ask IDA's list, searchable, each with Preview", () => {
  assert.ok(CHAT_VIEWS.some((v) => v.key === "documents"));
  assert.equal(chatViewFrom("documents"), "documents");
  assert.equal(chatViewRoute("documents"), "/app/services/argus_chat?view=documents");
  assert.equal(DOCS_LABEL, "Documents");
  assert.match(src("src/pages/argus/AskArgusPage.tsx"), /data-ida-documents-head/);
  assert.match(src("src/components/ida/IdaDocuments.tsx"), /data-ida-documents-search/);
  assert.equal(documentMonths(new Date(2026, 11, 9)).join(","), "2026-10,2026-11,2026-12,2027-01,2027-02");
  const rows = documentRows([item("2"), item("1"), item("1"), item("3", { status: "proposed" })]);
  assert.deepEqual(rows.map((r) => r.item_id), ["2", "1"], "each once, newest first, only written pieces");
  assert.deepEqual(matchDocuments(rows, "title 1").map((r) => r.item_id), ["1"]);
  assert.deepEqual(matchDocuments(rows, "waiting yes").length, 2);
  assert.equal(matchDocuments(rows, "nothing like it").length, 0);
});

test("pass8 chase-late-invoices: the reminders card shows every line, no Show all", () => {
  const s = src("src/components/argus/do/ArgusDoParts.tsx");
  assert.match(s, /EVERY_LINE: ReadonlySet<string> = new Set\(\["send\.invoice_reminder"\]\)/);
  assert.match(s, /allLines \|\| EVERY_LINE\.has\(request\.kind\)/);
  assert.match(s, /!EVERY_LINE\.has\(request\.kind\) &&/);
});
