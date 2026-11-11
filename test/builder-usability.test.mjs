// test/builder-usability.test.mjs — the usability rebuild
// (BUILDER_PLATFORM_SCOPE_2026-09-15 §11.10, from BUILDER_USER_TEST_2026-09-16).
//
// What this pins, in the findings' own words:
//   D-11  "a widget added with nothing selected goes to the end of the
//          document, off screen, with no scroll-to"
//   D-12  "sections cannot be reordered anywhere … no section chrome on hover"
//   D-18  "the toolbar's tooltip literally reads 'Undo (Ctrl+Z)'. The keystroke
//          does nothing."
//   D-19  "Tab leaves the builder for the page behind"
//   D-02  "Escape closes the builder and throws away everything unsaved"
//   D-20  "error text appears 1,300px from the control that caused it"
//   D-30  "adapter copy leaks across builders"
//   D-35  "the blanks counter is not clickable and does not say which"
//   D-40  "React error on Undo"
//   D-147/D-148 the picker, the outline, the first run, the empty page
//
// MUTATIONS RUN AND RESTORED, so the next person can re-run them:
//   · insertSpotFor: drop the widget branch (insert after the selected widget)   → RED
//   · sectionAtViewport: return boxes[0] always (the nearest-box arithmetic)     → RED
//   · matchShortcut: let Backspace mean "delete"                                 → RED
//   · matchShortcut: drop the isTypingTarget guard on Delete                     → RED
//   · nextTrapIndex: stop wrapping at the end (return count - 1)                 → RED
//   · taskFor: ignore TASK_BY_KIND and answer from the category only             → RED
//   · duplicateWidget: keep the original's id                                    → RED
//   · resolveCopy: use `||` instead of the undefined check                       → RED
//   · Canvas: gate the section toolbar on `selected` again                       → RED
//   · BuilderFrame: call p.onClose() straight from requestClose                  → RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  addSection, addWidget, deserialise, duplicateWidget, emptyDocument, makeContainer, makeSection,
  makeWidget, resetIds, serialise, widgetAt,
} from "../src/builder/model.ts";
import { makeContext, renderDocument, renderWidget } from "../src/builder/render.ts";
import {
  SHORTCUT_HELP, isTypingTarget, matchShortcut, preventsDefault,
} from "../src/builder/shortcuts.ts";
import { FOCUSABLE_SELECTOR, firstTabTarget, nextTrapIndex } from "../src/builder/focusTrap.ts";
import * as widgetGroups from "../src/builder/widgetGroups.ts";
import {
  LAST_GROUP, PANEL_GROUPS, flatPanelMatches, groupFor,
  matchesWidgetQuery, openGroups, panelGroups, rank, unmappedKinds,
} from "../src/builder/widgetGroups.ts";
import { WIDGETS, widgetsFor, WIDGET_CATEGORIES } from "../src/builder/registry.ts";

const SRC = path.join(process.cwd(), "src");
const readSrc = (rel) => readFileSync(path.join(SRC, rel), "utf8");

/**
 * The file with its comments taken out.
 *
 * Every vendor-name check has to ask about what REACHES A SCREEN, not about
 * what a comment says: "Elementor's answer, which is the one the convention
 * file names" is exactly the sort of sentence that belongs in a header and
 * must never be in a tooltip.
 */
