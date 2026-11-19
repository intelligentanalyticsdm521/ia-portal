// test/pay-details-padding.test.mjs - A-PAY-PADDING (walk 19 Nov 2026).
// Brandon, Payroll step 5: "the adjust UI needs padding around the details section"; step 7: "This also needs
// padding around the details part". The details in the Adjust window, the Record who was paid window and the
// Import a report window sit in a padded box (detailCard: the page cards' border and corners, 12px 14px).
//
// MUTATION-TESTED 19 Nov 2026: removing the padding from detailCard, and taking the box off the import
// preview, each turned a case red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const parts = read("src/pages/oliver/PayEstimateParts.tsx");
const page = read("src/pages/oliver/OliverPayEstimatePage.tsx");
const imp = read("src/pages/stella/PayrollImportModal.tsx");

test("detailCard is a bordered, rounded box with real padding", () => {
  const m = parts.match(/export const detailCard: CSSProperties = \{([^}]*)\}/);
  assert.ok(m, "detailCard is exported");
  assert.match(m[1], /border: "1px solid/);
  assert.match(m[1], /borderRadius: 10/);
  const pad = m[1].match(/padding: "(\d+)px (\d+)px"/);
  assert.ok(pad && Number(pad[1]) >= 10 && Number(pad[2]) >= 12, "padding at least the page cards' 10px 12px");
});

test("Adjust: both columns (the details and the history) sit in the box", () => {
  assert.match(page, /\.\.\.detailCard[^>]*data-tour="pay-estimate-drawer"/);
  assert.match(page, /\.\.\.detailCard[^>]*data-tour="pay-estimate-history"/);
});

test("Record who was paid: the table and its notes sit in the box", () => {
  const i = page.indexOf('data-tour="pay-estimate-record-details"');
  assert.ok(i > 0 && /detailCard/.test(page.slice(i - 80, i)));
  const end = page.indexOf("Saving this adds nothing to your books", i);
  assert.ok(end > i, "the foot note is inside the box (after its opening)");
  assert.ok(page.indexOf("pay-estimate-record-table", i) < end);
});

test("Import a report: the details shown after Choose File sit in the box", () => {
  const i = imp.indexOf('data-testid="payroll-import-details"');
  assert.ok(i > 0 && /detailCard/.test(imp.slice(i - 120, i)));
  assert.ok(imp.indexOf("payroll-dropped", i) > i && imp.indexOf("payroll-refusal", i) > i);
  assert.ok(imp.indexOf("From <b>{preview.service_label}</b>", i) > i);
  assert.match(imp, /import \{ detailCard(, MODAL_BODY_PAD)? \} from "\.\.\/oliver\/PayEstimateParts"/);
});

// Re-click on review/1117 (19 Nov 2026, integrator): IadmModal's body has no padding of its own, so before a file was
// chosen Import a report's lines, Choose the file, Cancel and Import sat on the window's edge, and the Adjust and
// Record boxes touched it. Each window's body now keeps MODAL_BODY_PAD from the edge.
// MUTATION-TESTED 19 Nov 2026: dropping the pad from each of the three windows turned this case red.
test("every payroll window keeps its contents off the window's edge (MODAL_BODY_PAD)", () => {
  const pad = parts.match(/export const MODAL_BODY_PAD = "(\d+)px (\d+)px"/);
  assert.ok(pad && Number(pad[1]) >= 12 && Number(pad[2]) >= 16, "at least 12px 16px");
  assert.match(imp, /gap: 12, padding: MODAL_BODY_PAD \}\} data-tour="payroll-import-modal"/);
  assert.match(page, /gap: 16, padding: MODAL_BODY_PAD \}\}>\s*<div style=\{\{ \.\.\.detailCard[^>]*data-tour="pay-estimate-drawer"/);
  assert.match(page, /\.\.\.detailCard, margin: MODAL_BODY_PAD \}\} data-tour="pay-estimate-record-details"/);
});
