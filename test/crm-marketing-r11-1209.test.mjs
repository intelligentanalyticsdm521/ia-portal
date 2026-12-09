// Codex r11 (9 Dec 2026): the hold alert next to Save carries the match's buttons, the same answers the cards write.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { holdChoices, holdReason, matchId } from "../src/lib/customers/duplicateModel.ts";

const email = { kind: "person", case: "already_customer", slot: "person", id: 11, name: "Jordan Price", matched_on: "email" };
const phone = { kind: "person", case: "same_phone", slot: "person", id: 22, name: "Pat Phonecheck", matched_on: "phone" };

test("the hold alert has Add these details, Keep both and Open, with the pressed state Save reads", () => {
  const c = holdChoices([email, phone], {});
  assert.deepEqual(c.map((x) => x.label), ["Add these details to Jordan", "Open Jordan", "Keep both"]);
  assert.equal(c[0].key, matchId(email));
  assert.equal(c[0].answer, "use");
  assert.equal(c[1].to, "/app/services/spark_contacts?contactId=11");
  assert.equal(c[2].pressed, true, "same phone starts on Keep both");
  assert.equal(holdChoices([email], { [matchId(email)]: "use" })[0].pressed, true);
  assert.ok(!/at the top of the form/.test(holdReason([email], {}, new Set([matchId(email)]), true)));
});

test("the alert's buttons write through pressAnswer, and the top card shows the pressed state", () => {
  const d = fs.readFileSync(new URL("../src/components/customers/AddCustomerDrawer.tsx", import.meta.url), "utf8");
  assert.match(d, /data-testid="add-dup-hold-choices"/);
  assert.match(d, /else if \(c\.answer\) pressAnswer\(c\.key, c\.answer\)/);
  assert.match(d, /aria-pressed=\{answers\[matchId\(m\)\] === "use"\}/);
});