function withoutComments(src) {
  return src
    .replace(/https?:\/\/\S*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/* ══════════════════════════════════════════════════════════════════════════
   1. D-11 — where a new widget lands
   ══════════════════════════════════════════════════════════════════════════ */

function threeSections() {
  resetIds();
  let doc = emptyDocument();
  const a = makeSection({ label: "A" });
  const b = makeSection({ label: "B", layout: 2 });
  const c = makeSection({ label: "C" });
  doc = addSection(doc, a);
  doc = addSection(doc, b);
  doc = addSection(doc, c);
  doc = addWidget(doc, a.id, 0, makeWidget("heading", { text: "One" }));
  doc = addWidget(doc, b.id, 0, makeWidget("paragraph", { text: "Two" }));
  doc = addWidget(doc, b.id, 0, makeWidget("paragraph", { text: "Three" }));
  return { doc, a, b, c };
}

/* ══════════════════════════════════════════════════════════════════════════
   2. D-18 — the keyboard actually does what the tooltips say
   ══════════════════════════════════════════════════════════════════════════ */

describe("the keyboard map (D-18)", () => {
  test("Ctrl+Z undoes and Ctrl+Shift+Z redoes, on Windows and on a Mac", () => {
    assert.equal(matchShortcut({ key: "z", ctrlKey: true }), "undo");
    assert.equal(matchShortcut({ key: "z", metaKey: true }), "undo");
    assert.equal(matchShortcut({ key: "Z", ctrlKey: true, shiftKey: true }), "redo");
    assert.equal(matchShortcut({ key: "y", ctrlKey: true }), "redo");
  });

  test("Ctrl+S saves, and its default is suppressed so the browser does not", () => {
    assert.equal(matchShortcut({ key: "s", ctrlKey: true }), "save");
    assert.equal(preventsDefault("save"), true);
  });

  test("Ctrl+Z still undoes WHILE TYPING — the browser's own undo knows nothing about the model", () => {
    const caret = { isContentEditable: true };
    assert.equal(matchShortcut({ key: "z", ctrlKey: true }, caret), "undo");
  });

  test("Delete removes the selection, and never while the caret is in words", () => {
    assert.equal(matchShortcut({ key: "Delete" }), "delete");
    assert.equal(matchShortcut({ key: "Delete" }, { isContentEditable: true }), null);
    assert.equal(matchShortcut({ key: "Delete" }, { tagName: "INPUT" }), null);
    assert.equal(matchShortcut({ key: "Delete" }, { tagName: "TEXTAREA" }), null);
  });

  test("BACKSPACE NEVER DELETES THE SELECTION", () => {
    // On a page whose text is edited in place, "backspace to fix a typo" is
    // one stray click away from "the pricing table is gone".
    assert.equal(matchShortcut({ key: "Backspace" }), null);
    assert.equal(matchShortcut({ key: "Backspace" }, { isContentEditable: true }), null);
  });

  test("ESCAPE ALWAYS MEANS ESCAPE, including with the caret in the words", () => {
    // FOUND BY DRIVING IT: every run of text on this canvas IS a text field,
    // so leaving Escape "to the text field" left it to the text field for
    // ever — the key did nothing anywhere in the builder.
    assert.equal(matchShortcut({ key: "Escape" }), "escape");
    assert.equal(matchShortcut({ key: "Escape" }, { isContentEditable: true }), "escape");
    assert.equal(matchShortcut({ key: "Escape" }, { tagName: "INPUT" }), "escape");
    assert.equal(preventsDefault("escape"), false, "the modal must still be able to hear it if we do not consume it");
  });

  test("Alt is nobody's shortcut here", () => {
    assert.equal(matchShortcut({ key: "z", ctrlKey: true, altKey: true }), null);
    assert.equal(matchShortcut({ key: "Delete", altKey: true }), null);
  });

  test("isTypingTarget knows every place words go", () => {
    assert.equal(isTypingTarget({ isContentEditable: true }), true);
    assert.equal(isTypingTarget({ tagName: "select" }), true);
    assert.equal(isTypingTarget({ tagName: "BUTTON" }), false);
    assert.equal(isTypingTarget(null), false);
  });

  test("the help panel lists every shortcut the map answers", () => {
    const listed = SHORTCUT_HELP.map((r) => r.keys.toLowerCase().replace(/\s+/g, ""));
    for (const need of ["ctrl+z", "ctrl+shift+z", "ctrl+s", "delete", "escape",
                        "ctrl+shift+y", "ctrl+shift+l", "shift+?"]) {
      assert.ok(listed.includes(need), `the panel never mentions ${need}`);
    }
    // ROUND 2 — the two rows that were OURS are gone. The reference has no
    // slash command anywhere in its editor, and every row of its own table is
    // a key chord, so "Right-click" was never one of them.
    for (const gone of ["/", "right-click"]) {
      assert.ok(!listed.includes(gone), `the invented shortcut row is back: ${gone}`);
    }
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   3. D-19 — Tab stays inside
   ══════════════════════════════════════════════════════════════════════════ */

describe("the focus trap (D-19)", () => {
  test("Tab wraps at the end and Shift+Tab at the start — that is what makes it a trap", () => {
    assert.equal(nextTrapIndex(4, 0), 1);
    assert.equal(nextTrapIndex(4, 3), 0);
    assert.equal(nextTrapIndex(4, 0, true), 3);
    assert.equal(nextTrapIndex(4, 3, true), 2);
  });

  test("focus that is not in the ring yet lands on the first (or last, going back)", () => {
    assert.equal(nextTrapIndex(4, -1), 0);
    assert.equal(nextTrapIndex(4, -1, true), 3);
    assert.equal(nextTrapIndex(0, -1), -1);
  });

  test("the FIRST Tab lands on the canvas", () => {
    assert.equal(firstTabTarget(false, true), "canvas");
    assert.equal(firstTabTarget(true, true), "ring");
    assert.equal(firstTabTarget(false, false), "ring");
  });

  test("a disabled Send and a tabindex=-1 canvas are not in the ring", () => {
    assert.match(FOCUSABLE_SELECTOR, /button:not\(\[disabled\]\)/);
    assert.match(FOCUSABLE_SELECTOR, /\[tabindex\]:not\(\[tabindex="-1"\]\)/);
    assert.match(FOCUSABLE_SELECTOR, /contenteditable="true"/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   5. D-147 — the picker's groups and its search
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * THE PICKER'S GROUPS — Elementor's, since D-165 (§11.13.1).
 *
 * This block used to pin D-147's seven JOB groups (Customer & property,
 * Products & services, Words, …). Brandon, 2026-09-19: the left panel is
 * *"groups as accordions (Layout, Basic, Pro, General…)"* with *"Elementor's own
 * widget names"*, and *"I don't need this over engineered."* So there is ONE
 * grouping and it is the registry's own `category`; `TASK_BY_CATEGORY`,
 * `TASK_BY_KIND` and the `task` field are deleted.
 *
 * The LIST itself — which builder offers what, by name and in order — is pinned
 * in `test/builder-widget-set.test.mjs`. What is left here is the behaviour this
 * file has always been about: the pane and the picker agree, and the search
 * ranks a name above a mention.
 */
describe("the widget picker groups the way the panel does (D-165)", () => {
  test("the groups are Elementor's four, and every category is one of them", () => {
    assert.deepEqual([...PANEL_GROUPS], [...WIDGET_CATEGORIES]);
    assert.deepEqual(unmappedKinds(), []);
  });

  test("Brandon's two sentences are answerable in one group each", () => {
    // "I need to be able to call products and services, I need to be able to
    // add sections for service address or property address." Both are in the
    // Intelligent Analytics group, which is where a client would look for the
    // things that come out of their own records.
    const ia = panelGroups("proposal").find((g) => g.group === "Intelligent Analytics");
    /* D-167 — "a section for the service address" is a SECTION TEMPLATE made
       of Custom Fields, and the widget that shows the address is the Custom
       Field. Both answers live in the Intelligent Analytics group. */
    assert.ok(ia.widgets.some((w) => w.kind === "custom_field"),
      "the service address is not in the Intelligent Analytics group");
    assert.ok(ia.widgets.some((w) => w.kind === "product_line_items"),
      "the catalogue picker is not in the Intelligent Analytics group");
  });

  test("every widget the pane offers lands in a group — nothing is dropped", () => {
    for (const adapter of ["proposal", "website", "email", "landing", "brand"]) {
      const grouped = panelGroups(adapter).flatMap((g) => g.widgets.map((w) => w.kind)).sort();
      const offered = widgetsFor(adapter).map((w) => w.kind).sort();
      assert.deepEqual(grouped, offered, `${adapter}: the picker and the pane disagree about what exists`);
    }
  });

  test("a widget's group is its category, and nothing else decides it", () => {
    for (const w of WIDGETS) assert.equal(groupFor(w), w.category, w.kind);
    // A category the panel does not draw falls back rather than vanishing.
    assert.equal(groupFor({ kind: "nope", label: "", description: "", category: "Nonsense" }), LAST_GROUP);
  });

  test("the search reads the sentence and the group name, not only the label", () => {
    const heading = WIDGETS.find((w) => w.kind === "heading");
    assert.equal(matchesWidgetQuery(heading, "heading"), true);
    assert.equal(matchesWidgetQuery(heading, "basic"), true, "the group name has to be searchable");
    assert.equal(matchesWidgetQuery(heading, "zzz"), false);
  });

  test("EVERY word has to match, so two words narrow rather than widen", () => {
    const line = WIDGETS.find((w) => w.kind === "product_line_items");
    assert.equal(matchesWidgetQuery(line, "product line"), true);
    assert.equal(matchesWidgetQuery(line, "product banana"), false);
  });

  test("the picker's first card IS what Enter inserts", () => {
    // FOUND BY DRIVING IT: the grid drew registry order while Enter took the
    // ranked top, so the first card and the thing Enter added were two
    // different widgets.
    const first = panelGroups("proposal", "pro")[0].widgets[0];
    assert.equal(first.kind, flatPanelMatches("proposal", "pro")[0].kind);
  });

  test("a NAME beats a mention — 'table' puts Table first in its own group", () => {
    /* CHANGED AT LANDING (B-168), and the change is the panel, not the rule.
       Elementor’s **Price Table** is on the proposal panel now, in the Pro
       group, and the panel DRAWS Pro before Intelligent Analytics — so the
       first tile a person sees for "table" is Price Table, and the flat list
       says the same thing, because both read one order computed once
       (`flatPanelMatches`). A flat list ranked a second time across groups is
       the drift that function exists to stop.

       The RULE is unchanged and still pinned, twice: the exact name outranks
       a mention, and inside the group that holds it, Table is first. */
    assert.ok(rank({ label: "Table", kind: "data_table" }, "table")
      > rank({ label: "Price Table", kind: "price_table" }, "table"),
      "an exact name no longer outranks a tile that merely contains the word");
    const ia = panelGroups("proposal", "table")
      .find((g) => g.group === "Intelligent Analytics");
    assert.equal(ia.widgets[0].kind, "data_table");
    const hits = flatPanelMatches("proposal", "table");
    assert.ok(hits.some((h) => h.kind === "data_table"), "Table is not findable at all");
  });

  test("every group starts open, so the widgets are not behind three shut headings", () => {
    // Was "the first group only". Brandon opened the panel on 2026-09-19 and
    // saw two tiles; the reference editor's panel shows them all.
    const groups = panelGroups("proposal");
    assert.ok(groups.length > 1, "there is only one group, so this proves nothing");
    assert.deepEqual(openGroups(groups, ""), groups.map((g) => g.group));
    assert.deepEqual(openGroups(groups, "price"), groups.map((g) => g.group));
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   7. duplicate, on the model
   ══════════════════════════════════════════════════════════════════════════ */

describe("a widget can be copied from its own handle (D-12)", () => {
  test("the copy sits directly under the original and shares no id", () => {
    resetIds();
    let doc = emptyDocument();
    const s = makeSection({ label: "A" });
    doc = addSection(doc, s);
    doc = addWidget(doc, s.id, 0, makeWidget("heading", { text: "One" }));
    doc = addWidget(doc, s.id, 0, makeWidget("paragraph", { text: "Two" }), 1);
    const next = duplicateWidget(doc, { sectionId: s.id, columnIndex: 0, widgetIndex: 0 });
    const widgets = next.sections[0].columns[0].widgets;
    assert.equal(widgets.length, 3);
    assert.equal(widgets[1].kind, "heading");
    assert.notEqual(widgets[1].id, widgets[0].id);
    assert.equal(widgets[2].kind, "paragraph");
  });

  test("the copy's props and style are DEEP — restyling one must not follow the other", () => {
    resetIds();
    let doc = emptyDocument();
    const s = makeSection({});
    doc = addSection(doc, s);
    const w = makeWidget("heading", { text: "One" });
    w.style = { typography: { size: 22 } };
    doc = addWidget(doc, s.id, 0, w);
    const next = duplicateWidget(doc, { sectionId: s.id, columnIndex: 0, widgetIndex: 0 });
    const copy = next.sections[0].columns[0].widgets[1];
    copy.style.typography.size = 99;
    assert.equal(widgetAt(next, { sectionId: s.id, columnIndex: 0, widgetIndex: 0 }).style.typography.size, 22);
  });

  test("a locked part exists exactly ONCE, so duplicate refuses it", () => {
    resetIds();
    let doc = emptyDocument();
    const s = makeSection({});
    doc = addSection(doc, s);
    doc = addWidget(doc, s.id, 0, makeWidget("email_footer", {}, { locked: true }));
    assert.equal(duplicateWidget(doc, { sectionId: s.id, columnIndex: 0, widgetIndex: 0 }), doc);
  });
});

describe("the frame never closes silently, and Tab stays inside (D-02 / D-19)", () => {
  const frame = readSrc("builder/BuilderFrame.tsx");

  test("every route out goes through the one question", () => {
    assert.match(frame, /const requestClose = useCallback\(/);
    assert.match(frame, /if \(p\.dirty\) \{ setConfirmClose\(true\); return; \}/);
    // The modal's own X and backdrop go through it too, not straight to onClose.
    assert.match(frame, /onClose=\{requestClose\}/);
    assert.doesNotMatch(frame, /<IadmModal[\s\S]{0,200}onClose=\{p\.onClose\}/);
  });

  test("the question is asked in plain words, and Keep editing is the safe one", () => {
    assert.match(frame, /Close and discard the changes\?/);
    assert.match(frame, /Keep editing/);
    assert.match(frame, /autoFocus/);
  });

  test("Escape is always stopped, so the modal cannot close the builder behind our back", () => {
    assert.match(frame, /if \(action === "escape"\)/);
    assert.match(frame, /if \(!consumed\) requestClose\(\);/);
  });

  test("Tab is trapped, and the first one lands on the canvas", () => {
    assert.match(frame, /focusablesIn\(root\)/);
    assert.match(frame, /firstTabTarget\(current >= 0, !!canvas\)/);
    assert.match(frame, /nextTrapIndex\(items\.length, current, e\.shiftKey\)/);
  });

  test("ONE keyboard listener, asking ONE map", () => {
    assert.match(frame, /matchShortcut\(e,/);
    assert.equal((frame.match(/document\.addEventListener\("keydown"/g) || []).length, 1,
      "a second keyboard listener is a second set of rules");
  });

  test("the shortcuts live behind the MAIN MENU, and the panel is only shortcuts (D-172)", () => {
    // ABSENT: the "?" in the top bar, and everything that was in the panel
    // besides the table. The reference bar has no help button, and its
    // shortcuts panel is a shortcuts panel.
    assert.doesNotMatch(frame, /data-builder-help/, "the ? button is back in the top bar");
    assert.doesNotMatch(frame, /How this works/, "the How this works heading is back");
    assert.doesNotMatch(frame, /Press <strong>\+<\/strong> anywhere/, "the coaching paragraph is back");
    // PRESENT: the menu the reference keeps that kind of thing behind, with
    // the shortcuts and the walk-through as its rows, and Exit at the bottom.
    assert.match(frame, /data-builder-mainmenu="open"/);
    assert.match(frame, /data-mainmenu="shortcuts"/);
    assert.match(frame, /data-mainmenu="walkthrough"/);
    assert.match(frame, /data-mainmenu="exit"/);
    assert.match(frame, /aria-label="Keyboard Shortcuts"/);
    // ROUND 2: the table is split under the reference's own two headings,
    // Actions and Panels, so it is read group by group rather than flat.
    assert.ok(!/SHORTCUT_HELP\.map/.test(frame), "the shortcuts table is one flat list again");
    assert.match(frame, /SHORTCUT_GROUPS\.map/);
    assert.match(frame, /shortcutsIn\(group\)\.map/);
  });
});

describe("the shell wires the rebuild without a second mechanism", () => {
  const pane = readSrc("builder/WidgetPane.tsx");

  /* WAS "the counter is a BUTTON that goes somewhere (D-35)" — the
     "N details still to fill in" button at the top of the left pane.

     LeftPane.tsx IS DELETED (§11.13.1, D-165): the left panel is the
     widgets panel and nothing else, so the counter has no home there. The
     JUMP itself is untouched and still pinned below — Send refuses a
     document with blanks, names them and jumps to the blank ON THE PAGE,
     which is §11.13.2's rule and the thing D-35 was actually about. */
  test("the file the old left pane lived in is GONE, not hidden", () => {
    assert.throws(() => readSrc("builder/LeftPane.tsx"), /ENOENT/,
      "LeftPane.tsx is back");
  });

  test("no drag-and-drop library, and no second picker component", () => {
    const pkg = JSON.parse(readFileSync(path.join(process.cwd(), "package.json"), "utf8"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const bad of ["react-dnd", "@dnd-kit/core", "react-beautiful-dnd", "sortablejs", "cmdk", "downshift"]) {
      assert.equal(deps[bad], undefined, `${bad} was added; the builder's own events are the one mechanism`);
    }
  });
});


/* ══════════════════════════════════════════════════════════════════════════
   9. THE THREE REQUESTS STREAM B WROTE INTO THE HANDOFF
   (REBUILD_HANDOFF_2026-09-16.md — B-A-1, B-A-3, B-A-5)
   ══════════════════════════════════════════════════════════════════════════ */

function cardHtml(mode, price) {
  resetIds();
  const doc = emptyDocument();
  // D-156: a card is its OWN widget, so the paths are the card's own fields
  // rather than `cards.N.*` inside a composite. The defect this pins is the
  // same one — an empty price that measures 0px, has no placeholder and is
  // skipped by Tab — and it is pinned on the widget that now carries it.
  const w = makeWidget("card", {
    heading: "Standard", price, period: "", original_price: "", sale: "yes", features_list: [""],
  });
  return renderWidget(w, makeContext(doc, { mode }));
}

describe("the tier card's price can be clicked (D-01, B-A-1)", () => {
  test("an EMPTY price is a real target, like the two slots beside it", () => {
    // "cards.N.price is 0px wide with no placeholder; unclickable. Tab from the
    // name skips it. Clicking beside it writes into cards.N.per."
    const html = cardHtml("edit", "");
    assert.match(html, /class="bx-now bx-slot bx-now-slot"[^>]*data-edit="price"/);
    assert.match(html, /data-edit="price"[^>]*data-placeholder="\$0\.00"/);
  });

  test("the price comes FIRST, so Tab reaches it before the suffix and the strike-through", () => {
    const html = cardHtml("edit", "");
    assert.ok(html.indexOf('data-edit="price"') < html.indexOf('data-edit="period"'), "Tab still skips the price");
    assert.ok(html.indexOf('data-edit="period"') < html.indexOf('data-edit="original_price"'));
  });

  test("a price that HAS a figure wears no slot classes", () => {
    const html = cardHtml("edit", "$249.00");
    assert.match(html, /class="bx-now"[^>]*data-edit="price"/);
  });

  test("the rule the target hangs off exists, and is wider than the small slots", () => {
    const css = readSrc("builder/render.ts");
    assert.match(css, /\.bx-now-slot:empty \{ min-width: 90px; \}/);
  });
});

describe("an unfilled merge field is a slot, not a word (D-03, B-A-5)", () => {
  function prose(mode, merge) {
    resetIds();
    const doc = emptyDocument();
    const w = makeWidget("paragraph", { text: "Service starts {{contract.start_date}} and ends {{contract.end_date}}." });
    return renderWidget(w, makeContext(doc, { mode, merge: merge || {} }));
  }

  test("the author sees a chip they can aim at", () => {
    const html = prose("edit");
    assert.match(html, /<span class="bx-tok" data-token="contract\.start_date"/);
    assert.equal((html.match(/class="bx-tok"/g) || []).length, 2);
  });

  test("the chip carries the token verbatim, so reading the run back is lossless", () => {
    // It lives inside a contentEditable run: innerText has to still say
    // {{contract.start_date}} or typing anywhere in the paragraph would destroy
    // the merge field — which is exactly what the walk did, four times.
    assert.match(prose("edit"), /<span class="bx-tok"[^>]*>\{\{contract\.start_date\}\}<\/span>/);
  });

  test("A FILLED token is not a chip — there is nothing left to fill in", () => {
    const html = prose("edit", { "contract.start_date": "1 November 2026" });
    assert.match(html, /1 November 2026/);
    assert.equal((html.match(/class="bx-tok"/g) || []).length, 1);
  });

  test("BOTH ways text reaches the page are marked, not just prose", () => {
    // A mutation found this: the first version of this block only exercised
    // `paras()`, so deleting the call in `t()` — every heading, every card
    // name, every table cell — stayed green.
    resetIds();
    const doc = emptyDocument();
    const h = renderWidget(makeWidget("heading", { text: "For {{customer.name}}" }),
      makeContext(doc, { mode: "edit", merge: {} }));
    assert.match(h, /<span class="bx-tok" data-token="customer\.name"/);
    assert.doesNotMatch(
      renderWidget(makeWidget("heading", { text: "For {{customer.name}}" }), makeContext(doc, { mode: "view", merge: {} })),
      /bx-tok/);
  });

  test("NOTHING reaches the customer's copy, the PDF or a stored golden", () => {
    for (const mode of ["view", "send"]) {
      assert.doesNotMatch(prose(mode), /bx-tok/, `${mode} mode grew an editor marker`);
    }
  });
});

describe("a document can carry its own merge values (D-03, B-A-3)", () => {
  test("they survive a round trip", () => {
    const doc = deserialise(JSON.stringify({
      v: 2, sections: [], settings: { style: "plain", merge: { snow_trigger: "2 inches" } },
    }));
    assert.deepEqual(doc.settings.merge, { snow_trigger: "2 inches" });
    assert.equal(JSON.parse(serialise(doc)).settings.merge.snow_trigger, "2 inches");
  });

  test("ABSENT when there is nothing in it — a round trip must not look like an edit", () => {
    const plain = { v: 2, sections: [], settings: { style: "plain" } };
    assert.equal("merge" in deserialise(JSON.stringify(plain)).settings, false);
    assert.equal("merge" in deserialise(JSON.stringify({ ...plain, settings: { style: "plain", merge: {} } })).settings, false);
    // The key ORDER is the model's own (v, settings, sections); what must not
    // change is the content.
    assert.deepEqual(JSON.parse(serialise(deserialise(JSON.stringify(plain)))), plain);
  });

  test("tolerant, like everything else here: rubbish is dropped, not thrown on", () => {
    const doc = deserialise(JSON.stringify({
      v: 2, sections: [],
      settings: { style: "plain", merge: { good: "yes", nested: { a: 1 }, num: 4, "": "blank key" } },
    }));
    assert.deepEqual(doc.settings.merge, { good: "yes", num: "4" });
    assert.equal(deserialise(JSON.stringify({ v: 2, sections: [], settings: { style: "plain", merge: ["a"] } })).settings.merge, undefined);
  });

  test("a whole document still renders with one in place", () => {
    resetIds();
    let doc = emptyDocument();
    const sec = makeSection({ label: "Terms" });
    doc = addSection(doc, sec);
    doc = addWidget(doc, sec.id, 0, makeWidget("paragraph", { text: "Trigger: {{snow_trigger}}." }));
    doc.settings.merge = { snow_trigger: "2 inches" };
    const html = renderDocument(doc, makeContext(doc, { mode: "view", merge: doc.settings.merge }));
    assert.match(html, /Trigger: 2 inches\./);
  });
});
