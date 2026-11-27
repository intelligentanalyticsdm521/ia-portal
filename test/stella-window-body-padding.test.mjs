// test/stella-window-body-padding.test.mjs - D-STELLA-WINDOWS-NO-SIDE-PADDING (page-by-page pre-walk, third
// pass, 27 Nov 2026): Ledger & Reporting > Bills > open a bill (and Record a bill), and Assets > open an
// asset (and Add an asset) drew their words flush against the window's left edge, with the first labels
// ("Bill", "Paid") cut at the top. IadmModal's body has no padding of its own: each window pads its content,
// and these four did not.
// MUTATION-TESTED: the wrapper removed from one window -> red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const bodies = (src) => src.split("<IadmModal").slice(1).map((part) => {
  const afterProps = part.slice(part.search(/\n    >\r?\n/));
  return afterProps.replace(/^\n    >\r?\n/, "").trimStart();
});

for (const [name, file, count] of [["Bills", "../src/pages/stella/StellaBillsPage.tsx", 2], ["Assets", "../src/pages/stella/StellaAssetsPage.tsx", 2]]) {
  test(`${name}: every window's content sits inside the padded body`, () => {
    const b = bodies(read(file));
    assert.equal(b.length, count);
    for (const body of b) assert.ok(body.startsWith("<div style={WINDOW_BODY}>"), body.slice(0, 80));
    assert.match(read(file), /const WINDOW_BODY[^\n]*padding: "16px 20px"/);
  });
}
