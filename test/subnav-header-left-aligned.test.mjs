// Brandon, walk 12 Nov 2026: "Journeys and automations in CRM & Marketing is centered in the div
// nav bar for some reasons." A menu section header is a <button>, and a button centers its text by
// default; "Journeys & Automations" (SPARK) and "Bills, Assets & Budgets" (STELLA) are too long for
// one line of the 13px header, so they wrapped onto two centered lines while every other header
// read left-aligned. One renderer draws every product's headers (desktop menu, phone sheet, icon
// overlay), so this one check covers them all.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const nav = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");

function headerButton() {
  const at = nav.indexOf("data-subnav-header=");
  assert.ok(at > 0, "the section header button is in SubNav.tsx");
  const start = nav.lastIndexOf("<button", at);
  const end = nav.indexOf("</button>", at);
  return nav.slice(start, end);
}

test("a menu section header is left-aligned, so a long label wraps left like the rest", () => {
  const btn = headerButton();
  const cls = btn.match(/className=\{`([^`]*)`\}/);
  assert.ok(cls, "the header button has a className");
  assert.match(cls[1], /(^|\s)text-left(\s|$)/, "the header button must set text-left (a button centers by default)");
  assert.doesNotMatch(cls[1], /(^|\s)text-center(\s|$)/);
});

test("the label wraps in its own left-aligned span beside the icon, the chevron stays at the end", () => {
  const btn = headerButton();
  assert.match(btn, /<span className="[^"]*\bmin-w-0\b[^"]*\btext-left\b[^"]*">\{group\.label\}<\/span>/,
    "group.label must sit in its own min-w-0 text-left span, not as a bare text node in the flex row");
  assert.match(btn, /<ChevronDown className={`[^`]*flex-shrink-0/);
});

test("the long section labels this covers still exist in the menus", () => {
  // SPARK's section is "Journeys" since 12 Nov 2026 (Brandon), "Journeys & Automations" before.
  assert.ok(nav.includes('label: "Journeys & Automations"') || nav.includes('label: "Journeys"'), "SPARK's Journeys section is a section label");
  assert.ok(nav.includes('label: "Bills, Assets & Budgets"'), "Bills, Assets & Budgets is a section label");
});
