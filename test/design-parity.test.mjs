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
import { compilePage, stripAnnotations } from "../src/design/compile.ts";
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

import { panelGroups, panelLock, matchesSearch, panelGroupOf, DESIGN_WIDGET_TIERS, BUILDER_FEATURE, PANEL_GROUP_ORDER } from "../src/design/panel.ts";
import { MODES, widgetsForMode } from "../src/design/modes.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";

describe("item 2: the left panel is widgets only, searchable, locked by plan", () => {
  test("every mode's panel holds only widget tiles: no Add section, no templates, no help paragraph", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    const aside = src.slice(src.indexOf('aria-label="Widgets"'), src.indexOf("{/* ── Canvas ── */}"));
    assert.doesNotMatch(aside, /Add a section|Add template|1 column|Grid of 3|Drag a widget onto the page|Coming in a later phase/);
    assert.match(aside, /<WidgetPanel /);
    assert.match(read("src/design/ui/WidgetPanel.tsx"), /Search widgets/);
  });

  test("groups in one order, Container first in Basic; every mode's widgets have a group", () => {
    for (const mode of Object.keys(MODES)) {
      const groups = panelGroups(widgetsForMode(mode));
      for (const g of groups) assert.ok(PANEL_GROUP_ORDER.includes(g.group), `${mode}: ${g.group}`);
      const order = groups.map((g) => PANEL_GROUP_ORDER.indexOf(g.group));
      assert.deepEqual(order, [...order].sort((a, b) => a - b), mode);
    }
    const web = panelGroups(widgetsForMode("website"));
    assert.equal(web[0].group, "Basic");
    assert.equal(web[0].tiles[0].type, "group");
    assert.ok(!web.some((g) => g.group === "Layout" || g.group === "Media"), "no one-tile Layout group, no Media group");
    assert.equal(panelGroupOf(WIDGETS.video), "Basic");
    assert.equal(panelGroupOf(WIDGETS.form), "Site");
  });

  test("search: typing form finds Form; words in any order; nothing found says so", () => {
    const hits = panelGroups(widgetsForMode("website"), "form").flatMap((g) => g.tiles.map((t) => t.type));
    assert.ok(hits.includes("form"));
    assert.ok(!hits.includes("heading"));
    assert.ok(matchesSearch(WIDGETS["icon-box"], "box icon"));
    assert.equal(panelGroups(widgetsForMode("website"), "zzzz").length, 0);
  });

  test("locks: silence locks nothing; a decided refusal locks only higher-plan widgets and names the plan", () => {
    for (const mode of Object.keys(MODES)) for (const d of widgetsForMode(mode)) assert.equal(panelLock(d, mode, null), null, `${mode} ${d.type} offered while the server says nothing`);
    assert.equal(panelLock(WIDGETS.form, "website", { allowed: true }), null);
    const lock = panelLock(WIDGETS.form, "website", { allowed: false });
    assert.equal(lock.reason, "plan");
    assert.equal(lock.sentence, "Not on your plan. It comes with ARION Standard and above.");
    assert.equal(panelLock(WIDGETS.heading, "website", { allowed: false }), null, "a free widget is never locked");
    assert.match(panelLock(WIDGETS.cta, "email", { allowed: false }).sentence, /SPARK/);
    assert.match(panelLock(WIDGETS.form, "website", { allowed: false, needs: "ARION Pro" }).sentence, /ARION Pro/);
  });

  test("the split is ONE config map, marked as a proposal for Brandon; no client screen names a vendor", () => {
    const src = read("src/design/panel.ts");
    assert.match(src, /proposal, Brandon decides/);
    assert.equal(Object.keys(BUILDER_FEATURE).length, Object.keys(MODES).length);
    for (const t of Object.keys(DESIGN_WIDGET_TIERS)) assert.ok(WIDGETS[t], t);
    for (const f of ["src/design/ui/WidgetPanel.tsx", "src/design/ui/EditorMenus.tsx"]) assert.doesNotMatch(read(f), /Elementor|Wix|Canva\b/);
  });
});

describe("item 3: sections are added on the page only", () => {
  test("the canvas keeps + Add section and Add template; the template gallery draws a picture of each section", () => {
    const chrome = read("src/design/ui/CanvasChrome.ts");
    assert.match(chrome, /data-ds-act="pick"/);
    assert.match(chrome, /data-ds-act="template"/);
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /function SectionThumb/);
    assert.match(src, /preview=\{\(tsite, sec\) =>/);
    assert.doesNotMatch(src, /data-ds-drawer-templates/, "the phone drawer no longer holds Add template");
  });

  test("dropping a tile on an empty page makes a section and puts the widget in it", () => {
    const s = site([]);
    const r = ops.addSectionAt(s, 0, [1], 0);
    const w = ops.insertWidgetAt(r.site, 0, "heading", { ownerId: `${r.id}-c1`, index: 0 });
    assert.equal(w.site.pages[0].sections[0].columns[0].widgets[0].type, "heading");
  });
});

