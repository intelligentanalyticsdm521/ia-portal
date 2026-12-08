// test/sender-header.test.mjs — D-SENDERS-HEADER-COUNT (PBP-46, 29 Nov 2026): the line under "Sender setup"
// counts the sending addresses and the ones ready to send, and says the cold email domain's state, instead of
// counting sender domains and calling them senders ("0 senders · 0 ready to send" above a cold domain marked
// Ready to send). On a phone the list is above the detail, so the hint says "above".
//
// MUTATION CHECK (29 Nov 2026): counting `list` (the domains) again in SparkSenderDomainsPage -> "the page
// reads the helper" RED; restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { senderHeaderLine, coldDomainReady, pickSenderHint } from "../src/lib/senderHeader.ts";

test("the header counts addresses and the ready ones, and names the cold email domain's state", () => {
  const cold = { domain: { domain: "summitlawn-mail.example", status: "active" }, mailboxes: [{ address: "a@x" }, { address: "b@x" }] };
  assert.equal(senderHeaderLine([], cold), "0 sending addresses · 0 ready to send · cold email ready, 2 mailboxes (not counted above)");
  assert.equal(senderHeaderLine([{ domain_status: "verified" }, { domain_status: "pending" }], null), "2 sending addresses · 1 ready to send");
  assert.equal(senderHeaderLine([{ domain_status: "verified" }]), "1 sending address · 1 ready to send");
  assert.match(senderHeaderLine([], { domain: { domain: "x.example", status: "pending" }, mailboxes: [] }), /cold email setting up$/);
  assert.equal(coldDomainReady(null), false);
});

test("the empty detail's hint follows where the list is", () => {
  assert.equal(pickSenderHint(true), 'Pick a sender on the left, or click "Add sender".');
  assert.equal(pickSenderHint(false), 'Pick a sender above, or click "Add sender".');
});

test("the page reads the helper, not the domain count", () => {
  const page = readFileSync(new URL("../src/pages/spark/SparkSenderDomainsPage.tsx", import.meta.url), "utf8");
  assert.match(page, /const subtitle = senderHeaderLine\(senders, coldState\);/);
  assert.doesNotMatch(page, /\$\{list\.length\} sender\$\{/);
  assert.match(page, /\{pickSenderHint\(listBeside\)\}/);
  assert.doesNotMatch(page, /Set up sending/);
});
