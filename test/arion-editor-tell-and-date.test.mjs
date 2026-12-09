// test/arion-editor-tell-and-date.test.mjs - the Needs you post editor's
// "When it goes out" and "Tell ARION what to change" (Brandon's approved
// mockup, 31 Oct 2026, SCOPE_ARION_EDITOR_TELL_AGENT_AND_DATE_2026-10-31).
//
// Pins the pure half (src/lib/draftPreview.ts): which rows get the boxes, which
// get a date and of which kind, the "Was ..." line, what the two buttons send
// and where. Plus source pins that the editor, the card, the composer and the
// blog editor are wired to them, with the mockup's own words.
//
// Mutation made once, the named test red, then restored (31 Oct 2026):
//   M1  canKeepAndWrite `box?.mode === "planned"` -> `true`
//       -> "only a planned post has a slot to give" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  TELL_WORDS, answerWords, arionKeepPath, arionPlanItemPath, arionRewritePath, canKeepAndWrite, canTellArion,
  samePickerTime, tellBody, wasLine, whenBoxOf,
} from "../src/lib/draftPreview.ts";
import { decidePathOk } from "../src/lib/team.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const OUT = "d4444444-4444-4444-8444-444444444444";
const ITEM = "c3333333-3333-4333-8333-333333333333";

const planned = {
  source: "arion", product: "arion", id: OUT, status: "proposed",
  decide: { approve: { path: `/arion/content-agent/queue/${OUT}/approve`, label: "Approve and schedule", when: "planned" } },
  plan: { item_id: ITEM, planned_at: "2026-11-26T23:00:00.000Z", time_zone: "America/Chicago", label: "Thursday Capability" },
};
const unplannedSocial = { ...planned, plan: null, decide: { approve: { path: "/arion/x", label: "Approve and schedule", when: "schedule" } } };
const unplannedBlog = { ...planned, plan: null, decide: { approve: { path: "/arion/x", label: "Approve" } } };

test("When it goes out: a planned post moves its plan row on the business clock; an unplanned social post sets the card's time; an unplanned blog post has none", () => {
  assert.deepEqual(whenBoxOf(planned, "social"), { mode: "planned", itemId: ITEM, plannedAt: "2026-11-26T23:00:00.000Z", timeZone: "America/Chicago" });
  assert.deepEqual(whenBoxOf(planned, "blog").mode, "planned");
  assert.deepEqual(whenBoxOf(unplannedSocial, "social"), { mode: "schedule" });
  assert.equal(whenBoxOf(unplannedBlog, "blog"), null);
  assert.equal(whenBoxOf({ ...planned, plan: { planned_at: "2026-11-26T23:00:00.000Z" } }, "blog"), null, "an older server without the row id draws no date box");
});

test("Tell ARION what to change: only an ARION blog or social draft still waiting for the owner", () => {
  assert.equal(canTellArion(planned, "social"), true);
  assert.equal(canTellArion(unplannedBlog, "blog"), true);
  assert.equal(canTellArion({ ...planned, source: "spark", product: "spark" }, "email"), false);
  assert.equal(canTellArion(planned, "reply"), false);
  assert.equal(canTellArion({ ...planned, status: "approved" }, "social"), false);
  assert.equal(canTellArion({ ...planned, decide: {} }, "social"), false);
});

test("only a planned post has a slot to give (Keep this post, write a new one for this slot)", () => {
  assert.equal(canKeepAndWrite(whenBoxOf(planned, "social")), true);
  assert.equal(canKeepAndWrite(whenBoxOf(unplannedSocial, "social")), false);
  assert.equal(canKeepAndWrite(null), false);
});

test("the line beside a changed date says the old slot and same channels; unchanged says nothing", () => {
  assert.equal(wasLine("Thu, Nov 26, 5:00 PM", true), "Was Thu, Nov 26, 5:00 PM. Same channels.");
  assert.equal(wasLine("Thu, Nov 26, 5:00 PM", false), null);
  assert.equal(samePickerTime("2026-11-26T17:00", "2026-11-26T17:00"), true);
  assert.equal(samePickerTime("2026-12-03T17:00", "2026-11-26T17:00"), false);
});

