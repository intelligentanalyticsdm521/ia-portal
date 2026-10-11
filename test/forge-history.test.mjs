// HESTIA History tab: one plain sentence per change (src/pages/forge/forgeHistory.ts).
// Click test 2026-10-10: a merge read "merged from Wren (#20614) to Merged in
// Wren (#20614): ...", a cleared flag read "review_cleared needs_review from 1
// to 0", and a gift's funds read "to 4:15, 2:10".
//
// MUTATION-TESTED (each broken on purpose, the catching assertion named):
//   · 'merged' falls through to the from/to wording        -> "a merge reads as the sentence it was recorded as"
//   · hideValues ignored                                     -> "an id-valued field never shows the ids"
//   · the History tab goes back to printing a.action         -> "the History tab prints the sentence, never the codes"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describeActivity, historyMoney } from "../src/pages/forge/forgeHistory.ts";

const row = (action, field_name = null, old_value = null, new_value = null) => ({ action, field_name, old_value, new_value });

test("a merge reads as the sentence it was recorded as", () => {
  assert.equal(
    describeActivity(row("merged", null, "Wren Merge-Test (#20614)", "Merged in Wren Merge-Test (#20614): 1 donation moved here; filled in: phone")),
    "merged in Wren Merge-Test (#20614): 1 donation moved here; filled in: phone");
  assert.equal(describeActivity(row("merged_into", null, null, "Merged into Wren Mergetest (#20613) and archived")),
    "merged into Wren Mergetest (#20613) and archived");
});

test("codes never reach the screen", () => {
  assert.equal(describeActivity(row("review_cleared", "needs_review", "1", "0")), 'confirmed this record and cleared "Needs review"');
  assert.equal(describeActivity(row("created")), "created this record");
  assert.equal(describeActivity(row("created", null, null, "imported")), "added this record from an import");
  assert.equal(describeActivity(row("created", null, null, "client #20666")), "created this record for client #20666",
    "a person made by saving a client says which client");
  assert.equal(describeActivity(row("linked", null, null, "volunteer #12")), "linked volunteer #12 to this record");
  assert.equal(describeActivity(row("note_added")), "added a note");
  assert.equal(describeActivity(row("archived")), "archived this record");
  assert.equal(describeActivity(row("something_new", "some_field")), "something new some field");
});

test("a field change names the field and both values", () => {
  assert.equal(describeActivity(row("updated", "phone", "515-555-0100", "515-555-0101"), "Phone"),
    "changed Phone from 515-555-0100 to 515-555-0101");
  assert.equal(describeActivity(row("updated", "phone", null, "515-555-0101"), "Phone"), "set Phone to 515-555-0101");
  assert.equal(describeActivity(row("updated", "phone", "515-555-0100", ""), "Phone"), "cleared Phone (was 515-555-0100)");
  assert.equal(describeActivity(row("updated", "Preferred language", null, "Spanish")), "set Preferred language to Spanish",
    "a field of your own is recorded under its own name");
});

test("a day and an amount read as words, not as stored (found clicking 11 Oct)", () => {
  assert.equal(describeActivity(row("updated", "meeting date", null, "2026-10-29")), "set meeting date to Oct 29, 2026");
  assert.equal(describeActivity(row("updated", "start_date", "2026-01-05", "2026-02-01"), "Start"),
    "changed Start from Jan 5, 2026 to Feb 1, 2026");
  assert.equal(describeActivity(row("updated", "value_amount", "400", "300"), "Value", { words: historyMoney }),
    "changed Value from $400.00 to $300.00");
  assert.equal(describeActivity(row("updated", "phone", null, "515-555-0101"), "Phone"), "set Phone to 515-555-0101",
    "only a whole day reads as a date");
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /: fdef\?\.type === 'money' \? historyMoney : undefined;/);
});

test("an id-valued field never shows the ids", () => {
  const line = describeActivity(row("updated", "assigned_user_id", null, "3771FFE9-465F-42CF-868F-AB5F713BEBFF"), "Assigned to", { hideValues: true });
  assert.equal(line, "changed who this is assigned to");
  assert.equal(describeActivity(row("updated", "assigned_user_id", "3771FFE9", null), "Assigned to", { hideValues: true }), "took the assignment off");
  assert.doesNotMatch(line, /3771FFE9/);
});

test("a gift's funds read as fund names; the old id form never shows", () => {
  assert.equal(describeActivity(row("updated", "designations", null, "Building Fund $15.00, Client Assistance $10.00")),
    "placed this gift in Building Fund $15.00, Client Assistance $10.00");
  assert.equal(describeActivity(row("updated", "designations", null, "4:15, 2:10")), "changed which funds this gift is in");
});

