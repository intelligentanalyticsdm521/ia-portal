// ask-ida-owner-words-1208 (8 Dec 2026, production, Intelligent Analytics). Brandon asked IDA for his two Take articles:
// "write the first draft, then give me the 5-10 questions then I provide answers and notes and you re-write it". The
// chat showed only questions ("1. 1. Of the three ..."), the draft behind "Read the first draft", and "Nothing was
// started. Not done: It can't be written from here." under "first draft written". Then "clear the documents section for
// anything that has been approved" got "I don't have a tool for it".
// Now, one piece at a time: the article in full > his notes > the questions (one number each) > Send my notes and
// answers; a write for a piece at its first draft says it is ready; a card drawn later never does its ask again; and
// the Documents pane hides what is approved or sent (button, or IDA's docs_filter part), with Show all.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ownerDraftHtml, ownerSlotCount, questionWords, ownerSendWords, ownerPieceStep, takeEnding, OWNER_WORDS } from "../src/lib/ownerWords.ts";
import { actionDoneWords, actionIsFresh, writeResultNow, writeSplit, ACTION_FRESH_MS } from "../src/lib/contentState.ts";
import { documentsState, hiddenWords, isDoneDoc, newerHide, visibleDocs } from "../src/lib/chatDocuments.ts";
import { readPart } from "../src/lib/argusDo.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

// The real first draft's opening (arion.content_plan_item B48A5A36..., 8 Dec 2026), shortened.
const DRAFT = [
  "# Quantum Error Correction Breakthroughs, One Year Later | Intelligent Analytics",
  "",
  "*Meta description: A one-year check-in on quantum error correction breakthroughs.*",
  "",
  "[Brandon: your personal hook goes here, what made you want to revisit quantum error correction]",
  "",
  "## What quantum error correction is trying to solve",
  "",
  "Qubits lose information almost as fast as they hold it. See [the paper](https://example.com/qec) and <script>alert(1)</script>.",
].join("\n");

