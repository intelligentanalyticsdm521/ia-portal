// test/builder-outside-adds-ask-before-close.test.mjs — what the proposal
// builder adds from outside the shell counts as unsaved work.
//
// D-BUILDER-OUTSIDE-ADDS-LOST (2 Nov 2026, clicked on production): Measure the
// property > Add 3 lines to the proposal, then Menu > Exit, closed the builder
// with no question and the lines were gone. The shell's "unsaved?" answer was
// canUndo(history) alone, and the adapter's inserts never enter the history.
//
// Mutation check: drop `|| !!p.unsavedOutside` and the first test goes red;
// drop the commit in DesignBuilder's host-edit effect and the second goes red.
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

// ONE CREATIVE STUDIO (11 Nov 2026): the proposal is Document Studio, and what
// it adds from outside the editor (Measure, the catalogue, terms) is a host
// edit the studio commits as ONE undoable change, so it counts as unsaved like
// any other edit and Back asks before closing.
test("Document Studio commits a host edit like any edit, so Back asks before closing", () => {
  const db = read("design/ui/DesignBuilder.tsx");
  const commit = db.slice(db.indexOf("const commit = useCallback"), db.indexOf("const hostDone = useRef"));
  assert.match(commit, /setEdits\(\(e\) => e \+ 1\)/, "every commit is an unsaved change");
  const host = db.slice(db.indexOf("const hostDone = useRef"), db.indexOf("const hearChange = useRef"));
  assert.match(host, /const r = he\.apply\(siteRef\.current, pageRef\.current, selectedRef\.current\);/);
  assert.match(host, /if \(r\.site !== siteRef\.current\) commit\(r\.site\);/, "the host's change goes through commit");
  assert.match(db, /const dirty = edits !== savedEdits;/);
  assert.match(db, /if \(props\.onSaveDraft && dirty\) \{ setLeaving\(true\); return; \}/, "Back with unsaved changes asks");
});

test("the proposal's Measure and catalogue inserts go to the studio as a host edit", () => {
  const pb = read("builder/proposal/ProposalStudio.tsx");
  assert.match(pb, /const placePicked = useCallback\(\(nodes: Widget\[\], o: \{ afterLastPriced\?: boolean \} = \{\}\) => \{ putNodes\(nodes, o\); \}, \[putNodes\]\);/);
  const put = pb.slice(pb.indexOf("const putNodes = useCallback"), pb.indexOf("What the studio says next"));
  assert.match(put, /queue\(\(site, page, selected\) => \{/, "putNodes queues a host edit");
  assert.match(put, /insertWidgets\(site, page, nodes\.map\(\(n\) => widgetFrom\(n\)\), at\)/);
  assert.match(pb, /setHostEdit\(\{\s*nonce: editN\.current,/, "the queue hands the studio a new host edit");
  assert.match(pb, /hostEdit=\{hostEdit\}/, "the host edit reaches Document Studio");
  assert.match(pb, /placePicked\(measuredNodes\(r\), \{ afterLastPriced: true \}\);/, "Measure's lines go through placePicked");
  assert.match(pb, /placePicked\(nodes as Widget\[\]\);/, "the catalogue's picks go through placePicked");
  assert.match(pb, /onSaveDraft=\{async \(\) => \{/, "Document Studio has a draft save, so Back asks");
});
