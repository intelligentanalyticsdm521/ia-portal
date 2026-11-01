// test/design-parity.test.mjs — the Design Studio parity build (spec
// DESIGN_STUDIO_PARITY_SPEC_2026-11-01, build list P1 items 1-18): delete,
// duplicate, copy, paste style and the keys; the widget list; width and
// alignment; specificity; icons; hover; colors; typography; spacing;
// responsive; inline editing; image, divider, spacer; choices; documents.
//
// Unit tests of the edit operations, the compilers and the pure UI tables.
// They are not a walk: nothing here clicks the builder.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeSite } from "../src/design/schema.ts";
import * as ops from "../src/design/editOps.ts";
import { compilePage } from "../src/design/compile.ts";
import { keyAction, isTyping } from "../src/design/ui/keys.ts";
import { menuItems } from "../src/design/ui/EditorMenus.tsx";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const W = (id, type = "heading", extra = {}) => ({ id, type, content: type === "heading" ? { text: id } : {}, ...extra });
const BOX = (id, children = []) => ({ id, type: "group", content: {}, options: { direction: "column" }, children });
function site(sections, mode = "website") {
  return normalizeSite({
    schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections }],
  });
}
const allIds = (s) => JSON.stringify(s).match(/"id":"[^"]+"/g);

