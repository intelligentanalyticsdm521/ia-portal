// HESTIA Documents tab and the Features switches: what the screen checks and
// says (src/pages/forge/forgeDocuments.ts, forgeFeatureWords.ts). Phase 3, D10.
//
// forge-api is the gate (it checks every file by name AND first bytes, and
// refuses over 10 MB); the screen only says the same thing before a wasted
// upload, in the same words. These tests pin the words and the rules.
//
// MUTATION-TESTED (each broken on purpose, the catching test named):
//   · checkBeforeUpload stops checking the size              -> "a file the API would refuse is refused before it is sent, in the same words"
//   · 'exe' added to the kept types                           -> "a file the API would refuse is refused before it is sent, in the same words"
//   · formatBytes shows raw bytes above 1 MB                  -> "sizes read like a person would say them"
//   · featureSavedNotice drops the added words                -> "turning a feature on or off says what happened"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ACCEPT_ATTRIBUTE, DOCUMENT_ENTITIES, KEPT_SENTENCE, MAX_DOCUMENT_BYTES, NO_SCAN_NOTE, addedNotice, archivedNotice,
  checkBeforeUpload, documentDetail, emptyDocumentsText, formatBytes, hasDocuments,
} from "../src/pages/forge/forgeDocuments.ts";
import { OFF_MEANS, featureSavedNotice } from "../src/pages/forge/forgeFeatureWords.ts";

/** Nothing a person reads may be a code, a column or a type name the program uses. */
const CODE_WORDS = /\b[a-z]+_[a-z_]+\b|\bnull\b|undefined|mime|content.?type|\bblob\b|\(4\d\d\)/i;

test("the Documents tab is on the five record types the API keeps documents for", () => {
  assert.deepEqual(DOCUMENT_ENTITIES, ["clients", "assistance", "funders", "applications", "volunteers"]);
  for (const e of DOCUMENT_ENTITIES) assert.equal(hasDocuments(e), true, e);
  for (const e of ["services", "providers", "people", "donations"]) assert.equal(hasDocuments(e), false, e);
});

test("a file the API would refuse is refused before it is sent, in the same words", () => {
  for (const name of ["Lease.pdf", "photo.JPG", "photo.jpeg", "scan.png", "IMG_0042.HEIC", "letter.docx", "budget.xlsx"]) {
    assert.equal(checkBeforeUpload(name, 1000), null, `${name} is fine`);
  }
  assert.equal(checkBeforeUpload("exact.pdf", MAX_DOCUMENT_BYTES), null, "exactly 10 MB is kept");
  const cases = [
    ["setup.exe", 1000, /^“setup\.exe” is a \.exe file\. HESTIA can keep PDFs, photos \(JPEG, PNG or HEIC\), Word documents \(\.docx\) and Excel workbooks \(\.xlsx\), up to 10 MB each\. Save it as one of those/],
    ["old.doc", 1000, /Open it in Word and use "Save as" to save it in the newer format \(\.docx\), then add that\.$/],
    ["old.xls", 1000, /Open it in Excel .*\(\.xlsx\)/],
    ["README", 1000, /has no file type at the end of its name/],
    ["empty.pdf", 0, /“empty\.pdf” is empty/],
    ["big.pdf", MAX_DOCUMENT_BYTES + 1, /^That file is 10 MB\. The most HESTIA can keep is 10 MB\. Make it smaller/],
    ["huge.pdf", 15.4 * 1024 * 1024, /^That file is 15\.4 MB\./],
  ];
  for (const [name, size, said] of cases) {
    const msg = checkBeforeUpload(name, size);
    assert.match(msg ?? "", said, name);
    assert.doesNotMatch(msg, CODE_WORDS, `${name}: plain words`);
  }
  assert.match(ACCEPT_ATTRIBUTE, /\.pdf/);
  assert.match(ACCEPT_ATTRIBUTE, /\.heic/);
  assert.doesNotMatch(ACCEPT_ATTRIBUTE, /\.exe|\.doc,|\.html/);
  assert.equal(KEPT_SENTENCE.endsWith("up to 10 MB each."), true);
});

test("sizes read like a person would say them", () => {
  assert.equal(formatBytes(1), "1 byte");
  assert.equal(formatBytes(512), "512 bytes");
  assert.equal(formatBytes(2048), "2 KB");
  assert.equal(formatBytes(1500), "1 KB");
  assert.equal(formatBytes(1024 * 1024), "1 MB");
  assert.equal(formatBytes(1.45 * 1024 * 1024), "1.4 MB");
  assert.equal(formatBytes(10 * 1024 * 1024), "10 MB");
  assert.equal(formatBytes(-1), "");
});

