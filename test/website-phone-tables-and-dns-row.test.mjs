// test/website-phone-tables-and-dns-row.test.mjs - D-WEBSITE-TABLES-CUT-OFF-AT-390 (page-by-page pre-walk,
// third pass): at 390 wide, Digital Presence > Website > Pages and > Posts were cut at the right with no way
// to scroll sideways (Edit unreachable), and Hosting > Domain & DNS had the Add Record row cut off (value
// box, TTL box and the button off screen).
// Fix: both tables sit in .wpp-scroll (scrolls sideways inside its card); the Add Record row wraps. Rules are
// inside max-width: 640px, so 1366 is unchanged. jsdom draws no layout: this reads the real classes and CSS
// (same method as oliver-phone-stage1-layout.test.mjs).
// MUTATION-TESTED: the .wpp-scroll wrapper removed from Posts -> test 1 red; the wrap rule removed -> test 2
// red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const css = read("src/styles/index.css");
const phone = css.slice(css.indexOf("Phone width only (26 Nov 2026 pre-walk)"));
const phoneBlock = phone.slice(0, phone.indexOf("}\n}") + 3).replace(/\r/g, "");

test("Pages and Posts tables are inside a sideways-scrolling wrapper", () => {
  for (const [file, id] of [["src/arion/sites/PlatformPages.tsx", 'data-testid="platform-pages"'], ["src/arion/sites/PostsHub.tsx", 'data-testid="posts-table"']]) {
    const src = read(file).replace(/\r/g, "");
    const at = src.indexOf(id);
    assert.ok(at > 0, file);
    assert.match(src.slice(Math.max(0, at - 90), at), /<div className="wpp-scroll">\s*<table/, `${file}: table wrapped`);
    assert.match(src.slice(src.indexOf("</table>", at)), /^<\/table>\s*<\/div>/, `${file}: wrapper closed`);
  }
});
test("the wrapper scrolls and the Add Record row wraps, on a phone only", () => {
  assert.match(phoneBlock, /@media \(max-width: 640px\)/);
  assert.match(phoneBlock, /\.arion-page \.wpp-scroll \{[^}]*overflow-x: auto/);
  assert.match(phoneBlock, /\.arion-page \.dns-form-row \{ flex-wrap: wrap; \}/);
  assert.match(phoneBlock, /\.arion-page \.dns-form-row input \{ flex: 1 1 140px; min-width: 0; \}/);
  assert.doesNotMatch(css.replace(/@media[^{]*\{[\s\S]*?\n\}\n/g, ""), /\.wpp-scroll/, "no rule outside a media query");
});
test("the Add Record row still uses the dns-form-row class", () => {
  assert.match(read("src/arion/pages/hosting/HostingDomainDns.tsx"), /className="dns-form-row"/);
});
