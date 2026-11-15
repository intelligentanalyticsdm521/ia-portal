// GATE D parity (WORK_PROCESS section 9; memory feedback_rewrite_parity_gate): Ask your business
// adds the chat settings to SPARK > Leads > Lead sources > Website chat, so nothing the card did
// before 15 Nov 2026 may be dropped. The rows are read from the card's code as it was
// (src/pages/spark/SparkLeadSourcesPage.tsx lines 620 to 825 at 198d8830, and
// components/spark/ChatWorkflowCard.tsx). Every row is PORT. This file fails while any row is
// missing, and the list is checked against the checks so a row cannot be dropped quietly.
//
// From the code, not the scope's list: the card has no rename (the scope's "add / rename /
// remove" names LUMEN's PATCH route, which the Portal has never called), so rename is not a row.
// The bubble's own rows are pinned in rv-lumen test/chat-parity-gate-d.test.mjs.
//
// MUTATION-CHECKED (15 Nov 2026): the visitor-emails switch taken off the card -> "the
// visitor-emails switch" fails; restored.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const PAGE = fs.readFileSync(new URL("../src/pages/spark/SparkLeadSourcesPage.tsx", import.meta.url), "utf8");
const CARD = fs.readFileSync(new URL("../src/components/spark/ChatWorkflowCard.tsx", import.meta.url), "utf8");

const PARITY = {
  "the per-site on/off switch": () => {
    assert.match(PAGE, /aria-label=\{`Website chat on \$\{name\}`\}/);
    assert.match(PAGE, /await put\(`\/api\/v1\/chat\/sites\/\$\{site\.site_id\}`, \{ enabled \}\)/);
  },
  "add a website we do not host": () => {
    assert.match(PAGE, /\+ Add a website we do not host/);
    assert.match(PAGE, /await post\("\/api\/v1\/chat\/sites", \{ label: newSite\.label\.trim\(\)/);
  },
  "remove a website we do not host": () => {
    assert.match(PAGE, /await del\(`\/api\/v1\/chat\/sites\/\$\{site\.site_id\}`\)/);
    assert.match(PAGE, /onClick=\{\(\) => removeChatSite\(site\)\}/);
  },
  "the paste line and Copy": () => {
    assert.match(PAGE, /\{site\.snippet\}/);
    assert.match(PAGE, /copiedSnippet === site\.site_id \? "Copied" : "Copy"/);
  },
  "the We host this tag": () => assert.match(PAGE, /We host this/),
  "last changed by": () => assert.match(PAGE, /last changed by \$\{site\.updated_by\}/),
  "the visitor-emails switch": () => assert.match(PAGE, /<ChatVisitorEmailsSwitch\s/),
  "the chat workflow card": () => {
    assert.match(PAGE, /<ChatWorkflowCard/);
    assert.match(CARD, /export function ChatWorkflowCard/);
  },
  "Your own tools": () => {
    assert.match(PAGE, /<ChatOwnTools/);
    assert.match(CARD, /export function ChatOwnTools/);
  },
  "the hours as the bubble shows them": () => assert.match(PAGE, /Your hours, as the bubble shows them/),
  "what we answer with, straight away": () => assert.match(PAGE, /What we answer with, straight away/),
  "every chat is a lead in the inbox": () => assert.match(PAGE, /Every chat becomes a lead the moment somebody asks a real question/),
};

for (const [row, check] of Object.entries(PARITY)) {
  test(`parity: ${row}`, () => check());
}

test("parity: the new settings sit under each website, beside every row above (none replaced)", () => {
  assert.match(PAGE, /<WebsiteChatSettings/);
  const at = (re) => PAGE.search(re);
  assert.ok(at(/<WebsiteChatSettings/) < at(/\{site\.snippet && \(/), "the settings come before the paste line, inside the website's row");
  assert.ok(at(/<ChatVisitorEmailsSwitch\s/) < at(/<WebsiteChatSettings/), "the visitor-emails switch is still in the row");
});

test("parity: the list holds twelve rows (a row cannot be dropped quietly)", () => {
  assert.equal(Object.keys(PARITY).length, 12);
});