test("1: the first draft is a readable article in the chat, his places marked, every word escaped", () => {
  const html = ownerDraftHtml(DRAFT);
  assert.match(html, /<h2>Quantum Error Correction Breakthroughs, One Year Later \| Intelligent Analytics<\/h2>/);
  assert.match(html, /<h2>What quantum error correction is trying to solve<\/h2>/);
  assert.match(html, /<a href="https:\/\/example\.com\/qec">the paper<\/a>/, "a web link stays a link (not a placeholder)");
  assert.match(html, /<mark class="ida-owner-slot" data-owner-slot><b>For you:<\/b> your personal hook goes here, what made you want to revisit quantum error correction<\/mark>/);
  assert.doesNotMatch(html, /\[Brandon:/, "never raw brackets");
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.equal(ownerSlotCount(DRAFT), 1);
});

test("1: the card's order is article > notes > questions > one Send, with no Read-the-first-draft link", () => {
  const card = read("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  const box = card.slice(card.indexOf("export function QuestionsBox("), card.indexOf("export function ContentPlanChatCard("));
  const at = (re) => { const m = box.search(re); assert.ok(m >= 0, `missing ${re}`); return m; };
  const draft = at(/data-plan-first-draft-body dangerouslySetInnerHTML=\{\{ __html: html \}\}/);
  const notes = at(/data-plan-notes-box/);
  const questions = at(/data-plan-question-list/);
  const send = at(/data-plan-send-answers/);
  assert.ok(draft < notes && notes < questions && questions < send, "article, then notes, then questions, then Send");
  assert.doesNotMatch(box, /Read the first draft|setShowDraft/, "the draft is never behind a link");
  assert.doesNotMatch(box, /<ol/, "one number per question: no list numbering on top of ours");
  assert.match(box, /\{i \+ 1\}\. \{questionWords\(q\.q\)\}/);
  assert.match(box, /onSend\(answers\.map\(\(a\) => a\.trim\(\) \|\| null\), notes\.trim\(\) \|\| null\)/);
  assert.equal(OWNER_WORDS.send, "Send my notes and answers");
  assert.match(read("src/lib/arionApi.ts"), /body: \{ answers: params\.answers, \.\.\.\(params\.notes \? \{ notes: params\.notes \} : \{\}\) \}/);
});

test("1: Send is ready with notes alone or any answer; a Take says it ends with its Take section", () => {
  assert.deepEqual(ownerSendWords(0, 8, false), { ready: false, count: "0 of 8 answered" });
  assert.deepEqual(ownerSendWords(0, 8, true), { ready: true, count: "Notes and 0 of 8 answered" });
  assert.equal(ownerSendWords(3, 8, false).ready, true);
  assert.equal(takeEnding("Brandon's Take"), ", ending with Brandon's Take");
  assert.equal(takeEnding("Brandon’s Take"), ", ending with Brandon's Take");
  assert.equal(takeEnding("Take Day"), "");
  assert.equal(takeEnding(null), "");
});

test("1: piece 2 shows only after piece 1 is sent, and is counted as piece 2", () => {
  const rows = [{ item_id: "a", owner_input: true, status: "questions" }, { item_id: "b", owner_input: true, status: "questions" }];
  assert.deepEqual(ownerPieceStep(rows, "a"), { step: 1, total: 2 });
  assert.deepEqual(ownerPieceStep([{ ...rows[0], status: "approved" }, rows[1]], "b"), { step: 2, total: 2 });
  const action = read("src/components/argus/knowledge/ContentActionCard.tsx");
  assert.match(action, /\{asking\[0\] && \(\s*<QuestionsBox key=\{asking\[0\]\.item_id\} item=\{asking\[0\]\} \{\.\.\.ownerPieceStep\(mineRows, asking\[0\]\.item_id\)\}/, "one piece at a time");
});

test("2: one number per question", () => {
  assert.equal(questionWords("1. Of the three approaches"), "Of the three approaches");
  assert.equal(questionWords("1. 1. Of the three approaches"), "Of the three approaches");
  assert.equal(questionWords("2) Where"), "Where");
  assert.equal(questionWords("- Where"), "Where");
  assert.equal(questionWords("2026 was the year?"), "2026 was the year?", "a number that is the question's own word stays");
});

test("4: a write for a piece at its first draft says it is ready, never 'Nothing was started'", () => {
  assert.deepEqual(writeSplit([{ status: "proposed" }, { status: "questions" }, { status: "drafted" }, { status: "failed" }]).send.length, 2);
  const one = actionDoneWords("write", 0, [], 1, { ready: 1 });
  assert.equal(one, "The first draft is ready below: read it, add your notes, then answer its questions.");
  const two = actionDoneWords("write", 0, [], 2, { ready: 2 });
  assert.match(two, /^2 first drafts are ready\. The first one is below/);
  assert.doesNotMatch(one + two, /Nothing was started|can't be written/);
  assert.equal(actionDoneWords("write", 1, [], 2, { ready: 1 }), "ARION started writing 1 of 1. The first draft is ready below: read it, add your notes, then answer its questions.");
  assert.equal(actionDoneWords("write", 0, ["held"], 1), "Nothing was started. Not done: held", "a real nothing is still said");
  // The words this browser kept from 8 Dec give way to the rows as they are now.
  const kept = "Nothing was started. Not done: It can't be written from here.";
  assert.equal(writeResultNow("write", kept, [{ status: "questions" }]), one);
  assert.equal(writeResultNow("write", kept, [{ status: "proposed" }]), kept);
  assert.equal(writeResultNow("approve", "Approved: 1 of 1.", [{ status: "questions" }]), "Approved: 1 of 1.");
  const c = read("src/components/argus/knowledge/ContentActionCard.tsx");
  assert.match(c, /const said = rows === null \? result : writeResultNow\(p\.action, result, mineRows\);/);
});

test("4: a card drawn later (another browser, another day) shows its rows and never does its ask again", () => {
  const now = Date.parse("2026-12-08T18:00:00Z");
  assert.equal(actionIsFresh(null, now), true, "a card made before keeps the old rule");
  assert.equal(actionIsFresh("2026-12-08T17:55:00Z", now), true);
  assert.equal(actionIsFresh(new Date(now - ACTION_FRESH_MS - 1).toISOString(), now), false);
  assert.equal(actionIsFresh("2026-12-07T18:00:00Z", now), false);
  assert.match(read("src/components/argus/knowledge/ContentActionCard.tsx"), /if \(!actionIsFresh\(p\.at\)\) return;/);
  const part = readPart({ type: "content_action", id: "x", month: "2026-12", action: "write", items: ["b48a5a36-6895-4713-a8e4-ab354657eff6"], at: "2026-12-08T17:55:00Z" });
  assert.equal(part.at, "2026-12-08T17:55:00Z");
});

test("5: the Documents pane hides what is approved or sent (nothing deleted) and shows all again", () => {
  const docs = [
    { key: "a", title: "Launch Email Marketing", status: "Held for a person to check", tone: "plain" },
    { key: "b", title: "Lead Nurturing Journey", status: "Went out Dec 4", tone: "ok" },
    { key: "c", title: "Read Your Business Insights", status: "Approved, goes out Dec 10", tone: "ok" },
    { key: "d", title: "Fix a Slow Quote", status: "Written, waiting for your yes", tone: "wait" },
  ];
  assert.deepEqual(visibleDocs(docs, true).map((d) => d.key), ["a", "d"]);
  assert.equal(visibleDocs(docs, false).length, 4);
  assert.equal(docs.filter(isDoneDoc).length, 2);
  assert.equal(hiddenWords(2), "2 approved or sent are hidden.");
  assert.deepEqual(documentsState(docs, true)[1], { title: "Lead Nurturing Journey", status: "Went out Dec 4", done: true, hidden: true });
  assert.deepEqual(newerHide({ hide: true, at: 5 }, { hide: false, at: 9 }), { hide: false, at: 9 }, "the newer setting wins");
  assert.deepEqual(newerHide({ hide: false, at: 9 }, { hide: true, at: 5 }), { hide: false, at: 9 }, "an older IDA part never undoes a newer click");
  const p = readPart({ type: "docs_filter", hide: true, titles: ["Lead Nurturing Journey"], at: "2026-12-08T18:00:00Z" });
  assert.deepEqual(p, { type: "docs_filter", hide: true, titles: ["Lead Nurturing Journey"], at: "2026-12-08T18:00:00Z" });
  assert.equal(readPart({ type: "docs_filter" }), null);
  const pane = read("src/components/ida/ChatPane.tsx");
  assert.match(pane, /data-pane-hide-done-btn>\{PANE_WORDS\.hideDone\} \(\{doneCount\}\)</);
  assert.match(pane, /data-pane-show-all>\{PANE_WORDS\.showAll\}</);
  assert.match(pane, /\{pane\.shownDocs\.map\(\(d\) => <DocCard/);
  assert.match(read("src/components/argus/do/ArgusDoParts.tsx"), /case "docs_filter":\s*\/\/[^\n]*\n\s*return <DocsFilterLine hide=\{p\.hide\} titles=\{p\.titles\} at=\{p\.at\} \/>;/);
  assert.match(read("src/components/argus/do/ArgusDoChat.tsx"), /documents: documentsState\(docsPane\.docs, docsPane\.hideDone\)/, "IDA reads the pane's titles with the message");
});
