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
  assert.match(d, /else if \(c\.answer\) pressAnswer\(c\.key, c\.answer, true\)/);
  assert.match(d, /aria-pressed=\{answers\[matchId\(m\)\] === "use"\}/);
});

test("Saved after using an existing record: the headline names that record and lists what was added", async () => {
  const { usedHeadline, usedDetailsLines } = await import("../src/lib/customers/addCustomerModel.ts");
  assert.equal(usedHeadline("Drew Zzfive"), "Added to Drew Zzfive. No new contact was made.");
  const s = { person: { first: "Jordan", last: "Price", title: "", emails: [{ label: "Personal", value: "drew@example.com" }], phones: [{ label: "Mobile", value: "5550142" }] } };
  const lines = usedDetailsLines({ name: "Drew Zzfive", email: "drew@example.com", phone: null }, s);
  assert.ok(lines.includes("Added: phone 555-0142"));
  assert.ok(lines.includes("The name you typed (Jordan Price) was not added."));
  const none = usedDetailsLines({ name: "Drew Zzfive", email: "drew@example.com", phone: "(515) 555-0142" }, s);
  assert.ok(none.includes("Drew already had these details."));
  const d = fs.readFileSync(new URL("../src/components/customers/AddCustomerDrawer.tsx", import.meta.url), "utf8");
  assert.match(d, /usedHeadline\(saved\.name \|\| ""\)/);
});
