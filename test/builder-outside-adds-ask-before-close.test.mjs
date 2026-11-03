// test/builder-outside-adds-ask-before-close.test.mjs — what the proposal
// builder adds from outside the shell counts as unsaved work.
//
// D-BUILDER-OUTSIDE-ADDS-LOST (2 Nov 2026, clicked on production): Measure the
// property > Add 3 lines to the proposal, then Menu > Exit, closed the builder
// with no question and the lines were gone. The shell's "unsaved?" answer was
// canUndo(history) alone, and the adapter's inserts never enter the history.
//
// Mutation check: drop `|| !!p.unsavedOutside` and the first test goes red;
// drop `setAddedOutside(true)` from placePicked and the second goes red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src", p), "utf8");

test("the shell counts the adapter's outside additions as unsaved", () => {
  const shell = read("builder/BuilderShell.tsx");
  assert.match(shell, /unsavedOutside\?: boolean/);
  assert.match(shell, /dirty=\{canUndo\(history\) \|\| !!p\.unsavedOutside\}/);
});

test("the proposal builder marks a Measure or catalogue insert as unsaved, and clears it on a reload or a save that stays", () => {
  const pb = read("builder/proposal/ProposalBuilder.tsx");
  const place = pb.slice(pb.indexOf("const placePicked = useCallback"), pb.indexOf("}, [doc, selection]);"));
  assert.match(place, /setAddedOutside\(true\)/, "placePicked (Measure's onAdd and the catalogue picker both land here) marks it");
  assert.match(pb, /unsavedOutside=\{addedOutside\}/, "the flag reaches the shell");
  assert.match(pb, /useEffect\(\(\) => \{ setAddedOutside\(false\); \}, \[resetKey\]\)/, "a new document starts clean");
  assert.match(pb, /setAddedOutside\(false\);\s*\n\s*setSaved\(`\$\{msg\} You are still in the builder\.`\)/, "a save that stays clears it");
  assert.match(pb, /placePicked\(nodes, "Measured property"/, "Measure's lines go through placePicked");
});
