// test/ask-argus-bound-draft.test.mjs - the chat sees the business's drafts
// (D-CHAT-CANT-SEE-DRAFTS, 27 Oct 2026). A chat bound to a draft it did not
// write (the one-time "Content" project chats; a draft opened from Needs you)
// sends that draft with no offer, so the owner's answers change THAT draft;
// LUMEN's "which one?" and "Ask me your questions" come back as buttons.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { researchBody, waitingDraft, normalizeAnswer, ANSWER_SUGGESTIONS_MAX } from "../src/lib/askArgus.ts";

const OUT = "e5253aac-f142-4185-aca0-3f16fcd815cd";
const chatOf = (messages) => ({ id: "chat_1", title: "t", project_id: null, context: null, messages, created_at: "", updated_at: "" });
const bound = {
  id: "m_open", from: "argus", at: "2026-10-27T12:00:00Z", text: "Here is the draft.\n\nPart 1 words.",
  draft: { text: "Part 1 words.", title: "Nature breaks", where: null, refs: [OUT], role_key: "arion.blog" },
  suggestions: ["Ask me your questions for this piece. Don't change the words yet."],
};

test("MUTATION guard: a bound chat (the draft's ids and role, no offer) sends that draft with action_id null", () => {
  const chat = chatOf([bound]);
  assert.deepEqual(waitingDraft(chat), { role_key: "arion.blog", output_id: OUT, action_id: null });
  assert.deepEqual(researchBody("1. Gray's Lake. 2. I stopped checking email.", chat, null).draft, { role_key: "arion.blog", output_id: OUT, action_id: null });
});

test("once LUMEN offers the yes, the offer is sent; a yes that went through ends it; a draft with no role is not bound", () => {
  const offered = { ...bound, id: "m_2", action: { id: "wa1.x.y", label: "Approve the blog post", words: "w", ask: "a", agent: "arion", role: "arion.blog", path: null, body: null, done: false, state: "asking" } };
  assert.deepEqual(waitingDraft(chatOf([bound, offered])), { role_key: "arion.blog", output_id: OUT, action_id: "wa1.x.y" });
  assert.equal(waitingDraft(chatOf([bound, { ...offered, action: { ...offered.action, state: "done" } }])), null);
  assert.equal(waitingDraft(chatOf([{ ...bound, draft: { ...bound.draft, role_key: null } }])), null);
  assert.equal(waitingDraft(chatOf([{ id: "m", from: "argus", at: "", text: "plain answer" }])), null);
});

test("an answer's suggestions come back as buttons (strings only, capped)", () => {
  const a = normalizeAnswer({ answer: "2 drafts could be the one you mean. Which one?", suggestions: ['Open "A"', 'Open "B"', 7, "", "x".repeat(300)] });
  assert.deepEqual(a.suggestions, ['Open "A"', 'Open "B"']);
  const many = normalizeAnswer({ answer: "list", suggestions: Array.from({ length: 10 }, (_, i) => `Open "${i}"`) });
  assert.equal(many.suggestions.length, ANSWER_SUGGESTIONS_MAX);
  assert.deepEqual(normalizeAnswer({ answer: "plain" }).suggestions, []);
});

test("SOURCE-PINNED: the page keeps a research answer's suggestions on the message, where the buttons send their words", () => {
  const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");
  assert.match(page, /suggestions: answer\.suggestions\.length \? answer\.suggestions : undefined/);
  assert.match(page, /onAsk=\{\(q\) => void send\(q\)\}/);
});
