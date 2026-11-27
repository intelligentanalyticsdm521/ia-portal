// Jobs > Archive showed "$475.5" / "$325.5". Whole dollars stay short, any cents show two decimals. The page uses
// the shared Job Board formatter (src/lib/oliver/boardMoney.ts), which already does exactly this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fmtBoardMoney } from "../src/lib/oliver/boardMoney.ts";

const SRC = readFileSync(new URL("../src/pages/oliver/OliverJobsArchivePage.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the shared formatter gives whole dollars short and cents two decimals", () => {
  assert.equal(fmtBoardMoney(150), "$150");
  assert.equal(fmtBoardMoney(475.5), "$475.50");
  assert.equal(fmtBoardMoney(325.5), "$325.50");
  assert.equal(fmtBoardMoney(0), "$0");
  assert.equal(fmtBoardMoney(null), "$0");
  assert.equal(fmtBoardMoney(1234.56), "$1,234.56");
});
test("the archive page formats money with it, not a local 0-2 digit formatter", () => {
  assert.match(SRC, /import \{ fmtBoardMoney \} from ['"][^'"]*lib\/oliver\/boardMoney['"]/);
  assert.match(SRC, /function fmtMoney\(n\?: number \| null\) \{\s*return fmtBoardMoney\(n\);\s*\}/);
  assert.doesNotMatch(SRC, /minimumFractionDigits:\s*0/);
});