describe("item 1: delete, duplicate, copy, paste, paste style, reset style, keys, menu", () => {
  const base = () => site([
    { id: "s1", columns: [{ id: "s1-c1", widgets: [W("a"), { id: "btn", type: "button", content: { label: "Go" }, options: { variant: "outline", size: "l" }, style: { base: { color: "#ff0000", padding: { top: 4 } }, cssId: "keep-me" } }] }, { id: "s1-c2", widgets: [] }] },
    { id: "s2", columns: [{ id: "s2-c1", widgets: [BOX("box1", [W("e"), BOX("box2", [W("f")])]), { id: "btn2", type: "button", content: { label: "Two" } }] }] },
  ]);

  test("delete takes the widget away and says what it was; the site before is kept for Undo", () => {
    const s = base();
    const r = ops.deleteNode(s, 0, "a");
    assert.equal(r.what, "heading");
    assert.equal(ops.findInSite(r.site, 0, "a"), null);
    assert.ok(ops.findInSite(s, 0, "a"), "the old value is untouched (undo puts it back)");
  });

  test("deleting a Container takes everything inside it; Undo (the old value) has them all", () => {
    const s = base();
    const r = ops.deleteNode(s, 0, "box1");
    for (const id of ["box1", "e", "box2", "f"]) assert.equal(ops.findInSite(r.site, 0, id), null, id);
    for (const id of ["box1", "e", "box2", "f"]) assert.ok(ops.findInSite(s, 0, id), id);
  });

  test("a section's last column is never deleted (guard): nothing changes and nothing is reported", () => {
    const s = site([{ id: "s1", columns: [{ id: "s1-c1", widgets: [W("a")] }] }]);
    const r = ops.deleteNode(s, 0, "s1-c1");
    assert.equal(r.site, s);
    assert.equal(r.what, "");
    const two = ops.deleteNode(base(), 0, "s1-c2");
    assert.equal(two.what, "column");
  });

  test("copy and paste: a deep copy with fresh ids, after the selected widget", () => {
    const s = base();
    const clip = ops.copyNode(s, 0, "box1");
    const r = ops.pasteNode(s, 0, clip, "btn2");
    const list = ops.findInSite(r.site, 0, r.id);
    assert.equal(list.widget.type, "group");
    assert.equal(list.widget.children.length, 2);
    const ids = allIds(r.site);
    assert.equal(new Set(ids).size, ids.length, "no id is used twice");
    const col = r.site.pages[0].sections[1].columns[0].widgets.map((w) => w.id);
    assert.deepEqual(col.slice(0, 2), ["box1", "btn2"]);
    assert.equal(col[2], r.id);
  });

  test("paste of a section lands after the selected section; a column alone is not copied", () => {
    const s = base();
    const r = ops.pasteNode(s, 0, ops.copyNode(s, 0, "s1"), "a");
    assert.deepEqual(r.site.pages[0].sections.map((x) => x.id).slice(0, 1), ["s1"]);
    assert.equal(r.site.pages[0].sections[1].id, r.id);
    assert.equal(ops.copyNode(s, 0, "s1-c1"), null);
  });

  test("paste style copies the look only: words stay, CSS id stays, same-type options follow", () => {
    const s = base();
    const clip = ops.copyNode(s, 0, "btn");
    const out = ops.pasteStyle(s, 0, clip, "btn2");
    const w = ops.findInSite(out, 0, "btn2").widget;
    assert.equal(w.content.label, "Two");
    assert.deepEqual(w.style.base, { color: "#ff0000", padding: { top: 4 } });
    assert.equal(w.style.cssId, undefined, "the source's CSS id is not copied (ids are unique)");
    assert.deepEqual(w.options, { variant: "outline", size: "l" });
    // Onto a heading: the look, never a button's options.
    const h = ops.findInSite(ops.pasteStyle(s, 0, clip, "a"), 0, "a").widget;
    assert.equal(h.options, undefined);
    assert.equal(h.content.text, "a");
  });

  test("reset style: back to the theme's look; the Advanced tab's CSS id stays", () => {
    const out = ops.resetStyle(base(), 0, "btn");
    const w = ops.findInSite(out, 0, "btn").widget;
    assert.deepEqual(w.style, { cssId: "keep-me" });
    assert.equal(w.content.label, "Go");
  });

  test("keys: Delete deletes, but never while typing in a box or on the page", () => {
    assert.equal(keyAction({ key: "Delete", target: { tagName: "DIV" } }), "delete");
    assert.equal(keyAction({ key: "Backspace", target: { tagName: "BODY" } }), "delete");
    assert.equal(keyAction({ key: "Backspace", target: { tagName: "INPUT", type: "text" } }), null);
    assert.equal(keyAction({ key: "Delete", target: { tagName: "TEXTAREA" } }), null);
    assert.equal(keyAction({ key: "Backspace", target: { tagName: "H2", isContentEditable: true } }), null);
    assert.equal(keyAction({ key: "Delete", target: { tagName: "INPUT", type: "checkbox" } }), "delete");
    assert.equal(isTyping({ tagName: "SELECT" }), true);
  });

  test("keys: Ctrl+D, Ctrl+C, Ctrl+V, Ctrl+Shift+V, Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, Ctrl+S, Esc, arrows", () => {
    const t = { tagName: "DIV" };
    assert.equal(keyAction({ key: "d", ctrlKey: true, target: t }), "duplicate");
    assert.equal(keyAction({ key: "c", ctrlKey: true, target: t }), "copy");
    assert.equal(keyAction({ key: "v", ctrlKey: true, target: t }), "paste");
    assert.equal(keyAction({ key: "V", ctrlKey: true, shiftKey: true, target: t }), "paste-style");
    assert.equal(keyAction({ key: "z", metaKey: true, target: t }), "undo");
    assert.equal(keyAction({ key: "Z", ctrlKey: true, shiftKey: true, target: t }), "redo");
    assert.equal(keyAction({ key: "y", ctrlKey: true, target: t }), "redo");
    assert.equal(keyAction({ key: "s", ctrlKey: true, target: t }), "save");
    assert.equal(keyAction({ key: "Escape", target: t }), "escape");
    assert.equal(keyAction({ key: "ArrowLeft", target: t }), "nudge-left");
    assert.equal(keyAction({ key: "c", ctrlKey: true, target: { tagName: "INPUT" } }), null, "copying words in a box is the box's");
  });

  test("the right-click menu lists Edit, Duplicate, Copy, Paste, Paste style, Reset style, Delete", () => {
    const items = menuItems({ kind: "widget", canPaste: false, canPasteStyle: false, canSaveTemplate: false, canStructure: false }).map((i) => i.label);
    assert.deepEqual(items, ["Edit", "Duplicate", "Copy", "Paste", "Paste style", "Reset style", "Delete"]);
    const sec = menuItems({ kind: "section", canPaste: true, canPasteStyle: true, canSaveTemplate: true, canStructure: true }).map((i) => i.label);
    assert.ok(sec.includes("Save as template") && sec.includes("Structure"));
    assert.ok(!menuItems({ kind: "column", canPaste: true, canPasteStyle: true, canSaveTemplate: false, canStructure: false }).some((i) => i.action === "duplicate"));
  });

  test("the widget handle is a toolbar: Edit, Duplicate, Delete; the column handle deletes; the page says Drop widgets here", () => {
    const src = read("src/design/ui/CanvasChrome.ts");
    for (const act of ["wgrab", "wdup", "wdel", "cdel"]) assert.match(src, new RegExp(`data-ds-act="${act}"`), act);
    assert.match(src, /content:"Drop widgets here"/);
    assert.match(src, /Add your first section/);
    assert.match(src, /addEventListener\("contextmenu"/);
    assert.match(src, /addEventListener\("keydown"/);
  });

  test("the panel header always shows Delete and Duplicate; the canvas modes get the keys and the menu", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /data-testid="ds-panel-delete"/);
    assert.match(src, /data-testid="ds-panel-duplicate"/);
    assert.match(src, /onKey=\{\(e\) => actionsRef\.current\?\.key\(e\)\} onContext=/);
    assert.match(src, /Deleted \$\{r\.what\}\./);
  });

  test("the Canvas Chrome never reaches the published page", () => {
    const s = base();
    const html = compilePage(s.pages[0], { site: s }).html;
    assert.doesNotMatch(html, /Drop widgets here|data-ds-act/);
  });
});
