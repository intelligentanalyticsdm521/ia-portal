// test/conversation-chip-counts-unread.test.mjs - D-CONVERSATIONS-CHIP-ZERO-WITH-CHATS-LISTED (page-by-page
// pre-walk, third pass): CRM & Marketing > Outreach > Conversations read "Website chats (0)" while two website
// chats were listed. The LUMEN counts endpoint (conversationsInbox.js /conversations/inbox/counts ->
// inbox.unreadCounts) is correct: it counts UNREAD per kind. The Portal drew that unread number as if it were
// the total. Fix: the chip shows a number only when something is unread, and says "unread".
// MUTATION-TESTED: kindChipLabel always drawing the number -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kindChipLabel } from "../src/lib/conversationChips.ts";

test("zero unread draws no number, so it never reads as 'none exist'", () => {
  assert.equal(kindChipLabel("Website chats", 0), "Website chats");
  assert.equal(kindChipLabel("Website chats", null), "Website chats");
});
test("unread chats say unread", () => {
  assert.equal(kindChipLabel("Texts", 3), "Texts (3 unread)");
});
test("the page draws its kind chips through it", () => {
  const src = readFileSync(new URL("../src/pages/spark/SparkConversationsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /kindChipLabel\(/);
  assert.doesNotMatch(src, /counts\.chat : counts\.call\}\)` : ""/);
});
