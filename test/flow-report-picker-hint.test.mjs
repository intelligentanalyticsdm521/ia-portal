// flow-report-picker-hint.test.mjs - D-FLOW-PICKER-OLD-CUSTOM-REPORTING-PATH (16 Nov 2026).
// The flow builder's report picker (FlowBuilderModal, field type stella_report) told people to save a
// report in "STELLA, Custom Reporting, Report Builder", a menu path that left STELLA on 16 Nov 2026
// (Custom Reporting is FORGE > IDA Visual Analytics & Custom Reports). The hint now builds the path
// from lib/customReportsHome.ts, the one place the line's name is written.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const H = await import("../src/lib/customReportsHome.ts");

test("1. the menu path the hint names is Custom Software, IDA Visual Analytics & Custom Reports, Report Builder", () => {
  assert.equal(
    H.customReportsPath("Report Builder").join(", "),
    "Custom Software, IDA Visual Analytics & Custom Reports, Report Builder",
  );
  assert.ok(H.CUSTOM_REPORT_PAGES.some((p) => p.label === "Report Builder"), "Report Builder is still a screen there");
});

test("2. the flow builder's report hint takes the path from customReportsHome, never the old STELLA words", () => {
  const src = read("components/flows/FlowBuilderModal.tsx");
  const line = src.split("\n").find((l) => l.includes('field.type === "stella_report" ? `Save a report in'));
  assert.ok(line, "the stella_report hint line is there");
  assert.match(line, /\$\{customReportsPath\("Report Builder"\)\.join\(", "\)\}/, "the path comes from customReportsHome");
  assert.match(src, /import \{ customReportsPath \} from "\.\.\/\.\.\/lib\/customReportsHome";/);
  assert.doesNotMatch(src, /Custom Reporting/, "no screen words name the old Custom Reporting menu");
  assert.doesNotMatch(src, /IDA Visual Analytics/, "the name is not written again as a literal");
});
