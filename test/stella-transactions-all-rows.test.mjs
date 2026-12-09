// STELLA Transactions: the whole range is on the page, not the server's first 50 (19 Oct 2026).
//
// Brandon: "when I filter for things it only shows like 90 days. I have the
// date range set to all time and then trying to find stripe transfers or
// microsoft payments and nothing before August shows up."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { readAllRows, TXN_PAGE } from "../src/pages/stella/transactionsRows.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), "src", rel), "utf8").replace(/\r\n/g, "\n");

test("the page reads 200 a request until a request comes back short", async () => {
  const asked = [];
  const rows = await readAllRows(async (offset) => {
    asked.push(offset);
    if (offset === 0) return Array.from({ length: TXN_PAGE }, (_, i) => ({ id: i }));
    if (offset === TXN_PAGE) return Array.from({ length: 37 }, (_, i) => ({ id: TXN_PAGE + i }));
    return [];
  });
  assert.equal(rows.length, 237);
  assert.deepEqual(asked, [0, 200]);
  assert.deepEqual(await readAllRows(async () => null), []);
});

test("the Transactions page asks with limit and offset, for every range", () => {
  const page = read("pages/stella/StellaTransactionsPage.tsx");
  assert.match(page, /import \{ readAllRows, shownStatus, needsReviewLines, TXN_PAGE \} from "\.\/transactionsRows";/);
  assert.match(page, /readAllRows\(\(offset\) => get<StellaTransaction\[\]>\(`\/ledger\/transactions\?\$\{query \? `\$\{query\}&` : ""\}limit=\$\{TXN_PAGE\}&offset=\$\{offset\}`\)\)/);
  assert.equal(TXN_PAGE, 200, "the server's largest page");
});