describe("item 4: Layout explained, the right panel's structure, page settings", () => {
  test("Container: its name, its words, and the widget's own options group carries the widget's name", () => {
    assert.equal(WIDGETS.group.label, "Container");
    assert.match(WIDGETS.group.hint, /A box that holds other widgets/);
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /title=\{sec \|\| \(w\.type === "group" \? "Container layout" : def\.label\)\}/);
    assert.match(src, /function Breadcrumb/);
    assert.doesNotMatch(src, />Its section</);
  });

  test("page settings fields reach the published page: slug, share picture, hide from search, canonical, background, content width", () => {
    const s = site([{ id: "s1", columns: [{ id: "s1-c1", widgets: [W("a")] }] }]);
    const doc = { ...s.pages[0], meta: { slug: "about-us", image: "https://x.test/share.jpg", noindex: true, canonical: "https://x.test/about-us/" }, background: "#fafafa", contentWidth: 1000 };
    const html = compilePage(doc).html;
    assert.match(html, /<meta property="og:image" content="https:\/\/x\.test\/share\.jpg">/);
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.match(html, /<link rel="canonical" href="https:\/\/x\.test\/about-us\/">/);
    assert.match(html, /body\{background:#fafafa\}/);
    assert.match(html, /--ds-content:1000px/);
    const site2 = { ...s, pages: [s.pages[0], doc] };
    assert.equal(ops.findInSite(site2, 1, "a") !== null, true);
    assert.match(read("src/design/compile.ts"), /pagePathOf/);
  });

  test("no page background, no new bytes (determinism for older designs)", () => {
    const s = site([{ id: "s1", columns: [{ id: "s1-c1", widgets: [W("a")] }] }]);
    assert.doesNotMatch(compilePage(s.pages[0]).html, /body\{background:/);
  });
});

import { rules, specificity, cmp, subject } from "./helpers/cssSpecificity.mjs";
import { blankWidget } from "../src/design/widgets/types.ts";
import { normalizeDoc } from "../src/design/schema.ts";
import { declarations } from "../src/design/tokens.ts";

const one = (w, mode = "website") => normalizeDoc({ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: Array.isArray(w) ? w : [w] }] }] });
const cssOf = (p) => p.criticalCss + p.css;

