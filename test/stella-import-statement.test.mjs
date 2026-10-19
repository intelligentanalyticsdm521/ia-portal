// STELLA: Import a statement — the Portal door (19 Oct 2026).
//
// Brandon: "What account do I use? ... I also don't understand the opening and
// closing balance. I just want to import my transactions." One question (which
// account is the file from), the file, a preview, Import; the lines land in
// the Inbox. On the + Record menu of every ledger page.
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · previewWords — say ok when nothing would import   → "nothing to import is said plainly" RED
//   · StellaShell — drop the menu item                  → "the door is on the + Record menu" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { kindCards, previewWords } from "../src/pages/stella/importStatementWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

describe("the words", () => {
  test("two answers to one question, in the owner's words", () => {
    const cards = kindCards();
    assert.deepEqual(cards.map((c) => c.kind), ["bank", "personal_card"]);
    assert.equal(cards[0].title, "My business bank account");
    assert.equal(cards[1].title, "A personal card I use for business");
    assert.match(cards[1].help, /needs reimbursement/);
    for (const c of cards) assert.doesNotMatch(`${c.title} ${c.help}`, /opening|closing|balance|reconcil/i);
  });

  test("the preview says what will land, and nothing is written until Import", () => {
    const w = previewWords({ created: 31, skipped: 2, closed: 0, errored: 0, first_date: "2026-01-02", last_date: "2026-01-31" });
    assert.equal(w.ok, true);
    assert.equal(w.text, "31 lines will land in your Inbox (2026-01-02 to 2026-01-31); 2 already there. Nothing is written until you press Import.");
    assert.equal(previewWords({ created: 1, skipped: 0, closed: 0, errored: 0, first_date: null, last_date: null }).text, "1 line will land in your Inbox. Nothing is written until you press Import.");
  });

  test("nothing to import is said plainly", () => {
    const dup = previewWords({ created: 0, skipped: 31, closed: 0, errored: 0, first_date: "2026-07-01", last_date: "2026-07-31" });
    assert.equal(dup.ok, false);
    assert.match(dup.text, /already in your books/);
    const closed = previewWords({ created: 0, skipped: 0, closed: 31, errored: 0, first_date: null, last_date: null });
    assert.equal(closed.ok, false);
    assert.match(closed.text, /Period Close/);
    assert.equal(previewWords({ created: 0, skipped: 0, closed: 0, errored: 5, first_date: null, last_date: null }).ok, false);
  });
});

describe("the door (a typecheck cannot see this)", () => {
  test("the door is on the + Record menu of every ledger page", () => {
    const shell = read("pages/stella/StellaShell.tsx");
    assert.match(shell, /import \{ ImportStatementModal \} from "\.\/ImportStatementModal";/);
    assert.match(shell, /item\("Import a statement", \(\) => \{ setMenuOpen\(false\); setImporting\(true\); \}, undefined, "stella-import-statement"\)/);
    assert.match(shell, /<ImportStatementModal\s*onClose=\{\(\) => setImporting\(false\)\}\s*onImported=\{\(msg\) => onRecorded\?\.\(msg\)\}/);
  });

  test("the modal asks the one question, previews, then imports under one batch id", () => {
    const m = read("pages/stella/ImportStatementModal.tsx");
    assert.match(m, /Which account is this file from\?/);
    assert.match(m, /"\/ledger\/transactions\/import\/preview"/);
    assert.match(m, /"\/ledger\/transactions\/import"/);
    assert.match(m, /fd\.append\("batch_id", batchId\);/);
    assert.match(m, /setBatchId\(newBatchId\(\)\);/, "a new file is a new batch");
    assert.match(m, /const cash = banks\.find\(\(a\) => a\.code === "1000"\);/, "Cash — Operating is the default bank account");
    assert.match(m, /disabled=\{busy \|\| preview\.summary\.created === 0\}/, "Import waits for something to import");
    assert.doesNotMatch(m, /opening|closing balance/i);
  });
});
