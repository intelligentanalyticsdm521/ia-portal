// N-HANDOFF-LIST-NARROW-WITH-IDA-OPEN (found clicking AI hand-off batches on :5173, Summit, 19 Nov 2026):
// with Ask IDA docked (the 460 px side panel IN the page's row, components/AppShell.tsx) the page column on a
// 1280 window is about 380 px, but Social Hub's rows stepped by the WINDOW (sm: / md: / xl:), so they kept their
// side-by-side columns and squeezed: chips one word per line. Rule (memory feedback_ui_inline_or_column_no_overlap):
// one row if it fits, else one column; nothing overlaps. The rows now step by their own box's width (CSS container
// queries: the box is [container-type:inline-size], the row uses [@container(min-width:N)]:).
// Swept with it, same cause on the same screens: the week's draft cards (220 px picture beside the words), the
// calendar's Upcoming list (288 px beside the month), the Social plan's heading column, Social channels' cards.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import tailwind from "tailwindcss";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

const SCREENS = [
  // file, the box that is the container, the row classes that step by it
  ["src/components/myBrand/HandoffDraftsList.tsx", /className="[^"]*\[container-type:inline-size\][^"]*" data-handoff-rows/, [
    /\[@container\(min-width:560px\)\]:grid-cols-\[auto_1fr_auto\]" data-handoff-row=/,
    /\[@container\(min-width:560px\)\]:col-span-1 \[@container\(min-width:560px\)\]:flex-col \[@container\(min-width:560px\)\]:items-end/,
  ]],
  ["src/components/myBrand/SocialDraftsTab.tsx", /<article className="[^"]*\[container-type:inline-size\]" data-draft=/, [
    /<div className="grid gap-3 \[@container\(min-width:520px\)\]:grid-cols-\[220px_1fr\]">/,
  ]],
  ["src/pages/myBrand/SocialCalendarPage.tsx", /<div className="\[container-type:inline-size\]">\s*<div className="flex flex-col gap-4 \[@container\(min-width:720px\)\]:flex-row">/, [
    /<aside className="flex-shrink-0 \[@container\(min-width:720px\)\]:w-72">/,
  ]],
  ["src/components/myBrand/SocialPlanTab.tsx", /<dl className="[^"]*\[container-type:inline-size\]" data-tour="social-plan-headings">/, [
    /\[@container\(min-width:480px\)\]:grid-cols-\[10rem_1fr\]/,
  ]],
  ["src/pages/myBrand/SocialChannelsPage.tsx", /<div className="\[container-type:inline-size\]">\s*<div className="grid grid-cols-1 gap-4 \[@container\(min-width:640px\)\]:grid-cols-2">/, []],
];

// A window breakpoint on a row's columns is the cause: none of these screens may step a row by the window again.
const WINDOW_STEP = /\b(sm|md|lg|xl|tablet|desk):(grid-cols|col-span|flex-row|flex-col|items-end|w-72)\b/;

for (const [file, container, rows] of SCREENS) {
  test(`${file}: the row steps by its own box, not the window`, () => {
    const src = read(file);
    assert.match(src, container, "the box is a size container");
    for (const r of rows) assert.match(src, r);
  });
}

test("no Social Hub row or card steps its columns by the window", () => {
  for (const [file] of SCREENS) {
    const bad = read(file).split("\n").filter((l) => WINDOW_STEP.test(l) && !/^\s*\/\//.test(l));
    // HandoffDraftsList / SocialDraftsTab / SocialPlanTab / SocialChannelsPage have none left; SocialCalendarPage none.
    assert.deepEqual(bad, [], `${file} still steps by the window:\n${bad.join("\n")}`);
  }
});

test("Tailwind (the Portal's own config) writes the container rules", async () => {
  const cfg = (await import(new URL("tailwind.config.js", root))).default;
  const content = SCREENS.map(([f]) => ({ raw: read(f), extension: "tsx" }));
  const out = await postcss([tailwind({ ...cfg, content })]).process("@tailwind utilities;", { from: undefined });
  const css = out.css.replace(/\s+/g, " ");
  assert.match(css, /container-type: inline-size/);
  for (const w of [480, 520, 560, 640, 720]) assert.match(css, new RegExp(`@container\\s*\\(min-width:\\s*${w}px\\)`), `@container ${w}px`);
  assert.match(css, /grid-template-columns: auto 1fr auto/);
  assert.match(css, /grid-template-columns: 220px 1fr/);
});
