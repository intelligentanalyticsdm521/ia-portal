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
import {
  makeSection, makeWidget, emptyDocument, serialise, deserialise,
  setWidgetLocked, cloneSection, isRequired, REQUIRED_KINDS,
} from "../src/builder/model.ts";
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
    const website = SRC("arion/sites/WebsitePageStudio.tsx");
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