test("each document says who added it, when, and how big it is", () => {
  const line = documentDetail({ uploaded_by: "hayden.thorne1@example.com", uploaded_at: "2026-10-10T15:00:00Z", size_bytes: 839680 });
  assert.equal(line, "Added by hayden.thorne1@example.com on Oct 10, 2026 · 820 KB");
  assert.equal(documentDetail({ uploaded_by: null, uploaded_at: "not a date", size_bytes: 10 }), "Added by someone · 10 bytes");
  assert.equal(addedNotice("Signed lease.pdf"), "Saved. “Signed lease.pdf” was added.");
  assert.match(archivedNotice("x.pdf"), /no longer shows here; tick “Show archived”/);
  /* Archived with "Show archived" ticked, the file is still on screen (31 Oct, Test 28.10). */
  assert.equal(archivedNotice("x.pdf", true), "“x.pdf” was archived. It stays listed here, marked Archived, while “Show archived” is ticked; Restore brings it back.");
  const tab = readFileSync(new URL("../src/pages/forge/ForgeDocumentsTab.tsx", import.meta.url), "utf8");
  assert.match(tab, /archivedNotice\(d\.file_name, showArchived\)/);
  assert.match(NO_SCAN_NOTE, /not scanned for viruses/);
});

test("turning a feature on or off says what happened", () => {
  assert.equal(featureSavedNotice("documents", "Documents", true),
    "Saved. Documents are on: clients, assistance, funders, funding applications and volunteers now have a Documents tab.");
  assert.equal(featureSavedNotice("board_review", "Board review", true, ["Pending Approval", "Approved", "Never Approved"]),
    "Saved. Board review is on, under Board review in the HESTIA menu. Added to your Assistance status list: “Pending Approval”, “Approved” and “Never Approved”.");
  assert.equal(featureSavedNotice("board_review", "Board review", true, []),
    "Saved. Board review is on, under Board review in the HESTIA menu.");
  assert.match(featureSavedNotice("documents", "Documents", false), /^Saved\. Documents are off\. Nothing was deleted/);
  assert.match(featureSavedNotice("board_review", "Board review", false), /^Saved\. Board review is off\./);
  /* Volunteer hours and outcomes became features on 10 Oct (Wave 2 verifier):
     both plural, so "are". */
  assert.equal(featureSavedNotice("volunteer_hours", "Volunteer hours", true),
    "Saved. Volunteer hours are on: each volunteer has an Hours tab, and the Overview shows the hours given this year.");
  assert.equal(featureSavedNotice("outcomes", "Outcomes", true), "Saved. Outcomes are on: each client has an Outcomes tab.");
  assert.match(featureSavedNotice("volunteer_hours", "Volunteer hours", false), /^Saved\. Volunteer hours are off\. Nothing was deleted/);
  assert.match(featureSavedNotice("outcomes", "Outcomes", false), /^Saved\. Outcomes are off\. Nothing was deleted/);
  assert.equal(OFF_MEANS.board_review, "While it is off, Board review is not in the HESTIA menu.");
  for (const k of ["documents", "board_review", "volunteer_hours", "outcomes"]) {
    assert.ok(OFF_MEANS[k]);
    assert.doesNotMatch(OFF_MEANS[k], CODE_WORDS);
  }
});

test("an empty Documents tab says 'yet' only when there has never been one", () => {
  assert.equal(emptyDocumentsText(false, 0), "No documents yet.");
  assert.equal(emptyDocumentsText(false, 1), "No documents showing. 1 archived document is under “Show archived”.");
  assert.equal(emptyDocumentsText(false, 3), "No documents showing. 3 archived documents are under “Show archived”.");
  assert.equal(emptyDocumentsText(true, 0), "No documents, archived or not.");
});

test("the Documents tab works out what shows on every render, from one list with the archived ones", () => {
  const tab = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeDocumentsTab.tsx"), "utf8");
  assert.match(tab, /listDocuments\(p, entity, recordId, true\)/);
  assert.match(tab, /const docs = useMemo\(/);
  assert.doesNotMatch(tab, /setDocs\(/, "no copy that can lag a frame behind the tick box");
});

test("adding, archiving or bringing back a document refreshes the record, so its History shows it", () => {
  const tab = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeDocumentsTab.tsx"), "utf8");
  assert.equal((tab.match(/await load\(\);\s*onChanged\?\.\(\);/g) ?? []).length, 2, "after an upload and after archive/restore");
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /onCountChange=\{setDocCount\}\s*onChanged=\{\(\) => setRefreshKey\(\(k\) => k \+ 1\)\}/);
});
