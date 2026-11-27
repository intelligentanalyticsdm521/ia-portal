// test/oliver-phone-stage1-layout.test.mjs - three phone-width defects from the stage-1 page-by-page
// pre-walk at 390 wide (27 Nov 2026):
//  D-OLIVER-WORKFLOW-SETTINGS-PHONE-SECOND-COLUMN-CUT-OFF: Settings > OLIVER > Workflow Settings kept an
//    inline two-column grid at every width; at 390 the right column was cut off at the card edge.
//  D-OLIVER-CATEGORIES-PHONE-NAME-TWO-LETTERS: Categories and Service Categories rows shrank the name box
//    to 2-4 letters ("Proj", "Pr").
//  D-OLIVER-SUBSCRIPTIONS-PHONE-FORECAST-CARDS-SIDE-BY-SIDE: Subscriptions kept Renewal forecast and
//    Subscription mix side by side (inline 2fr 1fr) at 390.
// jsdom draws no layout, so this reads the classes and styles the real pages and the real stylesheet carry.
// MUTATION-TESTED: each fix put back to its inline grid / no minimum -> its test red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const css = read("src/styles/index.css");

test("Workflow Settings: both field grids stack to one column on a phone", () => {
  const src = read("src/pages/oliver/OliverWorkflowSettingsPage.tsx");
  assert.equal((src.match(/gridTemplateColumns:\s*"1fr 1fr"/g) || []).length, 0, "no inline two-column grid left");
  assert.equal((src.match(/className="two-col"/g) || []).length, 2, "both cards use the shared two-col grid");
  assert.match(css, /\.arion-page \.two-col \{ display: grid; grid-template-columns: 1fr 1fr;/, "two columns on a computer");
  const phone = css.slice(css.indexOf("@media (max-width: 980px)"));
  assert.match(phone.slice(0, 400), /\.arion-page \.two-col \{ grid-template-columns: 1fr; \}/, "one column at 980 and under");
});

for (const file of ["OliverCategoriesPage.tsx", "OliverServiceCategoriesPage.tsx"]) {
  test(`${file}: a row's name and description boxes keep a readable minimum width`, () => {
    const src = read(`src/pages/oliver/${file}`);
    const name = src.slice(src.indexOf("defaultValue={c.name}"));
    assert.match(name.slice(0, 420), /minWidth: 140/, "name box has a minimum width");
    const desc = src.slice(src.indexOf('defaultValue={c.description ?? ""}'));
    assert.match(desc.slice(0, 520), /minWidth: 140/, "description box has a minimum width");
  });
}

test("Subscriptions: Renewal forecast and Subscription mix stack on a phone", () => {
  const src = read("src/pages/oliver/OliverRecurringPage.tsx");
  assert.equal((src.match(/gridTemplateColumns:\s*"2fr 1fr"/g) || []).length, 0, "no inline 2fr 1fr grid left");
  assert.match(src, /className="split-2-1"/, "the two cards sit in the shared split grid");
  assert.match(css, /\.arion-page \.split-2-1 \{ display: grid; grid-template-columns: 2fr 1fr; gap: 16px; \}/);
  assert.match(css, /@media \(max-width: 640px\) \{\s*\.arion-page \.split-2-1 \{ grid-template-columns: 1fr; \}/);
});
