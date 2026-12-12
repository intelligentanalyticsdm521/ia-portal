// test/tour-ring-sixth-pass.test.mjs - three more Tour stops that lit the wrong thing or nothing (page-by-page
// pre-walk, sixth pass, 27 Nov 2026; each run from Help on Summit Lawn, the ring read once it stopped moving).
//
// D-TOUR-RING-WRONG-TARGET:
//   Digital Presence > Website > Pages, Your new website "Your website, step 1 of 5" ("Every page the AI built
//     is listed here, with its search score and speed") lit the + New page button. It lights the first page
//     in the list; with no page yet, the button.
//   Custom Software > IDA Visual Analytics & Custom Reports > Report Builder, "Data you can report on" ("The
//     button beside From ...") and "Take the data out" ("Export to Excel or CSV ...") lit nothing: both stops
//     were written with no target, and the first one's card sat over the button it names. They light the
//     Data you can report on button and the Export to Excel button.
//
// MUTATION-TESTED (27 Nov 2026): the step-1 target back to the button alone -> test 1 red; the mark taken off
// the first page's row -> test 1 red; the picker stop's targetSelector removed -> test 2 red; dataTour taken off
// the export button -> test 3 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findTourTarget } from "../src/lib/tourTarget.ts";
import { customReportsPages } from "../src/journeys/content/customReportsPages.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
// A tiny page: findTourTarget only needs querySelector, answered from the marks the page code carries.
const pageWith = (marks) => ({ querySelector: (sel) => (marks.includes(sel) ? { sel } : null) });

test("Your website, step 1 of 5 lights the first page in the list, not + New page", () => {
  const src = read("src/journeys/content/websiteBuild.ts");
  const at = src.indexOf('title: "Your website, step 1 of 5"');
  assert.ok(at > 0, "the stop is in websiteBuild.ts");
  const m = src.slice(at, at + 900).match(/targetSelector:\s*'(.*?)', placement/);
  assert.ok(m, "the stop has a target");
  const target = m[1];
  assert.equal(target, '[data-tour="pages-first-page"], [data-tour="pages-new"]');
  // With a page in the list the row wins; with none the button is lit.
  assert.equal(findTourTarget(target, pageWith(['[data-tour="pages-first-page"]', '[data-tour="pages-new"]'])).sel, '[data-tour="pages-first-page"]');
  assert.equal(findTourTarget(target, pageWith(['[data-tour="pages-new"]'])).sel, '[data-tour="pages-new"]');
  // The list marks its first page's row, and only that one.
  const list = read("src/arion/sites/PlatformPages.tsx");
  assert.match(list, /<tr data-testid="platform-page-row" data-tour=\{r\.path === rows\[0\]\.path \? 'pages-first-page' : undefined\}>/);
  // Twice in the code since D-PBP-S5-PAGES-PHONE (29 Nov 2026): the table row, and the phone card's title (a phone
  // draws the cards instead of the table, so the page only ever shows one mark).
  assert.equal((list.match(/pages-first-page/g) || []).length, 2);
  assert.match(list, /<strong data-testid="platform-page-row" data-tour=\{r\.path === rows\[0\]\.path \? 'pages-first-page' : undefined\}>/);
  // Step 2 still lights the row's Edit (9 Dec 2026: on the first row only, like the first-page mark), and the + New page button keeps its own mark.
  assert.match(list, /data-testid="platform-page-edit" data-tour=\{r\.path === first \? 'pages-row-edit' : undefined\}/);
  assert.match(read("src/arion/pages/website/WebsitePages.tsx"), /data-testid="pages-new" data-tour="pages-new"/);
});

test("Report Builder: Data you can report on lights the button beside From", () => {
  for (const home of ["FORGE", "STELLA"]) {
    const stops = customReportsPages(home).stella_report_builder.onPage;
    const stop = stops.find((s) => s.title === "Data you can report on");
    assert.equal(stop.targetSelector, '[data-tour="report-data-picker"]', home);
    assert.notEqual(stop.placement, "center", `${home}: the card sits beside the button, not over it`);
    // The same mark Self Guided's first step uses.
    assert.equal(customReportsPages(home).stella_report_builder.doIt[0].targetSelector, stop.targetSelector, home);
  }
  assert.match(read("src/pages/stella/reporting/ReportBuilderPage.tsx"), /dataTour="report-data-picker">/);
});

test("Report Builder: Take the data out lights Export to Excel", () => {
  for (const home of ["FORGE", "STELLA"]) {
    const stop = customReportsPages(home).stella_report_builder.onPage.find((s) => s.title === "Take the data out");
    assert.equal(stop.targetSelector, '[data-tour="report-export"]', home);
  }
  const page = read("src/pages/stella/reporting/ReportBuilderPage.tsx");
  assert.match(page, /dataTour=\{f\.key === EXPORT_FORMATS\[0\]\.key \? "report-export" : undefined\}/, "the first export button carries the mark");
  // The first export format is Excel, which the stop's words name first.
  const formats = page.slice(page.indexOf("const EXPORT_FORMATS"), page.indexOf("const EXPORT_FORMATS") + 400);
  assert.match(formats, /^[^{]*\{[^}]*label: "Excel"/, "Excel is the first export format");
  // The kit's button puts dataTour on the element as data-tour.
  assert.match(read("src/pages/stella/dbmanager/DbManagerKit.tsx"), /data-tour=\{dataTour\}/);
});

test("every stop on the Report Builder page that names a button on that page has a target", () => {
  const stops = customReportsPages("FORGE").stella_report_builder.onPage;
  assert.equal(stops.length, 2);
  for (const s of stops) assert.ok(s.targetSelector, `${s.title} has a target`);
});
