// ask-ida-pass2-1208-content (8 Dec 2026, second pass on Ask IDA's content chat before the 15 Dec launch). From the test
// bank (c19, c22, x07), the Codex re-run 2026-12-08-askida-content and the coordinator's list, the Portal side:
//   2  answers given in the chat one question at a time are SAVED (keep) into the piece's answers, merged so a blank
//      never wipes a saved one; the card's form follows the server's answers; a questions card shows ONE question with
//      the article one tap away; only the form's Send my notes and answers sends
//   3  the piece the owner named is drawn first; any other is one tap away (Read it now), never "after you send"
//   4  after Send, "still writing" while ARION runs, then the rewrite in full with its notes and answers marked used
//   5  for any card, the rows' state wins: never "Nothing was started" / "Not done" beside a written piece
//   7  How IDA did this labels a shown card "Shown", never "Started"
//   8  a new piece is put on the plan day IDA named, shown with Change the date
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  actionLineNow, rowsNowWords, mergeAnswers, askingOrder, usedWords, plannedAtOf, notNowWords, monthState, CONTENT_CHANGED,
} from "../src/lib/contentState.ts";
import { startedLine } from "../src/lib/idaWork.ts";
import { normalizePlanItem } from "../src/lib/agentKnowledge.ts";
import { OWNER_WORDS } from "../src/lib/ownerWords.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const card = () => read("src/components/argus/knowledge/ContentActionCard.tsx");
const plan = () => read("src/components/argus/knowledge/ContentPlanChatCard.tsx");

test("ask-ida-pass2-1208-content 5: the rows' state wins over kept words, for any writing card", () => {
  const kept = "Nothing was started. Not done: ARION couldn't make it just now.";
  // The Codex line: "Nothing was started" beside "Written, waiting for your yes".
  assert.equal(actionLineNow("draft", kept, [{ status: "drafted", draft_status: "pending", topic: "Getting your lawn ready for winter" }]), "Written, waiting for your yes.");
  assert.equal(actionLineNow("write", "Nothing was started. Not done: Its first draft is written; the questions are waiting for you.", [{ status: "questions" }]), "Its first draft is written; the questions are waiting for you.");
  assert.equal(actionLineNow("show", "Not done: x", [{ status: "drafting" }]), "ARION is writing it now.");
  assert.equal(actionLineNow("add", "Not added. Not done: ARION couldn't add it just now.", [{ status: "questions" }, { status: "questions" }]), "2 first drafts are written; their questions are waiting for you.");
  // A real nothing stays; a refused approve keeps its reason (that is about the approve, not the writing).
  assert.equal(actionLineNow("write", kept, [{ status: "proposed" }]), kept);
  assert.equal(actionLineNow("draft", kept, []), kept);
  const refused = "Approved: 0 of 1. Not done: Winter: This draft still says [Dale: add your story here].";
  assert.equal(actionLineNow("approve", refused, [{ status: "drafted", draft_status: "pending" }]), refused);
  // Mixed: the line about the written row goes, the one about the row still to write stays.
  const mixed = actionLineNow("write", "Nothing was started. Not done: Snow mold: held. Not done: Aeration: held.", [{ status: "questions", topic: "Snow mold" }, { status: "proposed", topic: "Aeration" }]);
  assert.equal(mixed, "Its first draft is written; the questions are waiting for you. Not done: Aeration: held.");
  assert.equal(rowsNowWords([{ status: "drafted", draft_status: "approved" }, { status: "drafted", draft_status: "pending" }]), "2 written, 1 waiting for your yes.");
  assert.equal(notNowWords("approve"), "Not approved: you said not now.");
  assert.equal(notNowWords("remove"), "Kept in the plan: you said not now.");
  const c = card();
  assert.match(c, /const said = rows === null \? kept : actionLineNow\(p\.action, writeResultNow\(p\.action, kept, mineRows\), mineRows\);/);
  assert.match(c, /const kept = result === "Not done: you said not now\." \? notNowWords\(p\.action\) : result;/, "the old kept Not now words too");
  assert.doesNotMatch(c, /first draft written: it shows here after you send the piece below/);
});

