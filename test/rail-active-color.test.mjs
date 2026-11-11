// Brandon, walk 11 Nov 2026 (step 4.1): the rail's "you're here" bar was orange for every product
// but STELLA. Each product wears its own color; Consulting (and Home) the IA orange; Ask IDA Ultraviolet.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { railActiveColor } from "../src/components/IconRail.tsx";
import { PRODUCT_COLORS } from "../src/config/productTheme.ts";

test("each product's bar is its own color", () => {
  for (const k of ["arion", "oliver", "spark", "stella", "forge", "argus"]) assert.equal(railActiveColor(k), PRODUCT_COLORS[k], k);
});
test("Consulting and Home keep the IA orange; Ask IDA is IDA Ultraviolet", () => {
  assert.equal(railActiveColor("consulting"), "rgb(var(--iadm-orange))");
  assert.equal(railActiveColor("overview"), "rgb(var(--iadm-orange))");
  assert.equal(railActiveColor("ida"), "#8B3DFF");
});
test("the bar reads railActiveColor, never a fixed orange", () => {
  const rail = readFileSync(new URL("../src/components/IconRail.tsx", import.meta.url), "utf8");
  assert.match(rail, /style=\{\{ background: railActiveColor\(p\.key\) \}\}/);
  assert.doesNotMatch(rail, /p\.key === "stella" \? PRODUCT_COLORS\.stella : "rgb\(var\(--iadm-orange\)\)"/);
});
