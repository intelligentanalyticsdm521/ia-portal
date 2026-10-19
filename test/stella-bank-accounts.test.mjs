// STELLA Settings → Bank and card accounts: the accounts behind each login (19 Oct 2026).
//
// Brandon: "it just connected 1 account automatically and it didn't let me
// choose and there isn't any bank information ... I have no clue which one is
// which". The page showed one row per bank; it now lists each account by name
// and last four with what came in and an "In your books" switch.
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · accountWords — drop the mask                     → "each account is named by its name and last four" RED
//   · StellaBankPage — send only the one id instead of the whole list
//                                                      → "the whole switched-off list is sent" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { accountWords } from "../src/pages/stella/bankAccountWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

describe("the words", () => {
  test("each account is named by its name and last four, its kind, and what came in", () => {
    const w = accountWords({ account_id: "a", name: "IADM Checking", mask: "0110", type: "depository", subtype: "checking", included: true, lines: 10, in_inbox: 10, first_day: "2026-07-23" });
    assert.equal(w.title, "IADM Checking ••0110");
    assert.match(w.detail, /^checking · 10 lines since /);
    assert.match(w.detail, /· 10 in the Inbox$/);
    const none = accountWords({ account_id: "b", name: "Top Maid Taxes", mask: null, subtype: "savings", included: true, lines: 0, in_inbox: 0 });
    assert.equal(none.title, "Top Maid Taxes");
    assert.equal(none.detail, "savings · nothing in yet");
    assert.equal(accountWords({ account_id: "c", included: false, lines: 1, in_inbox: 0 }).title, "Account");
  });
});

describe("the page is wired to it (a typecheck cannot see this)", () => {
  test("the whole switched-off list is sent on every switch, and the sentence says what left the Inbox", () => {
    const page = read("pages/stella/StellaBankPage.tsx");
    assert.match(page, /import \{ accountWords, type PlaidAccount \} from "\.\/bankAccountWords";/);
    assert.match(page, /const current = new Set\(it\.excluded_account_ids \|\| \[\]\);\s*if \(a\.included\) current\.add\(a\.account_id\); else current\.delete\(a\.account_id\);/);
    assert.match(page, /\{ excluded_account_ids: \[\.\.\.current\] \}/);
    assert.match(page, /uncategorized line\$\{removed === 1 \? "" : "s"\} left the Inbox; lines you had already categorized stay\./);
    assert.match(page, /<SwitchToggle on=\{a\.included\} disabled=\{busy\} label="In your books" onToggle=\{\(\) => toggleAccount\(it, a\)\} \/>/);
    assert.match(page, /data-tour="stella-bank-accounts"/);
    assert.match(page, /The accounts behind this login show after the first sync\./);
  });
});
