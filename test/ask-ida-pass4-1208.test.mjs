// Ask IDA pass 4, 8 Dec 2026 (test bank c05#2: "Okay now write it with those notes." got "I can't send the rewrite from
// the chat"): LUMEN now answers with an answer card that carries the owner's notes. The Portal keeps the notes on the
// part, saves them into the piece's notes box with the answers (keep: nothing is sent), says "Saved your notes", and
// draws the piece's form (notes in its box, Send my notes and answers) right on that card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readPart } from "../src/lib/argusDo.ts";
import { answerSavedWords } from "../src/lib/contentState.ts";

const ITEM = "00000000-0000-4000-8000-000000000002";
const base = { type: "content_action", id: "c1", month: "2026-12", roles: ["arion.blog"], action: "answer", items: [ITEM], refs: ["T2"], answers: ["", "", ""], keep: true, words: "Saving your notes" };

test("an answer card keeps the owner's notes; any other card or an empty note carries none", () => {
  const p = readPart({ ...base, notes: "  north lawns first, rake early  " });
  assert.equal(p.notes, "north lawns first, rake early");
  assert.equal(p.keep, true);
  assert.equal(readPart({ ...base, notes: "   " }).notes, undefined);
  assert.equal(readPart({ ...base, action: "show", notes: "x" }).notes, undefined);
  assert.equal(readPart({ ...base, notes: "n".repeat(3000) }).notes.length, 2000);
});

test("what the card says it saved: notes alone, notes with answers, answers alone", () => {
  assert.equal(answerSavedWords(null, 0, true), "your notes");
  assert.equal(answerSavedWords(null, 2, true), "your notes and your 2 answers");
  assert.equal(answerSavedWords(3, 1, true), "your notes and your answer to question 3");
  assert.equal(answerSavedWords(null, 1, false), "your answer");
  assert.equal(answerSavedWords(null, 2, false), "your 2 answers");
  assert.equal(answerSavedWords(2, 1, false), "your answer to question 2");
});

test("the card saves the notes with keep and draws the piece's form with Send when notes came", () => {
  const card = readFileSync(new URL("../src/components/argus/knowledge/ContentActionCard.tsx", import.meta.url), "utf8");
  assert.match(card, /await api\.answer\(i\.item_id, mergeAnswers\(i\.questions \|\| \[\], p\.answers \|\| \[\]\), p\.notes \|\| null, true\);/, "notes saved, never sent");
  assert.match(card, /Saved \$\{answerSavedWords\(p\.question \|\| null, n, !!p\.notes\)\}\. Nothing is sent until you press Send my notes and answers\./);
  assert.match(card, /\{answerItem && \(allAnswered \|\| !!p\.notes\) && \(\s*\n\s*<QuestionsBox key=\{`a-\$\{answerItem\.item_id\}-\$\{\(answerItem\.notes \|\| ""\)\.length\}`\}/, "the form, remounted when the saved notes arrive");
});
