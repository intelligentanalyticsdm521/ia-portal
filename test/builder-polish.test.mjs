// test/builder-polish.test.mjs — the usability POLISH pass (§11.11).
//
// Every describe below names the finding it answers, from
// `overnight-report/BUILDER_USER_TEST_2026-09-17_RERUN.md` §6 (N-1 … N-7) and
// from BUILDER_UX_SPEC_2026-09-16 (M-7, M-8, M-21, M-22, M-23, M-24).
//
// The rule these follow is the platform's: **assert the wanted output
// APPEARS**. "No exception was thrown" is what the send that sent no email
// reported for three weeks.
//
// MUTATION CHECKS — each was made red on purpose and then put back:
//   1. take `data-builder-anchor="send"` off the proposal Send button
//        → "every button that can refuse carries an anchor" red (proposal suite)
//   2. make `writeDetails` keep writing `meta.detailValues`
//        → "the first save MOVES it" red (proposal suite)
//   3. make `travelTo` drop the future instead of keeping it
//        → "the steps after the one you are on stay listed" red
//   4. let `menuFor` put Delete anywhere but last
//        → "Delete is last, separated and destructive" red
//   5. make `setWidgetLocked` unlock a required part
//        → "a required part cannot be unlocked, however it is asked" red
//   6. let `findResults` return a "create" row (and: drop the
//      `createsRecord` filter in findResults, or put `return false` back
//      into createsRecords — both go RED now, neither did before)
//        → "Find never creates a record" red
//   7. put the proposal sentence back on `heading` as a plain string
//        → four "the … pane never reads like a proposal" rows red at once
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  initHistory, push, undo, redo, travelTo, steps, cursor,
  DEFAULT_STEP, FIRST_STEP, HISTORY_LIMIT,
} from "../src/builder/history.ts";
import { menuFor } from "../src/builder/builderMenu.ts";
import { findResults, ALWAYS_ACTIONS, createsRecords, recordMakers, FIND_GROUP_LABEL } from "../src/builder/find.ts";
import {
  makeSection, makeWidget, emptyDocument, serialise, deserialise,
  setWidgetLocked, cloneSection, isRequired, REQUIRED_KINDS,
} from "../src/builder/model.ts";
import { outline } from "../src/builder/navigatorModel.ts";
import { matchShortcut, SHORTCUT_HELP } from "../src/builder/shortcuts.ts";
import { PREMADE_DESIGNS, slotsOverText, textLayerHeight } from "../src/builder/adapters/mybrand/templates.ts";
import { isSavedBlock, savedTemplateEntries, BLOCK_PURPOSE, SAVED_PURPOSE } from "../src/builder/templates.ts";

const SRC = (rel) => readFileSync(path.join(process.cwd(), "src", rel), "utf8");

/** A document with three named sections and something in each. */
function doc3() {
  const d = emptyDocument();
  d.sections = ["Agreement at a glance", "Pricing schedule", "Acceptance"].map((label) => {
    const s = makeSection({ label });
    s.columns[0].widgets = [makeWidget("paragraph", { text: label })];
    return s;
  });
  return d;
}

