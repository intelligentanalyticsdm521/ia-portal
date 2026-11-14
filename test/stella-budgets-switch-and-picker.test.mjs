// test/stella-budgets-switch-and-picker.test.mjs: the Budgets page's Cash / Accrual
// switch and its plan picker (demo videos 14 Nov 2026, MASTER_DEFECT_REGISTER 23:51Z).
//
// Found: the switch rendered as plain text "CashAccrual" (it used the "ptabs" classes,
// styled only inside ARION's .arion-page), and the picker read "2026 Plan — 2026"
// (an em dash, and the year twice).
//
// MUTATION CHECK (run by hand when written, all RED): the page drawing the old
// className="ptabs" buttons again; budgetPlanLabel returning `${name} — ${year}`;
// the switch dropping its inline background (an unstyled button).
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StellaBasisSwitch, budgetPlanLabel } from "../src/pages/stella/StellaBasisSwitch.tsx";

const page = readFileSync(new URL("../src/pages/stella/StellaBudgetsPage.tsx", import.meta.url), "utf8");
const code = page.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

describe("Budgets: the Cash / Accrual switch", () => {
  test("the page draws the STELLA switch, not the ARION-only ptabs classes", () => {
    assert.match(code, /<StellaBasisSwitch basis=\{basis\} onChange=\{setBasis\} \/>/);
    assert.doesNotMatch(code, /className=\{?["`]ptabs?\b/);
  });
  test("it renders as a two-option switch: two styled buttons, the chosen one pressed and filled", () => {
    const html = renderToStaticMarkup(createElement(StellaBasisSwitch, { basis: "accrual", onChange: () => {} }));
    const buttons = html.match(/<button[^>]*>[^<]*<\/button>/g) || [];
    assert.equal(buttons.length, 2);
    assert.match(html, /role="group"/);
    assert.match(buttons[0], /aria-pressed="false"/);
    assert.match(buttons[0], />Cash basis</);
    assert.match(buttons[1], /aria-pressed="true"/);
    assert.match(buttons[1], />Accrual basis</);
    assert.match(buttons[1], /background:#C2367F/i, "the chosen one is filled Raspberry");
    assert.match(buttons[0], /background:#fff/i, "the other one is drawn, not plain text");
    assert.match(html, /border:1px solid/);
  });
});

describe("Budgets: the plan picker", () => {
  test("a name that says its year is shown once", () => {
    assert.equal(budgetPlanLabel({ name: "2026 Plan", fiscal_year: 2026 }), "2026 Plan");
  });
  test("a name without the year gets it once, in brackets", () => {
    assert.equal(budgetPlanLabel({ name: "Main budget", fiscal_year: 2027 }), "Main budget (2027)");
  });
  test("no em dash, and a blank name still reads as words", () => {
    for (const b of [{ name: "2026 Plan", fiscal_year: 2026 }, { name: "Plan", fiscal_year: 2026 }, { name: "", fiscal_year: 2026 }, { name: null, fiscal_year: null }]) {
      assert.doesNotMatch(budgetPlanLabel(b), /—/);
      assert.ok(budgetPlanLabel(b).length > 0);
    }
  });
  test("the page's option uses it (no hand-built name + year)", () => {
    assert.match(code, /\{budgetPlanLabel\(b\)\}<\/option>/);
    assert.doesNotMatch(code, /\{b\.name\} — \{b\.fiscal_year\}/);
  });
});
