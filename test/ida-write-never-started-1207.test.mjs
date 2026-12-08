// D-IDA-WRITE-NEVER-STARTED (7 Dec 2026, production, Intelligent Analytics). Brandon asked IDA to write his two Take
// articles; ARION held both (Take topics never picked), the card read "Sent to ARION to write: 0 of 2." and nothing
// moved for 20+ minutes. The card now sends the write as the owner's ask, says how many STARTED (or "Nothing was
// started" with why), reads again while a row waits or is being written, and shows a Take's questions in the chat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { actionDoneWords, rowStateWords, writingRows } from "../src/lib/contentState.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("a write says how many ARION started; none started says so, with why (never 'Sent to ARION to write: 0 of 2')", () => {
  assert.equal(actionDoneWords("write", 2, [], 2), "ARION started writing 2 of 2.");
  const none = actionDoneWords("write", 0, ["This row is a Take and ARION hasn't suggested this month's Take topics yet."], 2);
  assert.match(none, /^Nothing was started\. Not done: This row is a Take/);
  assert.doesNotMatch(none, /Sent to ARION/);
  assert.equal(actionDoneWords("approve", 1, [], 1), "Approved: 1 of 1.", "other actions unchanged");
});

test("each row's state in plain words; the card keeps reading while one waits or is being written", () => {
  assert.equal(writingRows([{ status: "approved" }, { status: "drafting" }, { status: "questions" }, { status: "proposed" }]).length, 2);
  assert.match(rowStateWords("approved", null), /waiting its turn/);
  assert.match(rowStateWords("drafting", null), /writing it now/);
  assert.match(rowStateWords("questions", null), /questions are below/);
  assert.equal(rowStateWords("failed", "ARION is paused right now."), "couldn't be written. ARION is paused right now.");
  assert.match(rowStateWords("failed", null), /Ask again/);
});

test("the card sends the write as the owner's ask, polls by row state (also after a reload), and shows the questions here", () => {
  const c = read("src/components/argus/knowledge/ContentActionCard.tsx");
  // ask-ida-owner-words-1208: only the rows still to write go (a piece at its first draft is ready, never re-sent).
  assert.match(c, /api\.write\(writeOrder\(split\.send\.map\(\(i\) => i\.item_id\), all\), \{ asked: true \}\)/);
  assert.match(c, /const stillWriting = writingRows\(mineRows\)\.length > 0;/);
  assert.match(c, /if \(!stillWriting \|\| gaveUp\) return;/, "the poll is driven by the rows, not by this tab having sent it");
  assert.match(c, /WRITE_POLL_GIVE_UP_MS = 30 \* 60_000/);
  assert.match(c, /ARION is still on it/);
  assert.match(c, /<QuestionsBox key=\{asking\[0\]\.item_id\}/);
  assert.match(c, /api\.answer\(i\.item_id, answers, notes\)/);
  assert.match(c, /AlertCircle/, "a write that started nothing is marked, not ticked");
  const api = read("src/lib/arionApi.ts");
  assert.match(api, /body: \{ itemIds: params\.itemIds, \.\.\.\(params\.asked \? \{ asked: true \} : \{\}\) \}/);
  assert.match(read("src/hooks/useAgentKnowledge.ts"), /asked: opts\?\.asked === true/);
  assert.match(read("src/components/argus/knowledge/ContentPlanChatCard.tsx"), /export function QuestionsBox\(/);
  // The Plan tab's Write these drafts is unchanged (it still holds an unpicked Take).
  assert.doesNotMatch(read("src/components/argus/knowledge/ContentPlanChatCard.tsx"), /asked: true/);
});
