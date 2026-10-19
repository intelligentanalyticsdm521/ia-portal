// STELLA Inbox: Approve suggestions, and a learned Personal (19 Oct 2026).
//
// Brandon: "mark Netflix ... as personal, then I can just go to my inbox every
// week or month and just click categorize and it automatically categorizes
// everything as the system recognizes it. Then anything uncategorized stays."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { approveTargets, approveLabel, approveBody, suggestionTitle } from "../src/pages/stella/inboxBulk.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), "src", rel), "utf8").replace(/\r\n/g, "\n");

test("one press applies every shown line with a suggestion, a category or Personal; the rest stay", () => {
  const rows = [
    { transaction_id: "a", suggestion: { coa_account_id: "c1", account_name: "Software", why: "x" } },
    { transaction_id: "b", suggestion: { personal: true, coa_account_id: null, account_name: "Personal", why: "y" } },
    { transaction_id: "c", suggestion: null },
    { transaction_id: "d" },
  ];
  assert.deepEqual(approveTargets(rows).map((r) => r.transaction_id), ["a", "b"]);
  assert.equal(approveLabel(2), "Approve 2 suggestions");
  assert.equal(approveLabel(1), "Approve 1 suggestion");
  assert.equal(approveLabel(0), "Nothing to approve");
  assert.equal(approveLabel(7, true), "Approve all suggestions (7 shown)", "no search or filter: the whole Inbox");
  assert.deepEqual(approveBody([{ transaction_id: "a" }], true), {}, "the server applies the whole Inbox");
  assert.deepEqual(approveBody([{ transaction_id: "a" }], false), { transaction_ids: ["a"] });
  assert.equal(suggestionTitle({ personal: true, why: "You marked “NETFLIX” personal 2 times before" }), "You marked “NETFLIX” personal 2 times before. Approve suggestions marks it personal; nothing is saved until then.");
  assert.equal(suggestionTitle({ why: "You categorised “HOME DEPOT” this way 3 times before" }), "You categorised “HOME DEPOT” this way 3 times before. Nothing is saved until you press Categorize.");
});

test("the Inbox page: the button posts the shown suggestions, a Personal suggestion reads Personal and is never pre-picked as a category", () => {
  const page = read("pages/stella/StellaLedgerInboxPage.tsx");
  assert.match(page, /"\/ledger\/inbox\/apply-suggestions", approveBody\(targets, wholeInbox\)/);
  assert.match(page, /const wholeInbox = filter === "all" && !search\.trim\(\);/);
  assert.match(page, /data-tour="stella-inbox-approve"/);
  assert.match(page, /\{approving \? "Approving…" : approveLabel\(approveTargets\(filtered\)\.length, filter === "all" && !search\.trim\(\)\)\}/);
  assert.match(page, /if \(r\.suggestion\?\.coa_account_id && !r\.suggestion\.personal && !next\[r\.transaction_id\]\)/, "a Personal suggestion is not a category pick");
  assert.match(page, /\{r\.suggestion\.personal \? "Personal" : r\.suggestion\.account_name \|\| "—"\}/);
  assert.match(page, /setNotice\(\{ tone: r\?\.refused \? "problem" : "ok", text: r\?\.message \|\| "Approved\." \}\);/, "the server's sentence is shown");
});
