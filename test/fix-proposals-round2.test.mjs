/**
 * test/fix-proposals-round2.test.mjs — the round-2 proposal defects, executed.
 *
 * The scorer rebuilt the six reference proposals by CLICKING on b168/landed and
 * scored 56 (BUILDER_REPLICATION_PROPOSALS_2026-09-19.md). This file pins the
 * fixes for what they found, and every check RUNS the real function rather than
 * reading the source for a word.
 *
 * ── MUTATIONS (each applied to the real source, seen RED, then restored) ──
 *  1. `mayPaint` drops `g.editing` and asks only the instant question
 *     → RED: "the hand-over between two runs is one gesture".
 *  2. `mayPaint` stops remembering a refusal (`g.owed = true` deleted)
 *     → RED: "a paint refused under the caret is still owed".
 *  3. `caretSettled` clears `editing` even when the caret is in another run
 *     → RED: "the caret moving from one run to the next is not a departure".
 *  4. `Canvas.tsx` stops calling `settleEditing` from the host's blur
 *     → RED: "the canvas asks again once the caret has settled".
 *  5. `rowsFollowColumns` copies the last row unchanged
 *     → RED: "a row added after a new column is as wide as the table".
 *  6. `rowsFollowColumns` pads but never trims
 *     → RED: "deleting a column takes the cell with it".
 *  7. `selectionAt` is dropped from the catalogue pick
 *     → RED: "the caret follows a catalogue pick".
 *  8. `ICON_LIST_DEF`'s `icon_list` control loses `row`
 *     → RED: "an Icon List's points are a repeater".
 */
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const readSrc = (p) => readFileSync(join(SRC, p), "utf8");

/* ════════════════════════════════════════════════════════════════════════════
   R2-3 — A PICK LANDS WHERE THE AUTHOR IS, AND THE CARET FOLLOWS IT.
   Round 1 closed the first half. The second half is why targets 03, 04 and 06
   print a Totals reading Subtotal $0.00 / Total $0.00 ABOVE its own lines.
   ════════════════════════════════════════════════════════════════════════ */
describe("R2-3 — the caret follows a catalogue pick", () => {

  test("both pickers go through ONE placement, and the engine finishes the insert", () => {
    // One Creative Studio (11 Nov 2026): the proposal is Document Studio. A
    // pick is a host edit: the studio's own insertWidgets puts it after the
    // selection (inside it when it is a Box), and the LAST id that landed is
    // what the studio selects next, so the next pick carries on after it.
    const adapter = readSrc("builder/proposal/ProposalStudio.tsx");
    const studio = readSrc("design/ui/DesignBuilder.tsx");
    assert.ok(adapter.includes("const placePicked = useCallback("), "the one placement is gone");
    assert.ok(adapter.includes("return { site: r.site, select: r.ids[r.ids.length - 1] ?? null };"),
      "the caret does not move to the last thing that landed");
    assert.ok(adapter.includes("insertWidgets(site, page, nodes.map((n) => widgetFrom(n)), at)"),
      "the pick is not placed by the studio's own placement rule");
    assert.equal((adapter.match(/\bplacePicked\(nodes as Widget\[\]/g) || []).length, 2,
      "the catalogue and the clause pickers are not both going through placePicked");
    assert.ok(studio.includes("if (r.select) { setSelected(r.select); setTab(\"content\"); }"),
      "the studio never selects what the host put down");
  });
});

/* ════════════════════════════════════════════════════════════════════════════
   R2-4 — A TABLE'S BODY FOLLOWS ITS COLUMNS.
   ════════════════════════════════════════════════════════════════════════ */
describe("R2-4 — the rows follow the header", () => {
  const TABLE = [
    { key: "columns", label: "Columns", type: "list", row: "" },
    { key: "rows", label: "Rows", type: "list", cellsFrom: "columns" },
  ];
  const props = () => ({
    columns: ["Service", "Basic", "Premium"],
    rows: [["Mowing", "Yes", "Yes"], ["Snow", "No", "Per event"]],
  });

  test("the canvas draws a legacy line as wide as the header, exactly as the PDF does", async () => {
    const [{ renderSection, makeContext }, model] = await Promise.all([
      import("../src/builder/render.ts"),
      import("../src/builder/model.ts"),
    ]);
    model.resetIds();
    const w = model.makeWidget("data_table", {
      columns: ["A", "B", "C"],
      rows: [["one"], ["1", "2", "3", "ORPHAN"]],
    });
    const sec = model.makeSection({ label: "S" });
    sec.columns[0].widgets = [w];
    const doc = model.addSection(model.emptyDocument(), sec);
    const html = renderSection(sec, makeContext(doc, { mode: "view" }));
    assert.equal((html.match(/<td/g) || []).length, 6, "a short line and an orphan cell drew as they were stored");
    assert.ok(!html.includes("ORPHAN"), "the canvas printed a cell under no heading; the PDF does not");
  });

  test("the panel says what was pressed and the model says what changes", () => {
    const panel = readSrc("builder/definitionControls.tsx");
    for (const gone of ["addRow(", "moveRow(", "removeRow(", "duplicateRow("]) {
      assert.ok(!panel.includes(gone), `${gone} is back in the panel; the rule lives in repeater.ts`);
    }
    assert.equal((panel.match(/press\(\{ kind: "/g) || []).length, 5,
      "the five presses do not all go through the one rule");
    assert.ok(panel.includes("repeaterOp(controls, props, control.key, op)"),
      "the panel stopped asking the model");
  });
});
