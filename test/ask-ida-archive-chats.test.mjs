// test/ask-ida-archive-chats.test.mjs
//
// D-ASKIDA-ARCHIVED-PROJECT-CHATS-STILL-LISTED (16 Nov 2026). Ask IDA full page >
// Edit, archive or delete projects > Archive says "Put away: not in your chat list",
// but the left Chats list was every chat outside the open project
// (AskArgusPage `others` = state.chats.filter(...)), so an archived project's chats
// stayed listed; the side panel's Chats / This chat lists did the same. And a single
// chat could only be deleted. Now:
//   - a chat of an archived project, or a chat archived on its own, is in no list
//     (full page Chats / Other chats, panel This chat / Chats / Projects);
//   - Restore on the project brings its chats back;
//   - one chat can be archived (Archive this chat), listed under Archived chats with
//     Open, Restore and Delete; archiving keeps its messages and survives a merge with
//     an older copy (the newer copy wins), so it stays put away on every device.
//
// MUTATIONS (each made, red here, restored):
//   M1 isPutAway ignores the project's archived_at (the defect)          -> "archived project" red
//   M2 chatsIn keeps chats archived on their own                         -> "one chat" red
//   M3 archiveChat(false) leaves a chat inside its archived project       -> "restore into an archived project" red
//   M4 AskArgusPage `others` back on state.chats                          -> "screens read the list" red
//   M5 AskArgusPanel `chats` back on state.chats                          -> "screens read the list" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  archiveChat, archiveProject, archivedChats, chatsIn, isPutAway, listedChats, mergeStates, archivedChatsLink,
  ARCHIVED_CHATS_HEAD, ARCHIVED_CHATS_LINE,
} from "../src/lib/askArgus.ts";

