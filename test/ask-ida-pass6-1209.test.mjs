// ask-ida-pass6-1209 (9 Dec 2026, Codex r10 content + r7 general).
//   started      a month plan only started is "Started", never "Done" (write-this-months-posts)
//   rules        How IDA did this says what the card says when a request is over the Always limit (chase-late-invoices)
//   asking       a quote card that still asks for the customer is "Waiting for your answer, nothing saved yet" (make-a-quote)
//   once         each piece's show card is drawn once, the latest (notes-then-answers: the draft appeared twice)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readPart, collapseRepeatedShows } from "../src/lib/argusDo.ts";
import { rulesFollowed, overOfTurns } from "../src/lib/idaWork.ts";
import { routesOfTurn, STATUS_WORDS } from "../src/lib/idaRouting.ts";

const ID = "11111111-1111-1111-1111-111111111111";
const ID2 = "22222222-2222-2222-2222-222222222222";

test("ask-ida-pass6-1209 started: a done part marked started reads as started; an ordinary one does not", () => {
  const a = readPart({ type: "done", summary: "ARION is planning December 2026 now.", links: [], undo: null, ok: true, started: true });
  assert.equal(a.started, true);
  assert.equal(readPart({ type: "done", summary: "x", links: [], undo: null, ok: true }).started, undefined);
  assert.equal(readPart({ type: "done", summary: "x", links: [], undo: null, ok: false, started: true }).started, undefined, "a refusal is never Started");
  const src = readFileSync(new URL("../src/components/argus/do/ArgusDoParts.tsx", import.meta.url), "utf8");
  assert.match(src, /part\.started \? "Started\."/);
});

const REQ = { id: "a1", kind: "send.invoice_reminder", tool: "send_invoice_reminders", title: "Send 12 payment reminders", bullets: [], previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: { maxPerDay: 14 }, askedBy: null, over: { limit: 10, size: 14, onCard: 12, before: 2 } };
const RULES = [{ kind: "send.invoice_reminder", label: "Send payment reminders", mode: "always", limit: { maxPerDay: 10 }, setBy: null, setAt: null, default: true }];

test("ask-ida-pass6-1209 rules: the rule line says 14 against 10 a day and that IDA asked", () => {
  const turns = [{ from: "argus", parts: [{ type: "permission", request: REQ }] }];
  const over = overOfTurns(turns);
  assert.deepEqual(over["send.invoice_reminder"], REQ.over);
  const [line] = rulesFollowed(["send.invoice_reminder"], RULES, over);
  assert.match(line.words, /Always, up to 10 a day/);
  assert.match(line.words, /came to 14 today \(12 on the card \+ 2 already sent today\), over that limit of 10, so IDA asked you first/);
  const [plain] = rulesFollowed(["send.invoice_reminder"], RULES);
  assert.doesNotMatch(plain.words, /asked you first/);
});

test("ask-ida-pass6-1209 asking: a quote card still asking for the customer is not 'Waiting for your OK'", () => {
  const card = (kind) => ({ type: "card", card: { id: "c1", job: "proposal", kind, lead: "", options: [], picked: null, fields: [], items: [], lines: [], totals: [], suggestion: null, quote: null, theme: null, note: null, problem: null, usage: null, open: { label: "Open", href: "/app/services/oliver_quotes" }, map: null, words: {} } });
  assert.equal(routesOfTurn([card("customer_pick")])[0].status, "asking");
  assert.equal(routesOfTurn([card("draft")])[0].status, "waiting");
  assert.match(STATUS_WORDS.asking, /nothing saved yet/);
});

const show = (id, items, list = false) => ({ type: "content_action", id, month: "2026-12", roles: ["arion.blog"], action: "show", items, refs: ["T1"], change: null, date: null, answers: null, words: "Shown", ...(list ? { list: true } : {}) });

test("ask-ida-pass6-1209 once: an earlier show card for a piece a later one shows again is one line; others stay", () => {
  const entries = [
    { from: "you", text: "put the article in the chat" },
    { from: "argus", parts: [show("s1", [ID])] },
    { from: "argus", parts: [show("s2", [ID, ID2], true)] },
    { from: "you", text: "again" },
    { from: "argus", parts: [show("s3", [ID])] },
  ];
  const out = collapseRepeatedShows(entries);
  assert.equal(out[1].parts[0].type, "text", "the earlier full card is collapsed");
  assert.equal(out[2].parts[0].type, "content_action", "a list card is a different drawing: kept");
  assert.equal(out[4].parts[0].type, "content_action", "the latest is drawn");
  assert.equal(collapseRepeatedShows([entries[1]])[0].parts[0].type, "content_action", "a single card is never collapsed");
  const asked = { ...show("q1", [ID]), action: "questions" };
  const out2 = collapseRepeatedShows([{ from: "argus", parts: [show("s4", [ID])] }, { from: "argus", parts: [asked] }]);
  assert.equal(out2[0].parts[0].type, "text", "a whole-piece questions card draws the same piece: the earlier show card is one line");
  assert.equal(out2[1].parts[0].type, "content_action");
  const one = { ...asked, question: 2 };
  assert.equal(collapseRepeatedShows([{ from: "argus", parts: [show("s5", [ID])] }, { from: "argus", parts: [one] }])[0].parts[0].type, "content_action", "one question at a time is a different card");
});

import { monthState } from "../src/lib/contentState.ts";
test("ask-ida-pass6-1209 held: the content state sent to IDA carries a held draft's words, only while it is held", () => {
  const item = { item_id: ID, role_key: "arion.blog", status: "drafted", draft_status: "escalated", draft_title: "Lawn Science", topic: "t", planned_at: "2026-12-16T15:00:00.000Z", questions: [], draft_held: [{ words: "we noticed it", where: "the post", fix: "Write it as general advice." }] };
  assert.deepEqual(monthState([item], "America/Chicago")[0].held, [{ words: "we noticed it", where: "the post", fix: "Write it as general advice." }]);
  assert.equal(monthState([{ ...item, draft_status: "pending" }], "America/Chicago")[0].held, undefined);
});
