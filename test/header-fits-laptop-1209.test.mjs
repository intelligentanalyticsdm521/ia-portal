// 9 Dec 2026, clicked on IA production at 1024 px: on an OLIVER page the location picker pushed the top bar to 1092 px and the
// business name ran under the account button. Below the desktop breakpoint Search is an icon, the location list is narrower,
// and the business picker can shrink and cut its name with "…".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("Search shows as an icon below the desktop breakpoint", () => {
  const h = src("components/HeaderBar.tsx");
  assert.match(h, /<span className="max-desk:sr-only">Search…<\/span>/);
  assert.match(h, /md:inline-flex shrink-0 items-center gap-2 rounded-md border border-white\/20 bg-white\/5 px-3 py-1\.5 max-desk:px-2/);
});

test("the location list is narrower below the desktop breakpoint", () => {
  assert.match(src("components/oliver/LocationPicker.tsx"), /max-w-\[180px\] max-desk:max-w-\[110px\]/);
});

for (const f of ["components/BusinessPicker.tsx", "components/OwnBusinessPicker.tsx"]) {
  test(`${f}: the picker shrinks inside its share of the bar and cuts the name`, () => {
    const s = src(f);
    assert.match(s, /<div ref=\{rootRef\} className="relative min-w-0 max-w-full">/);
    assert.match(s, /className="inline-flex min-w-0 max-w-\[min\(22rem,100%\)\] items-center/);
    assert.match(s, /<b className="truncate">/);
  });
}

test("the 'Business:' label waits for a desktop's width, so the name keeps the room", () => {
  for (const f of ["components/BusinessPicker.tsx", "components/OwnBusinessPicker.tsx"]) {
    assert.match(src(f), /<span className="hidden opacity-80 desk:inline">Business:<\/span>/);
  }
});
