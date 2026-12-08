// Brandon, 8 Dec 2026 (IA Game Lab, ARION Free): "is there no view website button anymore so I can quickly view the
// site?" The ARION site card showed a dash and no link for a free website (its address gamelab.idasites.com is not a
// domain of its own). The card now links the live address, and its icon opens the website.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/arion/components/ArionPageHeader.tsx", import.meta.url), "utf8");

test("the site card links the live address when the site has no domain of its own", () => {
  assert.match(src, /const domain = selectedSite\?\.primaryDomain \|\| selectedSite\?\.liveAddress \|\| null;/);
});

test("the icon beside the name opens the website", () => {
  assert.match(src, /data-view-website[\s\S]{0,120}title="View your website"/);
});
