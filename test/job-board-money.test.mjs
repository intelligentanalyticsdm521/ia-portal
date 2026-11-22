// D-JOB-BOARD-MONEY-ONE-DECIMAL (readiness audit, 22 Nov 2026): the Job Board
// card for an accepted $325.50 quote read "$325.5".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fmtBoardMoney } from "../src/lib/oliver/boardMoney.ts";

test("cents always show two digits, whole dollars stay short", () => {
  assert.equal(fmtBoardMoney(325.5), "$325.50");
  assert.equal(fmtBoardMoney(580), "$580");
  assert.equal(fmtBoardMoney(1234.05), "$1,234.05");
  assert.equal(fmtBoardMoney(null), "$0");
});

test("the Job Board uses it", () => {
  const s = readFileSync(new URL("../src/pages/oliver/OliverJobBoardPage.tsx", import.meta.url), "utf8");
  assert.match(s, /const fmtMoney = fmtBoardMoney;/);
});