test("the History tab prints the sentence, never the codes", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /describeActivity\(a, fdef\?\.label, \{ hideValues: idValued, words \}\)/);
  assert.doesNotMatch(modal, /\{a\.action\}/, "the raw action code is not printed");
  assert.doesNotMatch(modal, />from \{a\.old_value\}/, "no bare from/to around a sentence");
});

/* Phase 3, stream B: documents on a record (D10) and board review (D11).
   MUTATION-TESTED: 'board_decision' falls through to the default wording -> "a board decision applied to an award says where it came from";
   'document_added' falls through -> "documents and board-review steps read as sentences". */
test("documents and board-review steps read as sentences", () => {
  assert.equal(describeActivity(row("document_added", null, null, "Signed lease.pdf")), "added the document “Signed lease.pdf”");
  assert.equal(describeActivity(row("document_archived", null, null, "Signed lease.pdf")), "archived the document “Signed lease.pdf”");
  assert.equal(describeActivity(row("document_restored", null, null, "Signed lease.pdf")), "brought back the document “Signed lease.pdf”");
  assert.equal(describeActivity(row("award_added", null, null, "A-12 for Robin Vale")), "put A-12 for Robin Vale on this review");
  assert.equal(describeActivity(row("award_removed", null, null, "A-12 for Robin Vale")), "took A-12 for Robin Vale off this review");
  assert.equal(describeActivity(row("review_opened", null, null, "4")), "opened this review for the board's decisions");
  assert.equal(describeActivity(row("decision_recorded", "A-12 for Robin Vale", null, "Approved, $2,000.00")),
    "recorded the board's decision on A-12 for Robin Vale: Approved, $2,000.00");
  assert.equal(describeActivity(row("decision_recorded", "A-12 for Robin Vale", "Approved, $1,800.00", "Declined")),
    "changed the board's decision on A-12 for Robin Vale from Approved, $1,800.00 to Declined");
  assert.equal(describeActivity(row("review_decided", null, null, "2 approved, 1 declined, 1 deferred")),
    "marked this review decided (2 approved, 1 declined, 1 deferred)");
  assert.equal(describeActivity(row("review_applied", null, null, "2 approved, 1 declined, 1 deferred")),
    "applied the board's decisions to the awards (2 approved, 1 declined, 1 deferred)");
  assert.equal(describeActivity(row("updated", "title", "October", "October meeting")), "changed title from October to October meeting");
  for (const a of ["document_added", "document_archived", "document_restored", "award_added", "award_removed", "review_opened",
    "decision_recorded", "review_decided", "review_applied", "board_decision"]) {
    assert.doesNotMatch(describeActivity(row(a, "A-1 for X", null, "Y")), /_/, `${a} never shows its code`);
  }
});

test("a board decision applied to an award says where it came from", () => {
  assert.equal(describeActivity(row("board_decision", "October board meeting", null, "Approved, $2,000.00")),
    "applied the board's decision from “October board meeting”: Approved, $2,000.00");
  assert.equal(describeActivity(row("board_decision", null, null, "Deferred")), "applied the board's decision: Deferred");
  assert.equal(describeActivity(row("updated", "value_amount", "2500", "2000"), "Value"), "changed Value from 2500 to 2000");
});

/* ── a changed reference reads by name (found clicking, 10 Oct 2026) ── */
test("a moved record is named, not numbered; same names add their numbers; a hidden one is 'another client'", () => {
  const row = (extra) => ({ action: "updated", field_name: "client_id", old_value: "20939", new_value: "21241", ...extra });
  assert.equal(describeActivity(row({ old_label: "Moss Testcase", new_label: "Wren Doortest" }), "Client"),
    "changed Client from Moss Testcase to Wren Doortest");
  assert.equal(describeActivity(row({ old_label: "Moss Testcase", new_label: "Moss Testcase" }), "Client"),
    "changed Client from Moss Testcase (#20939) to Moss Testcase (#21241)");
  assert.equal(describeActivity(row({ old_label: null, new_label: "Wren Doortest" }), "Client"),
    "changed Client from another client to Wren Doortest");
  assert.equal(describeActivity({ action: "updated", field_name: "provider_id", old_value: "7", new_value: "9", old_label: null, new_label: "Acme" }, "Provider"),
    "changed Provider from #7 to Acme");
  assert.equal(describeActivity({ action: "updated", field_name: "client_id", old_value: null, new_value: "21241", old_label: null, new_label: "Wren Doortest" }, "Client"),
    "set Client to Wren Doortest");
  // no labels at all (an older API): unchanged behaviour
  assert.equal(describeActivity({ action: "updated", field_name: "status", old_value: "Active", new_value: "Closed" }, "Status"),
    "changed Status from Active to Closed");
});
