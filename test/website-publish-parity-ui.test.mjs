// test/website-publish-parity-ui.test.mjs — what the browser SENDS.
//
// A read-only scorer measured our website builder against real Elementor on
// 2026-09-22 and found 52 controls that did something on our canvas and
// nothing on the published page. Two of its four causes are on this side, and
// both are the same shape: the author's choice never left the browser.
//
//   W-3  The structure picker hands `(layout, preset)` — one column, 50/50,
//        33/33/33, 25/25/25/25 — to `onAddBlank`, and the website adapter's
//        took only the index. Every section it added was built by the server as
//        ONE column at 100% however many the author picked; the canvas itself
//        only ever drew one `[data-col]`.
//
//   W-4  `SectionStyle` was three keys — background, padding, headingFont — and
//        those three were all `contentFieldsOf` ever sent. The Container panel
//        offers Width, Background, Text colour, Edge width / style / colour,
//        Rounded corners, Shadow, Min Height, Typography, Margin and Padding.
//        Every one of them was changed, the canvas changed with them, and the
//        published container came back byte for byte its defaults.
//
// MUTATION CHECKS (each applied, seen red, restored — 2026-09-22):
//   · have `boxOf` always return undefined       → "the whole box is sent" red
//   · have `boxOf` always return the style       → "only when it changed" red
//   · drop `layout`/`preset` from `onAddBlank`   → "the picker is passed on" red
//   · drop `columnWidths` from `structureFor`    → "the cells' widths" red
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  toDocument, contentFieldsOf, boxOf, fieldsOf, BOX0_PROP, STYLE0_PROP, NODE_PROP,
} from "../src/builder/adapters/website/siteModel";

const SRC = (rel) => fs.readFileSync(path.resolve("src/builder", rel), "utf8");

/** One free section as arion-api sends it, with a box on it. */
const BOX = {
  minHeight: 420, contentWidth: "boxed", width: 700,
  margin: { top: 40, right: 40, bottom: 40, left: 40 },
  padding: { top: 40, right: 40, bottom: 40, left: 40 },
  background: "#EAF4EF",
  border: { style: "dashed", width: 2, color: "#0B6E4F" },
  radius: 14, shadow: "strong",
  direction: "row", gap: 18, justify: "between", alignItems: "center", wrap: true,
};

const SECTION = (box) => ({
  index: 0, handle: "ia:content:scratch:x", kind: "content",
  editable: true, reason: null, label: "Words and pictures",
  fields: { layout: 1, blocks: [], style: { background: "", padding: null, headingFont: "" }, box: box ?? null },
  node: { id: "s1", elType: "container", settings: { _title: "ia:content:scratch:x" }, elements: [] },
});

/* ══════════════════════════════════════════════════════════════════════════
   W-4 · THE WHOLE CONTAINER PANEL
   ══════════════════════════════════════════════════════════════════════════ */