/* ══════════════════════════════════════════════════════════════════════════
   M-7 — undo is a history you can travel in
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-7 · what you've changed, as named steps you can travel to", () => {
  test("every step carries the words that describe it", () => {
    let h = initHistory("a");
    h = push(h, "b", null, "Added a pricing table");
    h = push(h, "c", null, "Moved “Pricing schedule” up");
    const rows = steps(h);
    assert.deepEqual(rows.map((r) => r.label),
      ["Moved “Pricing schedule” up", "Added a pricing table", FIRST_STEP]);
    assert.equal(rows[0].current, true, "the newest step is not the one we are on");
    assert.equal(rows.filter((r) => r.current).length, 1, "two steps claim to be current");
  });

  test("an unnamed push still says something — never a blank row", () => {
    const h = push(initHistory("a"), "b");
    assert.equal(steps(h)[0].label, DEFAULT_STEP);
    assert.ok(DEFAULT_STEP.trim().length > 0);
  });

  test("one typing burst is ONE step, named for the field and not the keystroke", () => {
    let h = initHistory("");
    for (const v of ["S", "Sn", "Sno", "Snow"]) h = push(h, v, "w1:text", "Typed in the heading");
    assert.equal(h.past.length, 1, "four keystrokes made four steps");
    assert.equal(steps(h)[0].label, "Typed in the heading");
  });

  test("clicking a step travels there, and what came after STAYS listed", () => {
    // MUTATION 3: make travelTo drop `future` and this goes red.
    let h = initHistory("a");
    h = push(h, "b", null, "one");
    h = push(h, "c", null, "two");
    const back = travelTo(h, 0);
    assert.equal(back.present, "a");
    assert.equal(cursor(back), 0);
    const rows = steps(back);
    assert.equal(rows.length, 3, "the steps after the one we travelled to were thrown away");
    assert.deepEqual(rows.filter((r) => r.ahead).map((r) => r.label), ["two", "one"]);
    // …and you can come back.
    assert.equal(travelTo(back, 2).present, "c");
  });

  test("undo and redo ARE travel — one mechanism, not three that can disagree", () => {
    let h = initHistory("a");
    h = push(h, "b", null, "one");
    h = push(h, "c", null, "two");
    assert.deepEqual(undo(h), travelTo(h, 1));
    assert.deepEqual(redo(undo(h)), h);
    assert.equal(undo(initHistory("a")).present, "a", "undo at the bottom moved");
  });

  test("the labels never get out of step with the values", () => {
    let h = initHistory("a");
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) h = push(h, `v${i}`, null, `step ${i}`);
    assert.equal(h.past.length, h.pastLabels.length);
    assert.equal(steps(h).length, h.past.length + 1 + h.future.length);
    const walked = travelTo(h, 3);
    assert.equal(walked.pastLabels.length, walked.past.length);
    assert.equal(walked.futureLabels.length, walked.future.length);
  });

  test("the panel is a real screen with a way back to each step", () => {
    const panel = SRC("builder/HistoryPanel.tsx");
    assert.match(panel, /data-builder-history="1"/);
    assert.match(panel, /data-history-step=\{s\.index\}/);
    // ABSENT: the coaching paragraph, and our own name for the panel.
    // PRESENT: the reference editor's one word, "History" (D-172).
    assert.doesNotMatch(panel, /Every step you have taken, newest first/,
      "the coaching paragraph is back inside the history panel");
    assert.doesNotMatch(panel, /What you&rsquo;ve changed<\/strong>/,
      "the panel is called What you've changed again");
    assert.match(panel, />History<\/strong>/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   M-8 — right-click anything
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-8 · one menu, wherever it is opened from", () => {
  test("the menu is the reference editor's twelve rows, in its order (D-172)", () => {
    // Driven in a live Elementor on 2026-09-19: right-click a widget and read
    // `.elementor-context-menu-list__item`. The capture is in
    // overnight-report/elementor-reference/widgets/_zz_screen_round1.json.
    // ROUND 2 re-drove it and found the list above was the WIDGET menu asked
    // of a container. A container's own menu is fourteen rows: "Add New
    // Container" third, "Save as a template" (badged New) instead of "Save as
    // a global", which a container does not have at all.
    const box = menuFor({ kind: "section", canPaste: true, canSaveBlock: true, name: "Container" });
    assert.deepEqual(box.map((i) => i.action), ["edit", "duplicate", "addContainer", "copy", "paste",
      "pasteStyle", "pasteInteractions", "pasteFromOtherSite", "resetStyle", "saveTemplate",
      "saveDefault", "structure", "delete"]);
    const widget = menuFor({ kind: "widget", canPaste: true, canSaveBlock: true, name: "Heading" });
    assert.deepEqual(widget.map((i) => i.action), ["edit", "duplicate", "copy", "paste", "pasteStyle",
      "pasteInteractions", "pasteFromOtherSite", "resetStyle", "saveGlobal", "saveDefault",
      "structure", "delete"]);
  });

  test("the rows we invented are GONE from every kind of target", () => {
    for (const facts of [{ kind: "section" }, { kind: "widget" }, { kind: "widget", container: true }]) {
      const actions = menuFor(facts).map((i) => i.action);
      for (const gone of ["moveUp", "moveDown", "addAbove", "addBelow", "saveBlock",
                          "showInOutline", "group", "ungroup", "toRow", "toColumn",
                          "toGrid", "lock", "unlock", "hide", "show"]) {
        assert.ok(!actions.includes(gone), `${gone} is back in the menu`);
      }
    }
  });

  test("the first row is Edit <Element>, which the reference really does have", () => {
    // One audit row claimed the reference has no Edit row. It does — checked,
    // not remembered: its first row reads "Edit Text Editor".
    assert.equal(menuFor({ kind: "widget", name: "Heading" })[0].label, "Edit Heading");
    assert.equal(menuFor({ kind: "section" })[0].label, "Edit Container");
  });

  test("six rows print their chord, as the reference's do", () => {
    const items = menuFor({ kind: "widget", canPaste: true });
    const chords = Object.fromEntries(items.filter((i) => i.shortcut).map((i) => [i.action, i.shortcut]));
    // ROUND 2: the reference's own glyphs, read off its menu on 2026-09-19.
    assert.deepEqual(chords, {
      duplicate: "^+D", copy: "^+C", paste: "^+V",
      pasteStyle: "^+⇧+V", structure: "^+I", delete: "⌦",
    });
  });

  test("Delete is last, separated and destructive", () => {
    // MUTATION 4: move Delete up one and this goes red.
    const items = menuFor({ kind: "section", index: 0, total: 2 });
    const last = items[items.length - 1];
    assert.equal(last.action, "delete");
    assert.equal(last.danger, true);
    assert.equal(last.separator, true);
    assert.equal(items.filter((i) => i.danger).length, 1, "something else is coloured destructive");
  });

  test("a greyed row carries the REASON, because a grey button explains nothing", () => {
    const locked = menuFor({
      kind: "widget", locked: true,
      lockedReason: "The footer can't be deleted — it has to be on every email you send.",
    });
    for (const a of ["delete", "duplicate"]) {
      const row = locked.find((i) => i.action === a);
      assert.equal(row.disabled, true, `${a} is not greyed on a locked part`);
      assert.match(row.reason, /every email you send/);
    }
    const nothingCopied = menuFor({ kind: "widget", canPaste: false }).find((i) => i.action === "paste");
    assert.match(nothingCopied.reason, /Nothing has been copied/);
    // The two rows the reference greys for a reason of its own.
    const interactions = menuFor({ kind: "widget" }).find((i) => i.action === "pasteInteractions");
    assert.equal(interactions.disabled, true);
    assert.match(interactions.reason, /hover or click behavior/);
    const global = menuFor({ kind: "widget" }).find((i) => i.action === "saveGlobal");
    assert.equal(global.disabled, true);
    assert.match(global.reason, /not on this plan/);
  });

  test("hiding and locking are NOT menu rows — the eye lives in the tree (D-172)", () => {
    // ABSENT: the reference's menu has neither, so M-21's promise moved to the
    // one surface the reference does put an eye on, the Structure window.
    const any = menuFor({ kind: "widget", hidden: true, locked: true }).map((i) => i.action);
    for (const gone of ["hide", "show", "lock", "unlock"]) {
      assert.ok(!any.includes(gone), `${gone} is back in the menu`);
    }
    // PRESENT: a part the LAW locks is still refused, and still says why.
    const locked = menuFor({ kind: "widget", locked: true, lockedReason: "It has to be on every email." });
    assert.equal(locked.find((i) => i.action === "delete").disabled, true);
    assert.match(locked.find((i) => i.action === "delete").reason, /every email/);
  });

  test('"Save as default" replaces our own wording, and is greyed where it cannot save', () => {
    // The reference's row is "Save as default". "Save this as my own block" was
    // ours, and it was on sections only.
    const off = menuFor({ kind: "section" }).find((i) => i.action === "saveDefault");
    assert.equal(off.disabled, true, "a row that quietly does nothing is worse than a greyed one");
    assert.equal(off.label, "Save as default");
    assert.ok(!menuFor({ kind: "section", canSaveBlock: true }).some((i) => i.action === "saveBlock"));
    assert.ok(!menuFor({ kind: "section", canSaveBlock: true }).find((i) => i.action === "saveDefault").disabled);
  });

  test("RIGHT-CLICK and the outline open the SAME menu — and the handle's ⋯ is gone", () => {
    /* WAS "the page, the widget handle and the outline all open the SAME
       menu". The ⋯ was the sixth button on the widget handle, and the six
       came off on 2026-09-19 (Brandon: "confusing"). Right-click is the one
       door on the page, which is where the reference editor keeps it — so the
       promise this test makes is unchanged and one surface shorter. */
    const canvas = SRC("builder/Canvas.tsx");
    const nav = SRC("builder/Navigator.tsx");
    const shell = SRC("builder/BuilderShell.tsx");
    assert.ok(!canvas.includes("data-widget-more"), "the ⋯ is back on the widget handle");
    // PRESENT: right-click anywhere on the page, and the outline's own ⋯.
    assert.match(canvas, /onContextMenu=\{\(e\) => \{/, "right-click does nothing on the page");
    assert.match(canvas, /onContextMenu\(\{ kind: "widget", path \}/, "right-click on a widget opens nothing");
    assert.match(canvas, /onContextMenu\(\{ kind: "section", sectionId: section\.id \}/);
    /* AND THE OUTLINE'S OWN ⋯ IS GONE TOO (D-172). The reference puts no
       menu button on a row: right-click is the one door, on the page and in
       the tree alike. ABSENT here, PRESENT above. */
    assert.ok(!nav.includes('data-nav-more'), "the ⋯ is back on every outline row");
    // One builder of the items, one runner of them.
    assert.equal((shell.match(/menuFor\(\{/g) || []).length, 1, "the menu is built in two places");
    assert.equal((shell.match(/const runMenuAction = useCallback/g) || []).length, 1);
    assert.match(shell, /<ContextMenu/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   M-21 — lock and hide, visibly
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-21 · lock and hide say which they are", () => {
  test("locking writes the ONE flag the remove operations already refuse on", () => {
    const d = doc3();
    const path = { sectionId: d.sections[0].id, columnIndex: 0, widgetIndex: 0 };
    const locked = setWidgetLocked(d, path, true);
    assert.equal(locked.sections[0].columns[0].widgets[0].locked, true);
    const unlocked = setWidgetLocked(locked, path, false);
    assert.equal("locked" in unlocked.sections[0].columns[0].widgets[0], false,
      "an unlocked widget still carries the key, so a clean document is no longer byte-identical");
    assert.equal(serialise(unlocked), serialise(d));
  });

  test("a required part cannot be unlocked, however it is asked", () => {
    // MUTATION 5: drop the isRequired guard in setWidgetLocked and this is red.
    const d = emptyDocument();
    const s = makeSection({ label: "Footer" });
    s.columns[0].widgets = [makeWidget("email_footer", {}, { locked: true })];
    d.sections = [s];
    const path = { sectionId: s.id, columnIndex: 0, widgetIndex: 0 };
    const after = setWidgetLocked(d, path, false);
    assert.equal(after.sections[0].columns[0].widgets[0].locked, true,
      "the unsubscribe footer was unlocked, which is one click from deleting it");
    assert.ok(REQUIRED_KINDS.has("email_footer"));
    assert.equal(isRequired(makeWidget("paragraph")), false);
  });

  test("the outline row has NO padlock — the reference's tree has no lock control", () => {
    // ABSENT (D-172): the author's own switch, drawn on every row all the
    // time. PRESENT: the model still refuses to unlock a part the LAW locks —
    // which is the half of M-21 that protects the unsubscribe footer, and it
    // is tested above by `setWidgetLocked`, not by a button.
    const nav = SRC("builder/Navigator.tsx");
    assert.ok(!nav.includes("data-nav-locked"), "the padlock is back on every outline row");
    assert.ok(!nav.includes("LockOpen"), "the open padlock is back");
    assert.ok(!nav.includes("onLockWidget?.("), "a row can lock a widget again");
    // PRESENT: the eye, on hover, as the reference draws it.
    assert.match(nav, /hoverId === row\.id \|\| hidden/);
  });

  test("the padlock and the eye left the handle for the menu, and the state is still readable", () => {
    /* WAS "the widget handle carries both, with the state in the attribute" —
       an eye and a padlock among six buttons on every widget. Deleted
       2026-09-19; the handle is the grip alone (a container also gets an "x").
       M-21's promise — lock and hide SAY which they are — is kept by the two
       surfaces that remain, so this is the absence and the presence together. */
    const canvas = SRC("builder/Canvas.tsx");
    for (const gone of ["data-widget-hidden", "data-widget-locked", "bxc-wtool-lock", "bxc-wtool-eye"]) {
      assert.ok(!canvas.includes(gone), `"${gone}" is back on the widget handle`);
    }
    // PRESENT 1 — the menu is the reference's, and neither Lock nor Hide is in
    // it (D-172). What the menu keeps is the refusal a LAW-locked part earns.
    const menu = SRC("builder/builderMenu.ts");
    assert.ok(!menu.includes('action: "hide"'), "Hide is back in the menu");
    assert.ok(!menu.includes('action: "lock"'), "Lock is back in the menu");
    assert.match(menu, /action: "delete", label: "Delete"/);
    // PRESENT 2 — the outline row still SHOWS the state, which is where a
    // hidden section is found again.
    const nav = SRC("builder/Navigator.tsx");
    assert.match(nav, /\{hidden \? <EyeOff size=\{12\} \/> : <Eye size=\{12\} \/>\}/);
    assert.match(nav, /textDecoration: hidden \? "line-through" : "none"/);
  });

  test("the outline knows which parts the author may not unlock", () => {
    const d = emptyDocument();
    const s = makeSection({ label: "Footer" });
    s.columns[0].widgets = [makeWidget("email_footer", {}, { locked: true }), makeWidget("paragraph")];
    d.sections = [s];
    const rows = outline(d).filter((r) => r.kind === "widget");
    assert.equal(rows[0].required, true);
    assert.equal(rows[1].required, false);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   M-22 — Find
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-22 · one box: sections, then things to add, then what to do", () => {
  const input = { doc: doc3(), adapter: "proposal" };

  test("Ctrl+E opens it, and the “?” panel lists the chord", () => {
    assert.equal(matchShortcut({ key: "e", ctrlKey: true }), "find");
    assert.equal(matchShortcut({ key: "E", metaKey: true }), "find");
    assert.ok(SHORTCUT_HELP.some((r) => r.keys === "Ctrl + E"),
      "an advertised shortcut that is not listed is a shortcut nobody finds");
    assert.ok(SHORTCUT_HELP.some((r) => /Ctrl \+ Shift \+ H/.test(r.keys)));
  });

  test("sections come FIRST — somebody typing “pri” means the one they can see", () => {
    const rows = findResults("pricing", input);
    assert.equal(rows[0].kind, "section");
    assert.equal(rows[0].label, "Pricing schedule");
    const kinds = rows.map((r) => r.kind);
    assert.ok(kinds.indexOf("section") < kinds.lastIndexOf("widget") || !kinds.includes("widget"));
    assert.ok(kinds.lastIndexOf("widget") < kinds.indexOf("action") || !kinds.includes("action")
      || kinds.indexOf("action") > kinds.indexOf("widget"));
  });

  test("an empty box shows NOTHING — the reference's finder is blank until you type", () => {
    // ROUND 2, driven on 2026-09-19: `#elementor-finder__content` is empty
    // until a character is typed. Ours opened onto a "DO THIS" list of nine
    // rows, which is a menu wearing a search box.
    assert.deepEqual(findResults("", input), []);
    // PRESENT: the actions have not gone — they are found when they are asked for.
    assert.ok(findResults("struct", input).some((r) => r.actionId === "outline"),
      "Structure can no longer be found by typing it");
  });

  test("every word has to match, so two words narrow", () => {
    assert.equal(findResults("pricing acceptance", input).filter((r) => r.kind === "section").length, 0);
  });

  test("an adapter's own actions are offered beside the engine's", () => {
    const rows = findResults("send", {
      ...input,
      actions: [{ id: "send", label: "Send to customer", hint: "Email them a link" }],
    });
    assert.ok(rows.some((r) => r.actionId === "send"));
  });

  test("it FINDS and JUMPS — it never creates a record (D-25)", () => {
    // MUTATION 6: add a "create" row to ALWAYS_ACTIONS and this goes red.
    //
    // `createsRecords` was `return false` until 2026-09-17 — a constant in
    // the shape of a guard, which passed this line on the day somebody added
    // a creating action. It now reads the rows, so the three assertions
    // below are about the real thing.
    assert.equal(createsRecords(), false, "nothing the ENGINE offers makes a row");
    const creator = { id: "new-page", label: "Add a page", createsRecord: true };
    assert.equal(createsRecords([creator]), true,
      "a flagged action has to be SEEN — a guard that cannot go true is not a guard");
    assert.deepEqual(recordMakers([...ALWAYS_ACTIONS, creator]), [creator]);
    // … and Find refuses to offer it, whichever side put it there.
    const offered = findResults("page", { ...input, actions: [creator] });
    assert.equal(offered.some((r) => r.actionId === "new-page"), false,
      "Find must never offer a row that makes a record (D-25)");
    assert.equal(findResults("page", { ...input, actions: [creator] })
      .some((r) => r.actionId === "new-page"), false,
      "… including when the author types its own name");
    for (const a of ALWAYS_ACTIONS) {
      assert.ok(!/^(new|create|add a page|make)/i.test(a.label),
        `Find offers "${a.label}", which makes a row from inside the editor — that is D-25`);
    }
    const every = findResults("", input).concat(findResults("a", input));
    for (const r of every) {
      assert.ok(r.kind !== "action" || !/create|new page/i.test(r.label));
    }
  });

  test("the box says what each run of rows is", () => {
    assert.deepEqual(Object.keys(FIND_GROUP_LABEL).sort(), ["action", "section", "widget"]);
    const box = SRC("builder/FindBox.tsx");
    assert.match(box, /data-builder-find="1"/);
    assert.match(box, /data-find-result=\{r\.id\}/);
  });

  test("a widget's row reads in THIS builder's words (N-4)", () => {
    const inEmail = findResults("heading", { doc: doc3(), adapter: "email" }).find((r) => r.kind === "widget");
    const inDoc = findResults("heading", input).find((r) => r.kind === "widget");
    assert.ok(inEmail && inDoc);
    assert.notEqual(inEmail.hint, inDoc.hint);
    assert.ok(!/document|scope of work/i.test(inEmail.hint));
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   M-23 — save your own block
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-23 · the part you write the same way every time", () => {
  test("a block and a template are ONE store, told apart by their shape", () => {
    assert.equal(isSavedBlock({ document: { sections: [{}] } }), true);
    assert.equal(isSavedBlock({ document: { sections: [{}, {}] } }), false);
    assert.equal(isSavedBlock({}), false);
  });

  test("it is filed under “Your own blocks” in the library", () => {
    const rows = [
      { id: "1", name: "Severe weather clause", description: "Every winter agreement", document: { sections: [{}] } },
      { id: "2", name: "Snow agreement", description: "", document: { sections: [{}, {}] } },
    ];
    const entries = savedTemplateEntries(rows, () => emptyDocument());
    assert.equal(entries[0].purpose, BLOCK_PURPOSE);
    assert.equal(entries[1].purpose, SAVED_PURPOSE);
    assert.match(entries[0].useCase, /Every winter agreement/);
  });

  test("and in the “+” picker, as its own list", () => {
    const gallery = SRC("builder/SectionGallery.tsx");
    assert.match(gallery, /Your own blocks · \$\{blocks\.length\}/);
    assert.match(gallery, /data-saved-block=\{t\.id\}/);
    assert.match(gallery, /onPlaceSavedBlock/);
  });

  test("the name-and-one-line dialog replaces a browser prompt", () => {
    const dlg = SRC("builder/NameBlockDialog.tsx");
    assert.match(dlg, /data-builder-nameblock="1"/);
    assert.match(dlg, /data-block-name/);
    assert.match(dlg, /data-block-note/);
    assert.ok(!/window\.prompt\(/.test(dlg), "the dialog still calls a browser prompt");
  });

  test("dropping the same block twice makes two sections, not two views of one", () => {
    const original = doc3().sections[0];
    const a = cloneSection(original);
    const b = cloneSection(original);
    assert.notEqual(a.id, b.id);
    assert.notEqual(a.columns[0].widgets[0].id, b.columns[0].widgets[0].id);
    assert.notEqual(a.columns[0].widgets[0].id, original.columns[0].widgets[0].id);
  });

  // One Creative Studio (11 Nov 2026): in Document Studio a block is saved by
  // right-clicking a section, Save as template. The studio hands the host ONE
  // section; the host must save what it is handed, through the store it
  // already has, so the row is one section (a block), not the whole document.
  test("the proposal saves a section block through the store it already has", () => {
    const studio = SRC("design/ui/DesignBuilder.tsx");
    const menu = studio.slice(studio.indexOf('else if (a === "save-template" && saveTemplateFn) {'));
    assert.match(menu, /const sections = h\?\.kind === "section" \? \[h\.section\]/, "the studio hands over one section");
    assert.match(menu, /saveTemplateFn\(one, name\)/);
    const builder = SRC("builder/proposal/ProposalStudio.tsx");
    assert.match(builder, /onSaveTemplate=\{revision \? undefined : \(/, "Document Studio's Save as template is the proposal's");
    assert.doesNotMatch(builder, /\(_site, name\) => saveAsTemplate\(name, ""\)/,
      "the site the studio hands over is ignored, so a one-section block is saved as the whole document");
    assert.match(builder, /api\.post\("\/proposal-templates", \{/);
    assert.ok(!/\/proposal-blocks/.test(builder), "a second store was added for blocks");
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   N-3 — nothing covers the words in the Design Studio
   ══════════════════════════════════════════════════════════════════════════ */

describe("N-3 · a picture slot never sits over a headline", () => {
  const BRAND = {
    businessName: "Northwind Commercial Services",
    logoUrl: "",
    colours: { primary: "#111111", secondary: "#222222", accent: "#333333", text: "#444444", background: "#555555" },
    fonts: { heading: "Inter", body: "Inter" },
  };

  test("a text layer is measured by what it WRAPS to, not by its one stored line", () => {
    const oneLine = { kind: "text", content: "Hi", size: 40, w: 900, lineHeight: 1.2 };
    const twoLines = { kind: "text", content: "x".repeat(120), size: 40, w: 300, lineHeight: 1.2 };
    assert.ok(textLayerHeight(twoLines) > textLayerHeight(oneLine) * 2,
      "a wrapped headline measures as one line, which is how a slot lands on its second");
  });

  for (const d of PREMADE_DESIGNS) {
    test(`${d.key}: no picture slot covers any words`, () => {
      // MUTATION: move ig_post's logo slot to y:470 and this goes red.
      const bad = slotsOverText(d.build(BRAND, d.count?.default));
      assert.deepEqual(bad, [],
        bad.map((x) => `${x.slot} covers “${x.text}”`).join("; "));
    });
  }

  test("and the check reads the SAME scenes the studio opens", () => {
    assert.ok(PREMADE_DESIGNS.length >= 8, "templates went missing from the gallery");
    for (const d of PREMADE_DESIGNS) {
      const scene = d.build(BRAND, d.count?.default);
      assert.ok(scene.layers.length > 0, `${d.key} opens empty`);
    }
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   N-5 / N-6 — the landing surface
   ══════════════════════════════════════════════════════════════════════════ */

describe("N-5 · the landing surface asks with the app's own dialog", () => {
  const page = SRC("pages/spark/SparkLandingPagesPage.tsx");

  test("no browser grey box anywhere on it", () => {
    assert.ok(!/(?<!`)window\.confirm\(/.test(page.replace(/^\s*\*.*$/gm, "")),
      "window.confirm is back on the landing surface");
    assert.ok(!/window\.alert\(/.test(page));
  });

  test("it is the SAME component the website's Publish confirm uses", () => {
    assert.match(page, /<IadmModal/);
    assert.match(page, /size="confirm"/);
    assert.match(page, /data-landing-confirm="1"/);
    const website = SRC("builder/adapters/website/WebsiteBuilder.tsx");
    assert.match(website, /size="confirm"/, "the two confirms drifted apart");
  });

  test("both questions name the row and say what happens", () => {
    assert.match(page, /Put “\$\{p\.name\}” on the internet\?/);
    assert.match(page, /Delete “\$\{p\.name\}”\?/);
    assert.match(page, /anybody holding the link will get a “page not found”/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   M-24 — it opens from the document alone
   ══════════════════════════════════════════════════════════════════════════ */

describe("M-24 · nothing waits on the catalogue before the page is on screen", () => {
  test("the canvas carries the marker the open-time measurement reads", () => {
    assert.match(SRC("builder/Canvas.tsx"), /data-builder-canvas=\{doc\.sections\.length\}/);
  });

  test("the pane says “loading your catalogue…” rather than “nothing here”", () => {
    const builder = SRC("builder/proposal/ProposalStudio.tsx");
    // D-156: the picker is ONE component now and lives beside its readers in
    // components/oliver/ProposalCatalogPicker.tsx. The builder is what hands
    // it the "still loading" flag, so the two halves are asserted apart.
    const picker = SRC("components/oliver/ProposalCatalogPicker.tsx");
    assert.match(picker, /data-catalogue-loading="1"/);
    assert.match(picker, /Loading your catalog…/);
    assert.match(builder, /loading=\{catalogueLoading\}/);
    // And it stops saying it when the read fails, or it says it for ever.
    assert.match(builder, /\.finally\(\(\) => setCatalogueLoading\(false\)\)/);
  });

  test("the catalogue, the clauses and the templates are read in parallel, after mount", () => {
    const builder = SRC("builder/proposal/ProposalStudio.tsx");
    assert.ok(!/await api\.get<any>\("\/catalog\/offerings/.test(builder),
      "the catalogue is awaited before the builder renders");
  });
});
