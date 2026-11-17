// HESTIA Bulk add: what the grid says about rows that cannot be saved yet.
// Found clicking 10 Oct 2026: the notice sat ABOVE the grid, so it pushed the
// cells down the moment a row was half filled (a click meant for the next cell
// landed in another), and it named every required column, not the missing one.
import { test } from "node:test";
import assert from "node:assert/strict";

const { missingRequiredNotice } = await import("../src/pages/forge/forgeBulkAdd.ts");
const COLS = [
  { label: "Name", required: true },
  { label: "Preferred language", required: true },
  { label: "Phone", required: false },
];

test("nothing to say when every filled row has its required cells", () => {
  assert.equal(missingRequiredNotice([["Ann", "Spanish", ""], ["", "", ""]], COLS), null);
});

test("names only what is missing, and counts the rows", () => {
  assert.equal(missingRequiredNotice([["Iris", "", ""], ["", "", ""]], COLS),
    "1 row still needs Preferred language. It will be reported back rather than saved.");
  assert.equal(missingRequiredNotice([["Iris", "", ""], ["", "", "555"]], COLS),
    "2 rows still need Name and Preferred language. They will be reported back rather than saved.");
  assert.equal(missingRequiredNotice([["Iris", "", ""], ["Ivo", " ", "555"]], COLS),
    "2 rows still need Preferred language. They will be reported back rather than saved.");
});

test("the notice sits below the grid, so it never moves a cell being typed into", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeBulkAddModal.tsx", import.meta.url), "utf8");
  const table = src.indexOf("</table>"), notice = src.indexOf("missingRequiredNotice(");
  const shown = src.indexOf("{notice && (");
  assert.ok(notice > 0 && shown > table, "the notice is rendered after the table");
});