test("the buttons send the note, and the new date only when the post moved, to ARION's own routes", () => {
  assert.deepEqual(tellBody("  Fix the fact.  ", null), { note: "Fix the fact." });
  assert.deepEqual(tellBody("Fix it", "2026-12-03T23:00:00.000Z"), { note: "Fix it", planned_at: "2026-12-03T23:00:00.000Z" });
  assert.equal(arionRewritePath(OUT), `/arion/content-plan/output/${OUT}/rewrite`);
  assert.equal(arionKeepPath(OUT), `/arion/content-plan/output/${OUT}/keep-and-write`);
  assert.equal(arionPlanItemPath(ITEM), `/arion/content-plan/${ITEM}`);
  for (const p of [arionRewritePath(OUT), arionKeepPath(OUT), arionPlanItemPath(ITEM)]) assert.equal(decidePathOk("arion", p), true, p);
  assert.equal(answerWords({ data: { words: "ARION is writing it again now." } }, "x"), "ARION is writing it again now.");
  assert.equal(answerWords({ words: "Said." }, "x"), "Said.");
  assert.equal(answerWords(null, "fallback"), "fallback");
});

test("the boxes carry the mockup's words exactly", () => {
  assert.equal(TELL_WORDS.whenTitle, "When it goes out");
  assert.equal(TELL_WORDS.tellTitle, "Tell ARION what to change");
  assert.equal(TELL_WORDS.rewrite, "Rewrite this post");
  assert.equal(TELL_WORDS.keep, "Keep this post, write a new one for this slot");
  assert.equal(TELL_WORDS.line, "ARION writes it again with your note. It comes back here for your approval.");
  for (const w of Object.values(TELL_WORDS)) assert.doesNotMatch(String(w), /tenant/i, "never 'tenant' on screen");
});

test("the editor, the card, the composer and the blog editor are wired to the boxes", () => {
  const editor = read("src/components/argus/team/DraftEditor.tsx");
  assert.match(editor, /<TellArion/);
  assert.match(editor, /await moveDate\(\);[\s\S]{0,200}The date wasn't moved, so nothing was saved\.[\s\S]{0,120}await run\(\);/, "Save the draft moves the date before the words, and a refused date saves nothing");
  assert.match(editor, /arion\.patch\(arionPlanItemPath\(box\.itemId\), \{ planned_at: movedTo \}\)/);
  assert.match(editor, /onRewrite=\{\(note\) => ask\(arionRewritePath\(view\.id\), note\)\}/);
  assert.match(editor, /ask\(arionKeepPath\(view\.id\), note\)/);
  assert.match(editor, /<BlogDraftEditor view=\{view\} onClose=\{close\} top=\{heldNote\} held=\{held\} extra=\{tellBox\} locked=\{!!done\}/);  // 9 Dec 2026: agent output round 2 puts a held item's reason and exact words on top (heldNote); the Tell ARION box stays in extra
  assert.match(editor, /extra,\s*\n\s*locked: !!done,/);
  const card = read("src/components/argus/team/NeedsYouCard.tsx");
  assert.match(card, /row=\{row\} scheduleWhen=\{when\} onScheduleWhen=\{setWhen\} onAsked=\{\(\) => onChanged\?\.\(\)\}/);
  const composer = read("src/components/myBrand/SocialComposerModal.tsx");
  assert.match(composer, /\{draft && \(draft\.extra \?\? <p/);
  assert.match(composer, /disabled=\{!canSubmit \|\| submitting \|\| !!draft\?\.locked\}/);
  const tell = read("src/components/argus/team/TellArion.tsx");
  assert.match(tell, /\{keepable && \(/, "Keep shows only when there is a slot to give");
  assert.match(tell, /TELL_WORDS\.line/);
});
