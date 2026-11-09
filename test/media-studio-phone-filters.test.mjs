// Media Studio's filter row on a phone (seen 9 Nov 2026 at 375px: the six kind tabs ran off the screen).
// The tabs wrap and the search takes the row on a phone; on a wider screen the sort + search sit at the right.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/myBrand/AssetLibraryPage.tsx", import.meta.url), "utf8");

test("the kind tabs wrap instead of running off a phone screen", () => {
  const tabs = src.match(/<div className="([^"]*)" data-media-kind-tabs>/);
  assert.ok(tabs, "the kind tabs row is marked");
  assert.match(tabs[1], /\bflex-wrap\b/);
  assert.match(tabs[1], /\bmax-w-full\b/);
});

test("on a phone the sort and search take their own full row; from sm up they sit at the right", () => {
  assert.match(src, /className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto"/);
  assert.match(src, /placeholder="Search assets"[\s\S]{0,200}w-full sm:w-44/);
  assert.doesNotMatch(src, /rounded-md px-2 py-1 w-44"/, "a fixed-width search no longer forces the row wider");
});