test("ask-ida-pass2-1208-content 2: chat answers are saved (keep), merged, and the form follows the server", () => {
  assert.deepEqual(mergeAnswers([{ a: "Yes" }, { a: null }, { a: "Wait" }], ["", "In April", ""]), ["Yes", "In April", "Wait"], "a blank never wipes a saved answer");
  assert.deepEqual(mergeAnswers([{ a: null }, { a: "old" }], ["new", "newer"]), ["new", "newer"]);
  const c = card();
  assert.match(c, /await api\.answer\(i\.item_id, mergeAnswers\(i\.questions \|\| \[\], p\.answers \|\| \[\]\), p\.notes \|\| null, true\);/, "an answer card from the chat always keeps, never sends (its notes ride along, ask-ida-pass4-1208)");
  assert.match(c, /Nothing is sent until you press Send my notes and answers\./);
  assert.match(c, /data-content-question=\{qNumber\}/);
  assert.match(c, /<FoldedArticle md=\{qItem\.first_draft\} \/>/, "the article one tap away under the question");
  assert.match(c, /<QuestionsBox key=\{`q-\$\{qItem\.item_id\}`\} item=\{qItem\}[^\n]*folded onSend/, "show me the questions: the form, article folded");
  assert.match(c, /if \(readDone\(p\.id\) \|\| p\.action === "show" \|\| asks\) return;/, "a questions card asks nothing of ARION");
  assert.match(read("src/hooks/useAgentKnowledge.ts"), /notes: string \| null = null, keep = false\) => postArionContentPlanAnswers\(\{ \.\.\.\(await arion\(\)\), itemId, answers, notes, keep \}\)/);
  // The form follows answers saved elsewhere, keeping what the owner typed; every card reads again on a change.
  const p = plan();
  assert.match(p, /function useServerAnswers\(/);
  assert.match(p, /typed\.current\.has\(i\) \? cur\[i\] \|\| "" : q\.a \|\| ""/);
  assert.match(p, /useState\(\(\) => item\.notes \|\| ""\)/, "saved notes show in the box");
  for (const src of [c, p]) assert.match(src, /window\.addEventListener\(CONTENT_CHANGED, again\)/);
  assert.equal(CONTENT_CHANGED, "ida-content-changed");
  assert.equal(OWNER_WORDS.readArticle, "Read the article");
  // monthState tells IDA which questions already have an answer saved (one at a time asks the next open one).
  const rows = monthState([{ item_id: "a", role_key: "arion.blog", status: "questions", topic: "Snow mold", planned_at: "2026-12-21T15:00:00Z", questions: [{ q: "Q1", a: "yes" }, { q: "Q2", a: null }] }], "America/Chicago");
  assert.deepEqual(rows[0].answered, [true, false]);
});

test("ask-ida-pass2-1208-content 3: the named piece first, the others one tap away (never a lock)", () => {
  assert.deepEqual(askingOrder("show", ["b", "a"], ["a", "b"], ["a", "b"]), ["b", "a"], "as IDA named them");
  assert.deepEqual(askingOrder("write", ["b", "a"], ["a", "b"], ["a", "b"]), ["a", "b"], "a write keeps the writing order");
  assert.deepEqual(askingOrder("show", ["c"], ["a", "c"], ["a", "c"]), ["c", "a"]);
  const c = card();
  assert.match(c, /const orderedIds = askingOrder\(act, p\.items, waitingIds, writeOrder\(waitingIds, shown\)\);/);
  assert.match(c, /<OtherPieces items=\{asking\.slice\(1\)\} tz=\{tz\} onRead=\{setFocus\} \/>/);
  const p = plan();
  assert.match(p, /data-plan-read-now=\{i\.item_id\}>\{OWNER_WORDS\.readNow\}/);
  assert.match(p, /<OtherPieces items=\{ordered\.filter\(\(i\) => i\.item_id !== current\.item_id\)\} tz=\{tz\} onRead=\{setFocus\} \/>/, "the month card too");
});