describe("W-4 · the section's own box leaves the browser", () => {
  test("it arrives on the section, and on the snapshot beside it", () => {
    const doc = toDocument([SECTION(BOX)]);
    assert.deepEqual(doc.sections[0].style, BOX, "the panel opens on what is on the page");
    assert.deepEqual(doc.sections[0].meta[BOX0_PROP], BOX, "and on what it arrived as");
    assert.ok(doc.sections[0].meta[NODE_PROP], "the Elementor node still rides with it");
    assert.ok(doc.sections[0].meta[STYLE0_PROP], "and so does the older three-key snapshot");
  });

  test("NOTHING CHANGED, NOTHING SENT", () => {
    // Not an optimisation: a box read off a client's own page and written
    // straight back must be byte for byte what it was, and re-emitting a style
    // nobody touched would normalise their keys.
    const doc = toDocument([SECTION(BOX)]);
    assert.equal(boxOf(doc.sections[0]), undefined);
    assert.ok(!("box" in contentFieldsOf(doc.sections[0])));
  });

  test("EVERY key goes when the author changes ONE", () => {
    const doc = toDocument([SECTION(BOX)]);
    doc.sections[0].style = { ...BOX, minHeight: 600 };
    const sent = contentFieldsOf(doc.sections[0]).box;
    assert.equal(sent.minHeight, 600);
    // The whole panel, not a diff: arion writes the box through one pair of
    // functions and a partial box would clear what it did not mention.
    for (const key of Object.keys(BOX)) assert.ok(key in sent, `${key} was left behind`);
  });

  test("a section that never had a box can grow one", () => {
    const doc = toDocument([SECTION(null)]);
    assert.equal(boxOf(doc.sections[0]), undefined);
    doc.sections[0].style = { background: "#fff" };
    assert.deepEqual(boxOf(doc.sections[0]), { background: "#fff" });
  });

  test("clearing the box sends an EMPTY box, not nothing", () => {
    // "Nothing" would read as "no change" and leave the old look on the page.
    const doc = toDocument([SECTION(BOX)]);
    doc.sections[0].style = undefined;
    assert.deepEqual(boxOf(doc.sections[0]), {});
  });

  test("an archetype section sends it too — a hero is a box like any other", () => {
    const hero = {
      index: 0, handle: "ia:hero:scratch:x", kind: "hero", editable: true, reason: null,
      label: "Hero", fields: { headline: "Hi", box: BOX }, node: { id: "h1", elType: "container", settings: {}, elements: [] },
    };
    const doc = toDocument([hero]);
    doc.sections[0].style = { ...BOX, radius: 2 };
    assert.equal(fieldsOf(doc.sections[0]).box.radius, 2);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   W-3 · THE STRUCTURE PICKER
   ══════════════════════════════════════════════════════════════════════════ */

describe("W-3 · the structure the author picked reaches the server", () => {
  /* 11 Nov 2026: the old shell's add area (BuilderShell onAddBlank) is deleted. In
     Website Studio the author picks a structure on the page ("+ Add section"); the
     bridge sends one to three columns as the free section's layout and four as one
     column holding a row Box (the shape arion-api publishes), and the host has the
     server build the section's node before anything is sent. Pinned with real
     sections in test/one-studio-loose-ends.test.mjs. */
  const bridge = SRC("../design/wordpress/bridge.ts");
  const site = SRC("../arion/sites/WebsitePageStudio.tsx");
  test("the columns become the free section's layout, or a row Box past three", () => {
    assert.match(bridge, /function fitColumns\(s: BSection\): BSection/);
    assert.match(bridge, /columnWidths: s\.columns\.map\(\(\) => 1 \/ n\)/);
  });
  test("the SERVER builds the section's node, so it survives the save", () => {
    assert.match(site, /const built: any = await api\.buildSection\("content"\);/);
  });
});


/* ══════════════════════════════════════════════════════════════════════════
   THE MISSING LIST — a control with nothing to press
   ══════════════════════════════════════════════════════════════════════════ */

describe("a control the author could not reach", () => {
  const controlsOf = (rel, kind) => {
    const src = fs.readFileSync(path.resolve("src/builder/widgets/families", rel), "utf8");
    return { src, kind };
  };

  test("EVERY responsive control has the device switcher, not only the sliders", () => {
    /* It was drawn in the size-slider branch and nowhere else, so a Heading's
       Alignment and an Icon Box's Size stored their `_tablet` / `_mobile`
       twins and offered no way to reach them. The parity scorer found it on
       two widgets; it was on every non-slider responsive control there is. */
    const panel = fs.readFileSync(path.resolve("src/builder/definitionControls.tsx"), "utf8");
    const rows = panel.split("data-control-responsive").length - 1;
    assert.ok(rows >= 2, "both branches still mark a responsive control");
    // The label cell of the ORDINARY row carries it now.
    assert.match(panel, /\{c\.label\}\s*\n\s*\{c\.responsive && p\.onDevice && \(\s*\n\s*<DeviceSegment/);
  });

  test("M-1 · Social Icons has a way to ADD an account", () => {
    const src = fs.readFileSync(
      path.resolve("src/builder/widgets/families/f3-buttons-icons-panels/socialIcons.ts"), "utf8");
    // A row is the platform and the address — the two every reader of this
    // list takes, here and in arion's `deep.js`.
    assert.match(src, /row: \{ social: "", link: "" \}/);
    // ...and the other stored spelling is named, so the first press adds to
    // the list the author can SEE instead of emptying it.
    assert.match(src, /from: "links"/);
  });

  test("the Accordion and the Tabs have one too", () => {
    for (const f of ["f4-moving/accordion.ts", "f4-moving/tabs.ts"]) {
      const src = fs.readFileSync(path.resolve("src/builder/widgets/families", f), "utf8");
      assert.match(src, /row: \{ tab_title: "", tab_content: "" \}/, f);
      assert.match(src, /from: "items"/, f);
    }
  });

  test("a control that names neither is still typed on the page, not guessed at", () => {
    const repeater = fs.readFileSync(path.resolve("src/builder/repeater.ts"), "utf8");
    assert.match(repeater, /return !!spec && \(spec\.row !== undefined \|\| typeof spec\.cellsFrom === "string"\)/);
    // `from` alone does NOT make a repeater: it answers "which list", not
    // "what is a row", and a blank row still has to be declared.
    assert.match(repeater, /export function rowsFor\(/);
  });
});