describe("item 5: Width, Align self, Alignment, Max width (the full-width button)", () => {
  test("a new Button in a column is as wide as its words", () => {
    const p = compilePage(one({ id: "b", type: "button", content: { label: "Go" } }));
    assert.match(cssOf(p), /:where\(\.ds-col,\.ds-box\)>\.ds-btn\{width:fit-content;max-width:100%\}/);
  });

  test("Width: Full width, Inline, Custom with px, % or vw", () => {
    assert.deepEqual(declarations({ widthMode: "full" }), ["width:100%", "max-width:100%"]);
    assert.deepEqual(declarations({ widthMode: "inline" }), ["width:fit-content"]);
    assert.deepEqual(declarations({ widthMode: "custom", width: 300, widthUnit: "px" }), ["width:300px", "max-width:100%"]);
    assert.deepEqual(declarations({ widthMode: "custom", width: 50, widthUnit: "%" }), ["width:50%", "max-width:100%"]);
    assert.deepEqual(declarations({ widthMode: "custom", width: 40, widthUnit: "vw" }), ["width:40vw", "max-width:100%"]);
  });

  test("Align self Center centers the box; Justified (stretch) fills the column", () => {
    assert.deepEqual(declarations({ alignSelf: "center" }), ["align-self:center", "justify-self:center"]);
    assert.deepEqual(declarations({ alignSelf: "stretch" }), ["align-self:stretch", "justify-self:stretch", "width:auto"]);
    const p = compilePage(one({ id: "b", type: "button", content: { label: "Go" }, style: { base: { alignSelf: "center" } } }));
    assert.match(cssOf(p), /\.d-b\{align-self:center;justify-self:center\}/);
  });

  test("tablet and phone get their own width (media queries)", () => {
    const p = compilePage(one({ id: "b", type: "button", content: { label: "Go" }, style: { phone: { widthMode: "full" }, tablet: { alignSelf: "end" } } }));
    assert.match(cssOf(p), /@media \(max-width:767px\)\{\.d-b\{width:100%;max-width:100%\}\}/);
    assert.match(cssOf(p), /@media \(max-width:1024px\)\{\.d-b\{align-self:flex-end;justify-self:end\}\}/);
  });

  test("max width: a new one with a unit does not force the box to the center; an older one keeps its bytes", () => {
    assert.deepEqual(declarations({ maxWidth: 400, maxWidthUnit: "px" }), ["max-width:400px"]);
    assert.deepEqual(declarations({ maxWidth: 60, maxWidthUnit: "%", alignSelf: "start" }), ["align-self:flex-start", "justify-self:start", "max-width:60%"]);
    assert.deepEqual(declarations({ maxWidth: 400 }), ["max-width:400px", "margin-left:auto", "margin-right:auto"], "older designs compile byte for byte");
    assert.deepEqual(declarations({ width: 120 }), ["width:120px", "max-width:100%"], "an older px width keeps its bytes");
  });

  test("Style > Alignment on a button, picture or icon moves the box (align-self); on words it is text-align, with Justified", () => {
    const src = read("src/design/ui/StyleControls.tsx");
    assert.match(src, /export const BOX_ALIGN = new Set\(\["button", "image", "icon", "rating", "social-icons"/);
    assert.match(src, /\["stretch", "Justified"\]/);
    assert.match(src, /\["justify", "Justified"\]/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /<LayoutFields /);
  });
});

describe("item 7: the widget's own Style rule always wins over its type CSS (guard)", () => {
  // Every CSS property the Style and Advanced tabs write.
  const STYLE = /^(color|background|background-color|background-image|font|font-family|font-size|font-weight|line-height|letter-spacing|text-transform|text-align|padding(-\w+)?|margin(-\w+)?|border(-[\w-]+)?|box-shadow|max-width|min-height|gap|font-style|text-decoration|width|z-index|align-self|justify-self|opacity|filter|text-shadow|word-spacing|transform)$/;

  /** For every widget type: [type, selector, specificity, props] of each type rule that out-weighs `.d-ID` on the widget's own box. */
  function offenders() {
    const defs = Object.values(WIDGETS);
    const widgets = defs.map((d, i) => ({ ...blankWidget(d, `w${i}`), style: { base: { color: "#000" } } }));
    const html = compilePage(one(widgets)).html;
    const out = [];
    for (const [i, d] of defs.entries()) {
      const m = new RegExp(`class="([^"]*\\bd-w${i}\\b[^"]*)"`).exec(html);
      if (!m) continue; // rootless (Menu anchor) or drawn by another builder (proposal part)
      const main = m[1].split(/\s+/)[0];
      const own = new RegExp(`\\.${main}(?![\\w-])`);
      for (const r of rules(d.css)) {
        if (/:(hover|focus|focus-visible|active|checked|target)|::/.test(r.selector)) continue;
        if (!own.test(subject(r.selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, (x) => x.replace(/[\s>]/g, ""))))) continue;
        const sp = specificity(r.selector);
        if (cmp(sp, [0, 1, 0]) <= 0) continue;
        const hits = r.decls.filter((p) => STYLE.test(p));
        if (hits.length) out.push(`${d.type}: ${r.selector} (${sp.join(",")}) ${hits.join(" ")}`);
      }
    }
    return out;
  }

  test("no Look, Size, Level or Kind class out-weighs the Style tab (button outline/ghost/small/large, h1-h6, framed icon, alert kinds)", () => {
    assert.deepEqual(offenders(), []);
  });

  test("the guard sees an offender when one is planted (mutation check of the guard itself)", () => {
    const real = WIDGETS.button.css;
    try {
      WIDGETS.button.css = real + ".ds-btn.ds-planted{color:red}";
      assert.ok(offenders().some((x) => x.includes(".ds-btn.ds-planted")));
    } finally { WIDGETS.button.css = real; }
  });

  test("specificity reader: :where scores zero, :is takes its argument", () => {
    assert.deepEqual(specificity(".ds-btn:where(.ds-outline)"), [0, 1, 0]);
    assert.deepEqual(specificity("h2.ds-h"), [0, 1, 1]);
    assert.deepEqual(specificity(":is(#a,.b) p"), [1, 0, 1]);
  });

  test("Outline with a Style background shows it; Small with Style padding shows it; H2 with a Style size shows it (the rule order)", () => {
    const p = compilePage(one([
      { id: "o", type: "button", content: { label: "A" }, options: { variant: "outline" }, style: { base: { background: "#123456" } } },
      { id: "sm", type: "button", content: { label: "B" }, options: { size: "s" }, style: { base: { padding: { top: 20 } } } },
      { id: "h", type: "heading", content: { text: "T" }, options: { level: "h2" }, style: { base: { fontSize: 50 } } },
    ]));
    const css = cssOf(p);
    // Same weight, later in the file: the widget's own rule wins.
    assert.ok(css.indexOf(".ds-btn:where(.ds-outline)") < css.indexOf(".d-o{"));
    assert.ok(css.indexOf(".ds-h:where(h2)") < css.indexOf(".d-h{font-size:50px"));
    assert.match(css, /\.d-sm\{padding-top:20px\}/);
  });

  test("documents: the heading color rule weighs one class, so a heading's own color wins there too", () => {
    assert.match(read("src/design/compile.ts"), /:where\(main\) \.ds-h\{color:var\(--ds-action\)\}/);
  });
});

import { svgIcon, sanitizeSvg, hasIcon } from "../src/design/icons.ts";
import { ICON_LIBRARY, ICON_CATEGORIES } from "../src/design/iconLibrary.ts";
import { hoverCss } from "../src/design/tokens.ts";
import { FONT_CHOICES, webFontsUsed, emailFontFor } from "../src/design/fonts.ts";
import { withAlpha, splitColor, parseSide } from "../src/design/ui/StyleControls.tsx";
import { editTargetFor, editedValue } from "../src/design/ui/inlineEdit.ts";
import { canvasSlotValue } from "../src/design/ui/CanvasParts.tsx";
import { toLocalInput, fromLocalInput, videoCheck } from "../src/design/ui/SlotEditors.tsx";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { compileCanvas } from "../src/design/canvas.ts";

const htmlCss = (w, mode = "website") => { const p = compilePage(one(w, mode)); return { html: p.html, css: cssOf(p) }; };

describe("item 6: Button parity", () => {
  test("icon before or after the words, its spacing and size; XS and XL sizes", () => {
    const b = (options) => htmlCss({ id: "b", type: "button", content: { label: "Call", icon: "phone" }, options });
    assert.match(b({ iconPosition: "before" }).html, /<a class="ds-btn[^"]*"[^>]*><svg class="ds-ic" width="18"[^>]*>.*<\/svg>Call<\/a>/);
    assert.match(b({}).html, /Call<svg class="ds-ic"/);
    assert.match(b({ iconGap: 20 }).css, /\.d-b\{gap:20px\}/);
    assert.match(b({ iconSize: 30 }).html, /width="30" height="30"/);
    assert.match(b({ size: "xl" }).html, /class="ds-btn ds-xl/);
    assert.match(b({ size: "xs" }).css, /\.ds-btn:where\(\.ds-xs\)\{font-size:\.75rem/);
  });

  test("an older button (no icon options) draws exactly as before", () => {
    const { html, css } = htmlCss({ id: "b", type: "button", content: { label: "Go", icon: "arrow-right" } });
    assert.match(html, /Go<svg class="ds-ic" width="18" height="18"/);
    assert.doesNotMatch(css, /\.d-b\{gap/);
  });

  test("links: nofollow, new tab, both", () => {
    const { html } = htmlCss({ id: "b", type: "button", content: { label: "Go", link: { href: "https://x.test", newTab: true, nofollow: true } } });
    assert.match(html, /target="_blank" rel="noopener nofollow"/);
    assert.match(htmlCss({ id: "b", type: "button", content: { label: "Go", link: { href: "/a/" } } }).html, /href="\/a\/">/);
  });

  test("Button group: Look picked per button, an icon per button, alignment, gap, stack on a phone", () => {
    assert.equal(WIDGETS.buttons.slots.items.item.variant.type, "choice");
    const { html, css } = htmlCss({ id: "g", type: "buttons", content: { items: [{ label: "A", variant: "outline", icon: "check" }, { label: "B" }] }, options: { align: "center", gap: 24, stackPhone: true } });
    assert.match(html, /class="ds-btns ds-stack d-g"/);
    assert.match(html, /class="ds-btn ds-outline"[^>]*>A<svg/);
    assert.match(css, /\.d-g\{justify-content:center;gap:24px\}/);
  });
});

describe("item 8: the Icon library and icon parity", () => {
  test("the library has 300 or more icons in categories; search finds phone icons", () => {
    assert.ok(Object.keys(ICON_LIBRARY).length >= 300, String(Object.keys(ICON_LIBRARY).length));
    assert.ok(Object.keys(ICON_CATEGORIES).length >= 10);
    assert.ok(Object.keys(ICON_LIBRARY).filter((n) => n.includes("phone")).length >= 3);
    for (const list of Object.values(ICON_CATEGORIES)) for (const n of list) assert.ok(ICON_LIBRARY[n], n);
  });

  test("an uploaded SVG is cleaned: no script, no event handler, no outside link; colors follow the Style tab", () => {
    const r = sanitizeSvg('<svg viewBox="0 0 10 10" onload="x()"><script>alert(1)</script><path d="M1 1L9 9" fill="#f00" onclick="y()"/><a href="http://e"><circle r="2"/></a><use href="http://x#y"/><foreignObject><div>x</div></foreignObject></svg>');
    assert.equal(r.viewBox, "0 0 10 10");
    assert.doesNotMatch(r.svg, /script|onload|onclick|http|foreignObject|<a\b|<use/);
    assert.match(r.svg, /fill="currentColor"/);
  });

  test("a library or uploaded icon draws from the design itself; the page carries only the icons used", () => {
    const icon = { name: "truck", svg: ICON_LIBRARY.truck, viewBox: "0 0 24 24", paint: "stroke" };
    assert.ok(hasIcon(icon) && hasIcon("star") && !hasIcon("") && !hasIcon(null));
    const { html } = htmlCss({ id: "i", type: "icon", content: { icon } });
    assert.ok(html.includes(ICON_LIBRARY.truck.slice(0, 40)));
    assert.ok(!html.includes(ICON_LIBRARY.phone.slice(0, 40)), "no other library icon is on the page");
    assert.match(svgIcon({ name: "u", svg: "<script>x</script><path d='M0 0'/>", paint: "fill" }, 10), /fill="currentColor" stroke="none"/);
    assert.doesNotMatch(svgIcon({ name: "u", svg: "<script>x</script><path d='M0 0'/>" }, 10), /script/);
  });

  test("Icon: Stacked paints the shape, Framed draws an outline, Square, Rotate; In a circle (older designs) is Stacked", () => {
    assert.match(htmlCss({ id: "i", type: "icon", content: { icon: "star" }, options: { view: "stacked", shape: "square" } }).html, /class="ds-icon ds-framed ds-sq/);
    assert.match(htmlCss({ id: "i", type: "icon", content: { icon: "star" }, options: { view: "framed" } }).html, /class="ds-icon ds-ring/);
    assert.match(htmlCss({ id: "i", type: "icon", content: { icon: "star" }, options: { framed: true } }).html, /class="ds-icon ds-framed/);
    const r = htmlCss({ id: "i", type: "icon", content: { icon: "star" }, options: { rotate: 45 } });
    assert.match(r.css, /--ds-rot:45deg/);
    assert.match(r.html, /style="transform:rotate\(var\(--ds-rot\)\)"/);
  });

  test("icon sizes: Icon list and Icon box take their own size", () => {
    assert.match(htmlCss({ id: "l", type: "icon-list", content: { items: [{ text: "A", icon: "check" }] }, options: { iconSize: 26 } }).html, /width="26"/);
    assert.match(htmlCss({ id: "x", type: "icon-box", content: { icon: "star", title: "T" }, options: { iconSize: 60 } }).html, /width="60"/);
  });

  test("the picker replaces the plain list of names; the canvas draws a library icon too", () => {
    assert.match(read("src/design/ui/SlotEditors.tsx"), /<IconPicker /);
    assert.match(read("src/design/ui/IconPicker.tsx"), /Upload SVG/);
    assert.match(read("src/design/ui/IconPicker.tsx"), /import\("\.\.\/iconLibrary"\)/, "the library loads only when the window opens");
    assert.doesNotMatch(read("src/design/compile.ts") + read("src/design/icons.ts") + read("src/design/canvas.ts"), /iconLibrary/);
    const doc = { ...one({ id: "i", type: "icon", content: { icon: { name: "truck", svg: ICON_LIBRARY.truck, paint: "stroke" } }, frame: { x: 0, y: 0, w: 100, h: 100 } }, "designhub"), size: { width: 200, height: 200, unit: "px" } };
    assert.ok(compileCanvas(doc).svg.includes(ICON_LIBRARY.truck.slice(0, 30)));
  });
});

describe("item 9: Normal and Hover", () => {
  test("a hover color is a :hover rule inside @media (hover:hover), with a transition on the element", () => {
    const { css } = htmlCss({ id: "b", type: "button", content: { label: "Go" }, style: { hover: { color: "#ffffff", background: "#000000" }, transition: 200 } });
    assert.match(css, /\.d-b\{transition:all 200ms ease\}/);
    assert.match(css, /@media \(hover:hover\)\{\.d-b:hover\{color:#ffffff;background-color:#000000\}\}/);
  });

  test("hover animations respect reduced motion; nothing set, nothing written (older designs keep their bytes)", () => {
    const h = hoverCss(".d-x", { hoverAnimation: "grow" });
    assert.match(h.raw, /prefers-reduced-motion:no-preference\)\{\.d-x:hover\{transform:scale\(1\.08\)\}/);
    assert.match(hoverCss(".d-x", { hoverAnimation: "pulse" }).raw, /@keyframes ds-h-pulse/);
    assert.deepEqual(hoverCss(".d-x", { base: { color: "#000" } }), { base: "", raw: "" });
    assert.doesNotMatch(htmlCss({ id: "b", type: "button", content: { label: "Go" }, style: { base: { color: "#000" } } }).css, /:hover\{color|transition:all/);
  });

  test("the panel has Normal | Hover, hover colors, border, shadow, animation and its time", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /<StateTabs value=\{styleState\}/);
    assert.match(src, /const slotKey = hovering \? "hover" : styleDevice;/);
    assert.match(read("src/design/ui/StyleControls.tsx"), /\["pulse", "Pulse"\], \["push", "Push"\], \["bob", "Bob"\], \["hang", "Hang"\]/);
    const s = ops.setStyle(site([{ id: "s", columns: [{ id: "c", widgets: [{ id: "b", type: "button", content: {} }] }] }]), 0, "b", "hover", { color: "#fff" });
    assert.deepEqual(ops.findInSite(s, 0, "b").widget.style, { hover: { color: "#fff" } });
  });
});

describe("item 10: the color picker", () => {
  test("hex and transparency write a color the compiler accepts; a token stays a token", () => {
    assert.equal(withAlpha("#1A2B3C", 1), "#1a2b3c");
    assert.equal(withAlpha("#1a2b3c", 0.5), "rgba(26,43,60,0.5)");
    assert.deepEqual(splitColor("rgba(26,43,60,0.5)"), { hex: "#1a2b3c", alpha: 0.5 });
    assert.match(declarations({ color: withAlpha("#1a2b3c", 0.5) }).join(";"), /color:rgba\(26,43,60,0\.5\)/);
    assert.deepEqual(declarations({ color: "@primary" }), ["color:var(--ds-primary)"]);
  });
  test("the control: swatches from the brand and theme, recent colors, hex box, transparency, eyedropper", () => {
    const src = read("src/design/ui/StyleControls.tsx");
    for (const w of ["ds-color-hex", "ds-color-alpha", "EyeDropper", "Recent", "Your brand and theme"]) assert.ok(src.includes(w), w);
  });
});

describe("item 11: Typography", () => {
  test("a web font loads only when chosen, in one link; system fonts never load anything", () => {
    const poppins = FONT_CHOICES.find((f) => f.label === "Poppins").value;
    const p = compilePage(one({ id: "h", type: "heading", content: { text: "T" }, style: { base: { fontFamily: poppins } } }));
    assert.match(p.html, /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?family=Poppins:wght@100;200;300;400;500;600;700;800;900&amp;display=swap">/);
    assert.match(cssOf(p), /font-family:'Poppins', ?sans-serif/);
    assert.doesNotMatch(compilePage(one({ id: "h", type: "heading", content: { text: "T" }, style: { base: { fontFamily: "Georgia, 'Times New Roman', serif" } } })).html, /fonts\.googleapis/);
    assert.doesNotMatch(compilePage(one({ id: "h", type: "heading", content: { text: "T" } })).html, /fonts\.googleapis/);
    assert.deepEqual(webFontsUsed([poppins, poppins, "body"]).map((f) => f.label), ["Poppins"]);
  });
  test("size units, word spacing, lowercase, text shadow", () => {
    assert.ok(declarations({ fontSize: 2, fontSizeUnit: "rem" }).includes("font-size:2rem"));
    assert.ok(declarations({ wordSpacing: 4 }).includes("word-spacing:4px"));
    assert.ok(declarations({ textTransform: "lowercase" }).includes("text-transform:lowercase"));
    assert.ok(declarations({ textShadow: { x: 1, y: 2, blur: 3, color: "#000000" } }).includes("text-shadow:1px 2px 3px #000000"));
  });
  test("an email shows a safe font unless web fonts are on", () => {
    const pop = FONT_CHOICES.find((f) => f.label === "Playfair Display").value;
    assert.equal(emailFontFor(pop, false), "Georgia, 'Times New Roman', serif");
    assert.equal(emailFontFor(pop, true), pop);
  });
});

describe("item 12: Spacing", () => {
  test("units and auto margins; numbers alone stay px (older designs keep their bytes)", () => {
    assert.deepEqual(declarations({ padding: { top: 2, bottom: 2, unit: "em" } }), ["padding-top:2em", "padding-bottom:2em"]);
    assert.deepEqual(declarations({ margin: { left: "auto", right: "auto" } }), ["margin-right:auto", "margin-left:auto"]);
    assert.deepEqual(declarations({ margin: { top: -10 } }), ["margin-top:-10px"]);
    assert.deepEqual(declarations({ padding: { left: "auto" } }), [], "auto is for margins only");
    assert.equal(parseSide("auto", true), "auto");
    assert.equal(parseSide("auto", false), undefined);
    assert.equal(parseSide("-4", false), -4);
  });
  test("the control links the four sides and has a unit", () => {
    const src = read("src/design/ui/StyleControls.tsx");
    assert.match(src, /for \(const key of linked \? SIDE_KEYS : \[k\]\)/);
    assert.match(src, /\["px", "%", "em", "rem", "vw"\]\.map/);
  });
});

describe("item 13: Responsive", () => {
  test("a Container's phone direction changes only the phone media query", () => {
    const { css } = htmlCss({ id: "box", type: "group", content: {}, options: { direction: "row", "direction@phone": "column" }, children: [{ id: "a", type: "heading", content: { text: "A" } }] });
    assert.match(css, /@media \(max-width:767px\)\{[^}]*\.d-box\{display:flex;flex-direction:column\}/);
    assert.doesNotMatch(css.split("@media (max-width:767px)")[0], /\.d-box\{display:flex;flex-direction:column\}/);
  });
  test("Spacer: px or vh, and its own tablet height", () => {
    const { css } = htmlCss({ id: "sp", type: "spacer", content: {}, options: { height: 20, unit: "vh", "height@tablet": 10 } });
    assert.match(css, /\.d-sp\{height:20vh\}/);
    assert.match(css, /@media \(max-width:1024px\)\{\.d-sp\{height:10vh\}\}/);
  });
  test("the device switch is pinned, shows what changed on smaller screens, and each can be reset", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /position: "sticky", top: 0/);
    assert.match(src, /<DeviceOverrides style=\{nodeStyle\}/);
    assert.match(src, /key@|`\$\{k\}@\$\{dev\}`/);
    assert.match(read("src/design/ui/StyleControls.tsx"), /Changed for smaller screens/);
  });
});

describe("item 14: typing on the page", () => {
  test("which words a double-click edits", () => {
    assert.deepEqual(editTargetFor("heading", [{ tag: "h2" }]), { selector: "", slot: "text", rich: false });
    assert.equal(editTargetFor("text", [{ tag: "p" }]).rich, true);
    assert.equal(editTargetFor("counter", [{ tag: "span" }]).slot, "label");
    assert.equal(editTargetFor("counter", [{ tag: "b" }]).slot, "value");
    assert.equal(editTargetFor("icon-list", [{ tag: "span" }, { tag: "li" }]).listItem.field, "text");
    assert.equal(editTargetFor("image", [{ tag: "img" }]), null);
  });
  test("the typed words become the slot: plain words, rich text cleaned, one list line", () => {
    const w = { id: "l", type: "icon-list", content: { items: [{ text: "A" }, { text: "B" }] } };
    assert.deepEqual(editedValue(w, editTargetFor("icon-list", [{ tag: "li" }]), { textContent: "  New  words ", innerHTML: "" }, 1), [{ text: "A" }, { text: "New words" }]);
    assert.equal(editedValue({ content: {} }, editTargetFor("text", []), { textContent: "", innerHTML: "<div>Hi <b>there</b></div>" }), "<p>Hi <strong>there</strong></p>");
    assert.deepEqual(canvasSlotValue("text", "One\nTwo <3"), { slot: "body", value: "<p>One</p><p>Two &lt;3</p>" });
    assert.deepEqual(canvasSlotValue("button", " Go  now "), { slot: "label", value: "Go now" });
  });
  test("the canvas layer hands a double-click to the builder; Esc and Enter end it", () => {
    assert.match(read("src/design/ui/CanvasChrome.ts"), /addEventListener\("dblclick"/);
    const src = read("src/design/ui/inlineEdit.ts");
    assert.match(src, /e\.key === "Escape"\) \{ e\.preventDefault\(\); finish\(false\)/);
    assert.match(src, /\["B", "bold"\], \["I", "italic"\], \["Link", "createLink"\]/);
  });
});

describe("item 15: Image parity", () => {
  test("shape (aspect ratio), fit, height, and click to see it large without a script", () => {
    const img = { src: "/a.jpg", alt: "A", width: 800, height: 600 };
    const r = htmlCss({ id: "im", type: "image", content: { image: img }, options: { ratio: "1/1", fit: "contain", height: 0, lightbox: true } });
    assert.match(r.html, /class="ds-img ds-shape d-im"/);
    assert.match(r.css, /\.d-im\{--ds-ratio:1\/1;--ds-fit:contain\}/);
    assert.match(r.html, /<a href="#lb-im" aria-label="See the picture large">/);
    assert.match(r.html, /<div class="ds-lb" id="lb-im" role="dialog"/);
    assert.match(r.css, /\.ds-img \.ds-lb:target\{display:grid\}/);
    assert.equal(compilePage(one({ id: "im", type: "image", content: { image: img }, options: { lightbox: true } })).js, "", "no script");
  });
  test("an older Fill the box picture keeps its 16:10 look", () => {
    assert.match(htmlCss({ id: "im", type: "image", content: { image: { src: "/a.jpg", alt: "" } }, options: { fit: "cover" } }).html, /class="ds-img ds-cover/);
  });
  test("filters and opacity", () => {
    assert.ok(declarations({ opacity: 0.5, filter: { blur: 2, grayscale: 100 } }).join(";").includes("opacity:0.5;filter:blur(2px) grayscale(100%)"));
  });
});

describe("item 16: Divider and Spacer", () => {
  test("line style, color that works, width, alignment, gap", () => {
    const r = htmlCss({ id: "d", type: "divider", content: {}, options: { lineStyle: "dashed", lineColor: "#ff0000", width: 50, align: "start", gap: 30 } });
    assert.match(r.css, /\.d-d\{border-top-style:dashed;border-top-color:#ff0000;width:50%;margin-left:0;margin-right:auto;margin-top:30px;margin-bottom:30px\}/);
    assert.match(htmlCss({ id: "d", type: "divider", content: {}, style: { base: { color: "#00ff00" } } }).css, /border-top-color:currentColor/, "the Style tab's color paints the line");
  });
  test("words or an icon in the middle", () => {
    const r = htmlCss({ id: "d", type: "divider", content: { text: "or" } });
    assert.match(r.html, /<div class="ds-hr ds-hrt" role="separator"><span>or<\/span><\/div>/);
  });
  test("an older divider draws as before", () => {
    const r = htmlCss({ id: "d", type: "divider", content: {}, options: { weight: 1 } });
    assert.match(r.html, /<hr class="ds-hr">/);
  });
});

describe("item 17: choices, never typed keywords", () => {
  test("Button group Look, Social network, Form kind, Shape colors, Countdown date are picked", () => {
    assert.equal(WIDGETS["social-icons"].slots.links.item.network.type, "network");
    assert.equal(WIDGETS.form.slots.fields.item.kind.type, "choice");
    assert.deepEqual(WIDGETS.form.slots.fields.item.kind.choices.map((c) => c.value).filter((v) => ["radio", "checkbox", "acceptance"].includes(v)), ["radio", "checkbox", "acceptance"]);
    assert.equal(WIDGETS.shape.options.fill.type, "color");
    assert.equal(WIDGETS.countdown.slots.until.type, "datetime");
    assert.equal(fromLocalInput(toLocalInput("2026-12-31 17:00")), "2026-12-31 17:00");
  });
  test("the form draws round buttons, check boxes, an I agree box, placeholders and half-width fields", () => {
    const { html } = htmlCss({ id: "f", type: "form", content: { fields: [
      { label: "Size", name: "size", kind: "radio", choices: "Small, Large", required: true },
      { label: "Extras", name: "extras", kind: "checkbox", choices: "A, B" },
      { label: "I agree to be called", name: "ok", kind: "acceptance", required: true },
      { label: "First", name: "first", kind: "text", placeholder: "Jane", width: "half" },
    ] } });
    assert.match(html, /<fieldset class="ds-fs"><legend>Size/);
    assert.match(html, /type="radio" name="size" value="Small" required/);
    assert.match(html, /type="checkbox" name="extras\[\]" value="B"/);
    assert.match(html, /type="checkbox" id="f-ok" name="ok" value="yes" required> I agree to be called/);
    assert.match(html, /<label for="f-first" class="ds-half">.*placeholder="Jane"/);
  });
  test("a video address is checked and shows its picture", () => {
    assert.deepEqual(videoCheck("https://youtu.be/abcdefghijk"), { ok: true, thumb: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg" });
    assert.equal(videoCheck("https://example.com/v").ok, false);
  });
});

describe("item 18: Documents fields and page furniture", () => {
  test("Insert field is offered in Documents, with the document's own fields; a Data field prints the value", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /const docFields = isPage \? \[/);
    assert.match(read("src/design/ui/SlotEditors.tsx"), /data-testid="ds-insert-field"/);
    const d = one({ id: "df", type: "data-field", content: { label: "Customer", text: "{{customer.name}}" } }, "document");
    assert.match(compilePage(d, { data: { "customer.name": "Hope Ministries" } }).html, /Hope Ministries/);
  });
  test("words at the top and bottom of every printed page, and page numbers", () => {
    const d = { ...one({ id: "h", type: "heading", content: { text: "Q" } }, "document"), print: { header: "Quote for {{customer.name}}", footer: "Acme \"Co\"", pageNumbers: true } };
    const css = compilePage(d, { data: { "customer.name": "Hope" } }).criticalCss;
    assert.match(css, /@top-center\{content:"Quote for Hope"/);
    assert.match(css, /@bottom-left\{content:"Acme \\"Co\\""/);
    assert.match(css, /@bottom-right\{content:"Page " counter\(page\) " of " counter\(pages\)/);
    assert.doesNotMatch(compilePage(one({ id: "h", type: "heading", content: { text: "Q" } }, "document")).criticalCss, /@top-center|counter\(page\)/);
  });
});

describe("the email compiler takes the new choices without breaking", () => {
  test("an email with a hovered, gradient, web-font button still compiles and keeps its button", () => {
    const d = { ...one({ id: "b", type: "button", content: { label: "Go" }, style: { hover: { color: "#fff" }, base: { fontFamily: FONT_CHOICES[10].value } } }, "email"), email: { subject: "S" } };
    const e = compileEmail(d, {});
    assert.match(e.html, /Go/);
  });
});

import { resizeFrame, rotateTo, snapFrame, alignToPage, arrangeOrder } from "../src/design/canvasTools.ts";

describe("canvas basics: resize, lock ratio, turn, snap, align to page, arrange, delete by key", () => {
  const f = { x: 100, y: 100, w: 200, h: 100 };
  test("the eight handles resize from their side; a corner with Lock ratio keeps the shape", () => {
    assert.deepEqual(resizeFrame(f, "e", 50, 0), { x: 100, y: 100, w: 250, h: 100 });
    assert.deepEqual(resizeFrame(f, "nw", 20, 10), { x: 120, y: 110, w: 180, h: 90 });
    const locked = resizeFrame(f, "se", 100, 0, true);
    assert.equal(locked.w / locked.h, 2);
    assert.deepEqual(resizeFrame(f, "w", 500, 0).w, 8, "never smaller than 8 px");
  });
  test("the round handle turns it; Shift snaps to 15 degrees", () => {
    assert.equal(rotateTo(f, 200, 0), 0);
    assert.equal(rotateTo(f, 400, 150), 90);
    assert.equal(rotateTo(f, 300, 60, true) % 15, 0);
  });
  test("moving snaps to the page middle and to other elements within 6 px, with a guide line", () => {
    const page = { width: 1080, height: 1080 };
    const s = snapFrame({ x: 437, y: 20, w: 200, h: 100 }, page, []);
    assert.equal(s.frame.x, 440);
    assert.deepEqual(s.guides.x, [540]);
    const o = snapFrame({ x: 703, y: 500, w: 50, h: 50 }, page, [{ x: 600, y: 0, w: 100, h: 100 }]);
    assert.equal(o.frame.x, 700);
    assert.deepEqual(snapFrame({ x: 300, y: 300, w: 50, h: 50 }, page, []).guides, { x: [], y: [] }, "far from everything: no snap");
  });
  test("align to page and arrange", () => {
    assert.deepEqual(alignToPage(f, { width: 1000, height: 500 }, "center"), { x: 400, y: 100, w: 200, h: 100 });
    assert.deepEqual(alignToPage(f, { width: 1000, height: 500 }, "bottom"), { x: 100, y: 400, w: 200, h: 100 });
    assert.deepEqual(arrangeOrder(["a", "b", "c"], "a", "front"), ["b", "c", "a"]);
    assert.deepEqual(arrangeOrder(["a", "b", "c"], "c", "back"), ["c", "a", "b"]);
    assert.deepEqual(arrangeOrder(["a", "b", "c"], "a", "forward"), ["b", "a", "c"]);
    const s = site([{ id: "s", columns: [{ id: "c", widgets: [{ id: "a", type: "shape", content: {}, frame: f }, { id: "b", type: "shape", content: {}, frame: f }] }] }], "designhub");
    assert.deepEqual(ops.arrangeWidget(s, 0, "a", "front").pages[0].sections[0].columns[0].widgets.map((w) => w.id), ["b", "a"]);
  });
  test("a canvas shape deletes by key and duplicates beside itself; pasting puts the copy a little off", () => {
    const s = site([{ id: "s", columns: [{ id: "c", widgets: [{ id: "a", type: "shape", content: {}, frame: f }] }] }], "designhub");
    assert.equal(keyAction({ key: "Delete", target: { tagName: "svg" } }), "delete");
    assert.equal(ops.deleteNode(s, 0, "a").what, "shape");
    const p = ops.pasteNode(s, 0, ops.copyNode(s, 0, "a"), null);
    assert.deepEqual(ops.findInSite(p.site, 0, p.id).widget.frame, { x: 120, y: 120, w: 200, h: 100 });
    assert.equal(p.site.pages[0].sections.length, 1, "the copy stays on the one canvas");
  });
  test("the stage draws eight handles and the turn handle, and the panel has Lock ratio, Align to page, Arrange and custom size", () => {
    const src = read("src/design/ui/CanvasParts.tsx");
    assert.match(src, /data-ds-handle=\{hd\}/);
    assert.match(src, /data-ds-handle="rotate"/);
    for (const id of ["ds-ratio-lock", "ds-align-page", "ds-arrange"]) assert.match(src, new RegExp(id));
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /data-testid="ds-custom-size"/);
  });
  test("controls a canvas ignores are not shown there (spacing, width, border)", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /\{!isCanvas && \(\s*<Group title="Spacing"/);
    // 18 Nov 2026: in Documents the group is "Border" (no shadow there) and a column has none (styleOffer).
    assert.match(src, /\{!isCanvas && \(offer\.hover \|\| hit\.kind !== "column"\) && \(\s*<Group title=\{offer\.shadowPreset \|\| offer\.boxShadow \? "Border and shadow" : "Border"\}/);
    // 16 Nov 2026 (Canvas parity): the canvas draws italic, underline and strike now, so Style and Line are shown there too.
    assert.match(read("src/design/ui/StyleControls.tsx"), /[^!{]<Choice label="Style" value=\{st\.fontStyle\}/);
  });
});

import { structureRows } from "../src/design/ui/StructurePanel.tsx";

describe("item 19 (P2): Structure", () => {
  const s = () => site([
    { id: "s1", label: "Hero", columns: [{ id: "s1-c1", widgets: [W("a"), BOX("box1", [W("e")])] }, { id: "s1-c2", widgets: [W("d")] }] },
    { id: "s2", columns: [{ id: "s2-c1", widgets: [W("f")] }] },
  ]);
  test("rows: sections, columns when there are several, Containers and widgets, nested", () => {
    const rows = structureRows(s().pages[0]);
    assert.deepEqual(rows.map((r) => [r.id, r.depth]), [["s1", 0], ["s1-c1", 1], ["a", 2], ["box1", 2], ["e", 3], ["s1-c2", 1], ["d", 2], ["s2", 0], ["f", 1]]);
    assert.equal(rows[0].label, "Hero");
    assert.equal(rows[3].label, "Container");
  });
  test("dragging in the list moves the widget as a drag on the page does; renaming names it for the author only", () => {
    const t = ops.moveOnto(s(), 0, "f", "a");
    assert.deepEqual(t.pages[0].sections[0].columns[0].widgets.map((w) => w.id), ["a", "f", "box1"]);
    const into = ops.moveOnto(s(), 0, "f", "box1");
    assert.deepEqual(ops.findInSite(into, 0, "box1").widget.children.map((w) => w.id), ["e", "f"]);
    const n = ops.renameWidget(s(), 0, "a", "Main title");
    assert.equal(ops.findInSite(n, 0, "a").widget.label, "Main title");
    assert.doesNotMatch(compilePage(n.pages[0]).html, /Main title/);
  });
  test("the eye hides it in the editor only: the preview hides it, the published page does not change", () => {
    const h = ops.setEditorHidden(s(), 0, "a", true);
    assert.equal(structureRows(h.pages[0]).find((r) => r.id === "a").hidden, true);
    const pre = compilePage(h.pages[0], { annotate: true });
    assert.match(pre.html, /data-ds-id="a" data-ds-hidden/);
    assert.equal(stripAnnotations(pre.html), compilePage(s().pages[0]).html, "published bytes are as if nothing was hidden");
    assert.match(read("src/design/ui/CanvasChrome.ts"), /\[data-ds-hidden\]\{display:none!important\}/);
    const sec = ops.setEditorHidden(s(), 0, "s1-c2", true);
    assert.match(compilePage(sec.pages[0], { annotate: true }).html, /data-ds-id="s1-c2" data-ds-hidden/);
    assert.equal(ops.findInSite(ops.setEditorHidden(h, 0, "a", false), 0, "a").widget.editorHidden, undefined);
    assert.equal(ops.findInSite(h, 0, "a").widget.style, undefined, "the page's own Hide is not touched");
  });
  test("Ctrl+Shift+I, the Structure button and the menu open it", () => {
    assert.equal(keyAction({ key: "I", ctrlKey: true, shiftKey: true, target: { tagName: "DIV" } }), "structure");
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /data-testid="ds-structure-open"/);
    assert.match(src, /case "structure": if \(!isCanvas\)/);
    assert.match(src, /canStructure: !isCanvas/);
  });
});