const chat = (id, project_id = null, updated_at = "2026-11-16T10:00:00Z", extra = {}) => ({
  id, title: id, project_id, context: null, messages: [{ id: `m_${id}`, from: "you", text: "hi", at: updated_at }],
  created_at: updated_at, updated_at, ...extra,
});
const project = (id, archived_at = null) => ({ id, name: id, instructions: "", pinned: [], created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z", archived_at });

const base = () => ({
  chats: [chat("loose", null, "2026-11-16T09:00:00Z"), chat("inContent", "proj_content", "2026-11-16T11:00:00Z"), chat("inOld", "proj_old", "2026-11-16T12:00:00Z")],
  projects: [project("proj_content"), project("proj_old")],
});

test("archived project: its chats leave every list; Restore brings them back", () => {
  const s = archiveProject(base(), "proj_old", true, "2026-11-16T13:00:00Z");
  assert.equal(isPutAway(s, s.chats.find((c) => c.id === "inOld")), true);
  assert.deepEqual(listedChats(s).map((c) => c.id), ["inContent", "loose"]);
  const back = archiveProject(s, "proj_old", false, "2026-11-16T14:00:00Z");
  assert.deepEqual(listedChats(back).map((c) => c.id), ["inOld", "inContent", "loose"]);
});

test("one chat: Archive puts it away with its messages kept; Restore brings it back; it is listed under Archived chats", () => {
  const s = archiveChat(base(), "loose", true, "2026-11-16T15:00:00Z");
  const c = s.chats.find((x) => x.id === "loose");
  assert.equal(c.archived_at, "2026-11-16T15:00:00Z");
  assert.equal(c.updated_at, "2026-11-16T15:00:00Z", "counts as changed, so the newer copy wins a merge");
  assert.equal(c.messages.length, 1);
  assert.deepEqual(listedChats(s).map((x) => x.id), ["inOld", "inContent"]);
  assert.deepEqual(chatsIn(s, null).map((x) => x.id), []);
  assert.deepEqual(archivedChats(s).map((x) => x.id), ["loose"]);
  const inProj = archiveChat(s, "inContent", true, "2026-11-16T15:30:00Z");
  assert.deepEqual(chatsIn(inProj, "proj_content").map((x) => x.id), [], "an archived chat leaves its project's list too");
  const back = archiveChat(s, "loose", false, "2026-11-16T16:00:00Z");
  assert.equal(back.chats.find((x) => x.id === "loose").archived_at, null);
  assert.deepEqual(archivedChats(back), []);
  assert.ok(listedChats(back).some((x) => x.id === "loose"));
  assert.equal(archiveChat(s, "nope", true), s, "an unknown chat changes nothing");
});

test("restore into an archived project: the chat comes back under Chats (No project), so it is really listed", () => {
  let s = archiveProject(base(), "proj_old", true, "2026-11-16T13:00:00Z");
  s = archiveChat(s, "inOld", true, "2026-11-16T13:30:00Z");
  s = archiveChat(s, "inOld", false, "2026-11-16T14:00:00Z");
  const c = s.chats.find((x) => x.id === "inOld");
  assert.equal(c.project_id, null);
  assert.ok(listedChats(s).some((x) => x.id === "inOld"));
  const s2 = archiveChat(archiveChat(base(), "inContent", true, "t1"), "inContent", false, "t2");
  assert.equal(s2.chats.find((x) => x.id === "inContent").project_id, "proj_content", "an active project keeps its chat");
});

test("merge: an older copy from another device does not bring an archived chat back", () => {
  const older = base();
  const mine = archiveChat(base(), "loose", true, "2026-11-16T15:00:00Z");
  const merged = mergeStates(mine, older);
  assert.equal(merged.chats.find((c) => c.id === "loose").archived_at, "2026-11-16T15:00:00Z");
  assert.ok(!listedChats(merged).some((c) => c.id === "loose"));
  const merged2 = mergeStates(older, mine);
  assert.ok(!listedChats(merged2).some((c) => c.id === "loose"));
});

test("words: no dash, plain", () => {
  assert.equal(ARCHIVED_CHATS_HEAD, "Archived chats");
  assert.equal(archivedChatsLink(3), "Archived chats (3)");
  for (const w of [ARCHIVED_CHATS_HEAD, ARCHIVED_CHATS_LINE, archivedChatsLink(1)]) assert.doesNotMatch(w, /[–—]|tenant|credits/i);
});

test("screens read the list: the full page's Chats and the panel's lists use listedChats, and the open chat has Archive", () => {
  const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");
  // review/1117: Search chats (Ask IDA v2) wraps the list in found(...).
  assert.match(page, /const others = (found\()?listedChats\(state\)\.filter\(/);
  // review/1117: the phone's chat list (Ask IDA v2) reads the listed chats too.
  assert.doesNotMatch(readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8"), /searchChats\(\[\.\.\.state\.chats\]/);
  assert.doesNotMatch(page, /const others = \[\.\.\.state\.chats\]/);
  assert.match(page, /aria-label=\{c\.archived_at \? "Restore this chat" : "Archive this chat"\}/);
  assert.match(page, /data-chats-archived/);
  assert.match(page, /onRestoreChat=\{\(c\) => setState\(\(s\) => archiveChat\(s, c\.id, false\)\)\}/);
  const panel = readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /const chats = listedChats\(state\);/);
  assert.doesNotMatch(panel, /const chats = \[\.\.\.state\.chats\]/);
});

test("Gate B: How To, Tour and Self Guided say how to archive a chat", () => {
  const howto = readFileSync(new URL("../src/help/howto/ask-ida.ts", import.meta.url), "utf8");
  assert.match(howto, /Steps: archive or delete a chat/);
  const journey = readFileSync(new URL("../src/journeys/askIdaJourney.ts", import.meta.url), "utf8");
  assert.match(journey, /title: "Archived chats"/);
  assert.match(journey, /title: "Archive a chat you are done with"/);
  assert.match(journey, /argus-chat-archive/);
});
