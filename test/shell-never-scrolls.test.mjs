// D-BIZHOURS-TOUR-SHELL-SHIFT (found clicking the IDA Basic walk on :5173, Summit, 19 Nov 2026):
// Account menu > Business settings > Business Profile, Business hours Tour stop 5/5 (Save business profile) and
// Self Guided 4 of 4: the whole app slid up about 295 px (top bar out of view, blank band at the bottom) and stayed
// until a reload. CAUSE: div.iadm-shell was overflow:hidden, and overflow:hidden is still a SCROLL CONTAINER, so a
// script (scrollIntoView from the tour, or focus) can scroll it. The Logo picker's hidden file input
// (position:absolute, no positioned parent inside <main>) is placed by the shell's positioned row, not by <main>, so
// it hung below the page (bottom at 1500 in an 860 high shell) and gave the shell 640 px of scroll room; the tour's
// scrollIntoView of Save business profile then scrolled the shell itself, not just the page.
// FIX (general, every tour stop and every scrollIntoView / focus anywhere):
//   1. the shell is overflow:clip (not a scroll container; nothing can scroll it), overflow:hidden only where clip
//      is not supported;
//   2. a guard puts the shell back at 0,0 if anything ever scrolls it (lib/shellScroll.ts, the fallback browsers);
//   3. the Logo picker's hidden input sits inside a positioned box, so it no longer hangs below the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { keepUnscrolled } from "../src/lib/shellScroll.ts";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

test("the shell is not a scroll container: overflow clip, hidden only as the fallback", () => {
  const css = read("src/styles/index.css");
  const rule = css.match(/\.iadm-shell\s*\{([^}]*)\}/);
  assert.ok(rule, ".iadm-shell rule present");
  assert.match(rule[1], /overflow:\s*hidden;/, "fallback overflow hidden");
  assert.match(css, /@supports\s*\(overflow:\s*clip\)\s*\{\s*\.iadm-shell\s*\{\s*overflow:\s*clip;\s*\}\s*\}/, "overflow clip where supported");
  const shell = read("src/components/AppShell.tsx");
  const cls = shell.match(/className="iadm-shell ([^"]*)"/);
  assert.ok(cls, "shell element present");
  // a Tailwind overflow utility would beat the components layer and make it a scroll container again
  assert.doesNotMatch(cls[1], /overflow-/, "no overflow utility on the shell element");
});

test("the shell puts itself back at the top if anything scrolls it", () => {
  const shell = read("src/components/AppShell.tsx");
  assert.match(shell, /import \{ keepUnscrolled \} from "\.\.\/lib\/shellScroll";/);
  assert.match(shell, /className="iadm-shell[^"]*"\s*\n\s*onScroll=\{keepUnscrolled\}/);
});

test("keepUnscrolled puts a scrolled shell back to 0,0 and leaves an unscrolled one alone", () => {
  const el = { scrollTop: 295, scrollLeft: 12 };
  keepUnscrolled({ currentTarget: el });
  assert.equal(el.scrollTop, 0);
  assert.equal(el.scrollLeft, 0);
  let writes = 0;
  const still = { get scrollTop() { return 0; }, set scrollTop(_v) { writes += 1; }, get scrollLeft() { return 0; }, set scrollLeft(_v) { writes += 1; } };
  keepUnscrolled({ currentTarget: still });
  assert.equal(writes, 0, "no write when already at the top");
});

test("the Logo picker's hidden file input sits in a positioned box", () => {
  const src = read("src/components/oliver/LogoPicker.tsx");
  assert.match(src, /\{tab === "upload" && \(\s*<div style=\{\{ position: "relative" \}\}>/);
});
