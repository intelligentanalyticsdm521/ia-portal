// What happened to the person behind a saved client or volunteer, said on the
// record (src/pages/forge/forgePersonOutcome.ts). Click test 2026-10-10:
// creating client "Wren Mergetest" beside an existing person of that name
// flagged a possible duplicate and the screen said nothing.
//
// MUTATION-TESTED (each broken on purpose, the catching assertion named):
//   · the created+needs_review branch returns null            -> "a possible duplicate is said, with what to do"
//   · the merged branch drops the person's name               -> "a record joined to an existing person names that person"
//   · the page stops passing the sentence to the record       -> "the new record opens with the sentence"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { personOutcomeNotice } from "../src/pages/forge/forgePersonOutcome.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), rel), "utf8");

test("a possible duplicate is said, with what to do", () => {
  const said = personOutcomeNotice({
    person_id: 21070, action: "created", needs_review: true, review_kind: "same_name_only",
    review_reason: "Same name as Wren Mergetest — may be the same person",
    candidates: [{ person_id: 20613, full_name: "Wren Mergetest", matched_on: "name", mergeable: false }],
  }, "client");
  assert.equal(said, "Same name as Wren Mergetest — may be the same person. A separate person was added for this client; if it is the same person, open People and merge the two.");
});

test("a record joined to an existing person names that person and what matched", () => {
  const said = personOutcomeNotice({
    person_id: 20613, action: "merged", needs_review: false,
    candidates: [{ person_id: 20613, full_name: "Wren Mergetest", matched_on: "email", mergeable: true }],
  }, "volunteer");
  assert.equal(said, "This volunteer was linked to the existing person Wren Mergetest (#20613) in People - the email address matched, so it shares their gifts, roles and notes.");
  const flagged = personOutcomeNotice({
    person_id: 7, action: "merged", needs_review: true,
    review_reason: "Merged with the client record for Ana Ruiz, but the two carry different phone numbers (1 and 2) — confirm which is current",
    candidates: [{ person_id: 7, full_name: "Ana Ruiz", matched_on: "email", mergeable: true }],
  }, "volunteer");
  assert.match(flagged, /Ana Ruiz \(#7\)/);
  assert.match(flagged, /Check it: Merged with the client record for Ana Ruiz, .* confirm which is current\.$/);
});

test("nothing to say is null, so no empty banner", () => {
  assert.equal(personOutcomeNotice(null, "client"), null);
  assert.equal(personOutcomeNotice({ person_id: 1, action: "created", needs_review: false, candidates: [] }, "client"), null);
  assert.equal(personOutcomeNotice({ person_id: 1, updated: ["phone"], conflicts: [] }, "client"), null);
});

test("an edit the person kept its own value for says which field and why", () => {
  assert.equal(personOutcomeNotice({ person_id: 1, updated: [], conflicts: ["phone", "email"] }, "client"),
    "Saved. The phone and email on the person in People came from another record, so it was left as it was and the person is flagged for review.");
});

test("the new record opens with the sentence; an edit shows its own", () => {
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(page, /personOutcomeNotice\(r\?\.person, cfg\.singular\.toLowerCase\(\)\)/);
  assert.match(page, /notice=\{personNote && personNote\.id === openRecordId \? personNote\.text : null\}/);
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /setEditNote\(personOutcomeNotice\(r\?\.person, cfg\.singular\.toLowerCase\(\)\)\)/);
  assert.match(modal, /\{editNote \?\? notice\}/);
});

test("an edit made from the list's Edit button says what happened to the person too (found clicking 11 Oct)", () => {
  const page = read("src/pages/forge/ForgeEntityPage.tsx");
  /* The update's answer is read, not thrown away, and a sentence opens the record with it. */
  assert.match(page, /const r = await updateEntityRow\(p, entity, id, values\);/);
  assert.match(page, /if \(said\) \{ setPersonNote\(\{ id: String\(id\), text: said \}\); return id; \}/);
  assert.doesNotMatch(page, /if \(id\) \{ await updateEntityRow\(p, entity, id, values\); return null; \}/);
});

test("the review banner never claims a record came from the migration", () => {
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  const banner = modal.slice(modal.indexOf("This record needs review"));
  const words = banner.slice(0, banner.indexOf("</p>", banner.indexOf("records the decision")));
  assert.doesNotMatch(words.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /migration/i, "the shown words say nothing about a migration");
  assert.match(words, /then mark it\s+reviewed/);
});

test("after an edit the record says Saved., and the notice it opened with goes", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /const r = await withParams\(\(p\) => updateEntityRow\(p, entity, recordId, values\)\);\s*setSaved\('Saved\.'\);/);
  assert.match(modal, /\{\(editNote \?\? \(saved \? null : notice\)\) && \(/, "the opening notice is not shown once saved");
  assert.match(modal, /\{saved && !editNote && \(/);
  assert.match(modal, /useEffect\(\(\) => \{ setSaved\(null\); setEditNote\(null\); \}, \[entity, recordId\]\);/, "another record starts clean");
});

test("a step taken on the record clears an earlier edit's Saved., so only one notice shows", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /overviewTop\?\.\(row, \(\) => \{ setSaved\(null\); setEditNote\(null\); setRefreshKey/);
});

test("Mark reviewed says it worked, in a sentence", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /setSaved\('Marked reviewed\. The flag is cleared, and the decision is in Notes\.'\);/);
  /* ...and the list behind loses its "Needs review" chip at once (clicked 31 Oct, Test 27.9). */
  assert.match(modal, /setSaved\('Marked reviewed\.[^']*'\);\s*setRefreshKey\(\(k\) => k \+ 1\);\s*\/\*[^*]*\*\/\s*onChanged\?\.\(\);/);
});

/* Every related tab says its record saved, not only the tabs with Archive:
   a new Service closed in silence (clicked 31 Oct, book Test 28.8). */
test("a record added or changed from any tab says it saved", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.doesNotMatch(modal, /\?\.archive\) \{\s*setChildNote/);
  assert.match(modal, /createEntityRow\(p, creating\.entity, \{ \.\.\.creating\.initial, \.\.\.values \}\)\);\s*setChildNote\(\{ entity: creating\.entity, text: `\$\{cfgOf\(creating\.entity\)\.singular\} saved\.` \}\);/);
});
