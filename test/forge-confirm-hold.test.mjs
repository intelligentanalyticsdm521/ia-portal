// FORGE / HESTIA — a question's "Save anyway" can't be answered by the second
// half of a double-click (10 Oct 2026, lead).
//
// Found clicking a payment past its award: "Save anyway" appears exactly where
// "Create Payment" was, so a double-click on Create answered the question
// unread. The record form holds the button for CONFIRM_HOLD_MS when it appears.
//
// MUTATION-TESTED: the hold removed from the button's disabled -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../src/pages/forge/ForgeEntityPage.tsx", import.meta.url), "utf8");

test("a newly shown Save anyway ignores presses for longer than a double-click", () => {
  const ms = Number((src.match(/const CONFIRM_HOLD_MS = (\d+);/) ?? [])[1]);
  assert.ok(ms >= 400 && ms <= 1000, `held ${ms} ms: longer than a double-click, short enough not to feel stuck`);
  assert.match(src, /disabled=\{saving \|\| \(Boolean\(confirm\) && confirmHeld\)\}/);
  assert.match(src, /if \(!confirm\) return undefined;\s*setConfirmHeld\(true\);/, "held every time a question appears");
});

test("a schedule's newly shown Yes, stop it ignores presses for longer than a double-click", () => {
  const sched = fs.readFileSync(new URL("../src/pages/forge/ForgeReportSchedules.tsx", import.meta.url), "utf8");
  const ms = Number((sched.match(/const STOP_HOLD_MS = (\d+);/) ?? [])[1]);
  assert.ok(ms >= 400 && ms <= 1000, `held ${ms} ms`);
  assert.match(sched, /disabled=\{busy !== null \|\| stopHeld\}>Yes, stop it</);
  assert.match(sched, /if \(stopping === null\) return undefined;\s*setStopHeld\(true\);/);
});

/* Beside a long refusal the message wraps, never the buttons: "Create Hours
   entry" broke onto two lines next to the 24-hour sentence (31 Oct, Test 28.2). */
test("the record form's buttons keep their width beside a long message", () => {
  assert.match(src, /\{err\}<\/span>\s*\{\/\*[^*]*\*\/\}\s*<div className="flex shrink-0 gap-2">/);
});

/* Archive on a list row took a gift away in silence (clicked 31 Oct, Test 29.9):
   it now says what it did, with Undo, and the sentence goes with the list. */
test("archiving from a list says so and offers Undo", () => {
  assert.match(src, /text: `\$\{cfg\.singular\} archived\. It no longer counts\.`, undo: true/);
  assert.match(src, /text: `\$\{cfg\.singular\} restored\.`/);
  assert.match(src, /onClick=\{\(\) => undoArchive\(archiveNote\.id\)\}/);
  assert.match(src, /archiveEntityRow\(p, entity, id, true\)\);\s*setArchiveNote/);
  assert.match(src, /useEffect\(\(\) => \{ setArchiveNote\(null\); \}, \[entity\]\);/);
});
