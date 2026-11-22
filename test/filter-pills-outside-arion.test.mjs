// test/filter-pills-outside-arion.test.mjs: D-STELLA-FILTER-PILLS-RUN-TOGETHER
// (readiness audit 22 Nov 2026, job 2 step 1 and 3).
//
// Found: STELLA Ledger Inbox and Bills drew their All / Uncategorized / Flagged filter
// pills through FilterBar's "ptabs" / "ptab" classes, which on a desktop are styled only
// inside ARION's .arion-page wrapper (OLIVER pages sit in it through OliverPageWrapper,
// STELLA pages do not), so the pills read as one word, "AllUncategorizedFlagged".
// Fix: a desktop style for the same classes everywhere EXCEPT inside .arion-page (those
// keep their segmented look), in the chip style the phone already uses.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// Top-level blocks of one @media query: the text inside its braces.
function mediaBodies(query) {
  const out = [];
  let from = 0;
  for (;;) {
    const at = css.indexOf(query, from);
    if (at < 0) break;
    let depth = 0, i = css.indexOf("{", at), start = i + 1;
    for (; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}" && --depth === 0) break;
    }
    out.push(css.slice(start, i));
    from = i;
  }
  return out;
}
const desktop = mediaBodies("@media (min-width: 768px)").join("\n");

test("the filter pills have a desktop style outside .arion-page", () => {
  assert.match(desktop, /\.ptabs:not\(\.arion-page \.ptabs\)\s*\{[^}]*gap:\s*6px/);
  assert.match(desktop, /\.ptab:not\(\.arion-page \.ptab\)\s*\{[^}]*border-radius:\s*999px/);
  assert.match(desktop, /\.ptab\.active:not\(\.arion-page \.ptab\)\s*\{[^}]*background:\s*#0B1C24/);
});

test("the pills stay one row of chips with a gap between them (no run-together)", () => {
  const rule = desktop.match(/\.ptabs:not\(\.arion-page \.ptabs\)\s*\{([^}]*)\}/)?.[1] ?? "";
  assert.match(rule, /display:\s*flex/);
  assert.match(rule, /flex-wrap:\s*wrap/);
});

test("the ARION segmented look is untouched", () => {
  assert.match(css, /\.arion-page \.ptabs \{ display: flex; margin-bottom: 14px; background: #fff;/);
  assert.match(css, /\.arion-page \.ptab\.active \{ background: var\(--arion-sky\)/);
});
