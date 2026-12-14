// Month chips lead with the job's name (UAT click 13 Dec 2026, Home > Calendar: "CED-S-1000 — R…" hid every name).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/components/UnifiedCalendarGrid.tsx", import.meta.url), "utf8");
const body = SRC.slice(SRC.indexOf("export function chipTitle"), SRC.indexOf("export function UnifiedCalendarGrid"));
const chipTitle = new Function(`${body.replace("export function chipTitle(title: string): string", "function chipTitle(title)")}; return chipTitle;`)();

test("a numbered job title leads with its name; anything else is left as it is", () => {
  assert.equal(chipTitle("CED-S-1000 — Roof Repair"), "Roof Repair · CED-S-1000");
  assert.equal(chipTitle("FOX-J-10429 — Office Lunch Catering"), "Office Lunch Catering · FOX-J-10429");
  assert.equal(chipTitle("Dec 2026: Reviews"), "Dec 2026: Reviews");
  assert.equal(chipTitle("Team lunch"), "Team lunch");
});

test("GUARD the chip uses it; the tooltip keeps the whole title", () => {
  assert.match(SRC, /look\?\.label \?\? chipTitle\(e\.title\)/);
  assert.match(SRC, /const tip = `\$\{look\?\.tip \?\? e\.title\}/);
});