test("ask-ida-pass2-1208-content 4: after Send, still writing, then the rewrite in full with its notes and answers marked used", () => {
  assert.equal(usedWords({ notes: "shorter", questions: [{ a: "x" }, { a: null }, { a: "y" }] }), "Rewritten with your notes and 2 of 3 answers (used).");
  assert.equal(usedWords({ notes: null, questions: [{ a: "x" }] }), "Rewritten with 1 of 1 answer (used).");
  assert.equal(normalizePlanItem({ item_id: "a", notes: "Open with the north lawns." }).notes, "Open with the north lawns.");
  const c = card();
  assert.match(c, /saveSent\(p\.id, next\); setSent\(next\);/, "the rows this card sent are kept (also after a reload)");
  assert.match(c, /data-content-rewriting>/);
  assert.match(c, /\{OWNER_WORDS\.rewriting\}\{seconds \? ` \(\$\{seconds\} s\)` : ""\}/);
  assert.match(c, /const rewritten = shown\.filter\(\(i\) => sent\.includes\(i\.item_id\) && i\.status === "drafted"\);/);
  // Since 8 Dec (same-words fix): the used line shows only for a real rewrite; the same words get SAME_WORDS_LINE.
  assert.match(c, /: <p className="text-\[11px\] text-emerald-800" data-content-used>\{usedWords\(i\)\}<\/p>\}\s*<ArticleBody md=\{i\.draft_body\} \/>/);
  assert.match(c, /if \(!stillWriting \|\| gaveUp\) return;/, "the poll runs until the row is written (30 minutes)");
  assert.match(plan(), /ARION is rewriting \$\{p\.topic\} with your notes and answers/, "the month card never says 'writing your questions' for a rewrite");
});

test("ask-ida-pass2-1208-content 7: How IDA did this says Shown for a card that shows, Started for work", () => {
  assert.deepEqual(startedLine("Showed the 2026-12 content plan"), { label: "Shown", words: "December 2026 in the chat: its plan, written drafts and pieces waiting for you" });
  assert.deepEqual(startedLine("Your first draft to read, then your notes and questions"), { label: "Shown", words: "Your first draft to read, then your notes and questions" });
  assert.equal(startedLine("Question 2 of 7: When does your crew rake it out?").label, "Shown");
  assert.deepEqual(startedLine("Writing 2 drafts"), { label: "Started", words: "Writing 2 drafts" });
  assert.deepEqual(startedLine("Asking ARION for one blog post: Winter"), { label: "Started", words: "Asking ARION for one blog post: Winter" });
  assert.match(read("src/components/ida/IdaWork.tsx"), /const l = startedLine\(s\);[^\n]*data-ida-answer-started=\{l\.label\}>\{l\.label\}: \{l\.words\}/);
});

test("ask-ida-pass2-1208-content 8: a new piece goes on the day IDA named, with Change the date under it", () => {
  assert.equal(plannedAtOf("2026-12-15"), "2026-12-15T15:00:00.000Z", "ARION's own default hour");
  assert.equal(plannedAtOf(null), null);
  assert.equal(plannedAtOf("Dec 15"), null);
  const c = card();
  assert.match(c, /data-content-plan-day>\s*<span>On your plan for <b>\{formatInZone\(ownItem\.planned_at, tz\)\}<\/b>\.<\/span>/);
  assert.match(c, /Change the date\s*<input type="date"/);
  assert.match(c, /await api\.patchItem\(ownItem\.item_id, \{ planned_at: at \}\);/);
  assert.match(read("src/lib/arionApi.ts"), /\.\.\.\(params\.plannedAt && params\.place !== false \? \{ planned_at: params\.plannedAt \} : \{\}\)/);
});
