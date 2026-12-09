// Codex r10 (9 Dec 2026): an email match answered by the inline card plus a phone match answered by the foot card;
// Save must never say "Choose an answer in the box above" for a match that box does not draw.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { holdReason, holdIsInline, footerMatches, inlineMatchWords, matchId, answerOf } from "../src/lib/customers/duplicateModel.ts";

const email = { kind: "person", case: "already_customer", slot: "person", id: 11, name: "Drew Zzfive", matched_on: "email", email: "drew.zzfive@example.com" };
const phone = { kind: "person", case: "same_phone", slot: "person", id: 22, name: "Pat Phonecheck", matched_on: "phone", phone: "555-0142" };
const all = new Set([matchId(email), matchId(phone)]);

test("every match the hold needs is drawn exactly once, and the hold points at the card that has its button", () => {
  const matches = [email, phone];
  const foot = footerMatches(matches, true);
  for (const m of matches) {
    const drawn = (inlineMatchWords(m) ? 1 : 0) + (foot.includes(m) ? 1 : 0);
    assert.equal(drawn, 1, `${m.name} drawn ${drawn} times`);
  }
  // The phone match starts on "Keep both people" (what the foot card shows pressed); the email match needs its own press.
  assert.equal(answerOf(phone, {}), "keep_both");
  const why = holdReason(matches, {}, all, true);
  assert.match(why, /Drew Zzfive is already in your contacts\. Press "Add these details to Drew" at the top of the form/);
  assert.ok(!/Choose an answer in the box above/.test(why));
  assert.equal(holdIsInline(matches, {}, true), true);
  assert.equal(holdIsInline(matches, {}, false), false);
});

test("answered through the card that shows each, nothing holds Save", () => {
  const answers = { [matchId(email)]: "use", [matchId(phone)]: "keep_both" };
  assert.equal(holdReason([email, phone], answers, all, true), null);
  assert.equal(holdIsInline([email, phone], answers, true), false);
});

test("New contact scrolls to the inline card when that is what holds Save", () => {
  const d = fs.readFileSync(new URL("../src/components/customers/AddCustomerDrawer.tsx", import.meta.url), "utf8");
  assert.match(d, /holdIsInline\(found, live, inlineOn\) \? document\.querySelector\('\[data-testid="add-inline-match"\]'\)/);
});
