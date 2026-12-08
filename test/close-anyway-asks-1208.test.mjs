// test/close-anyway-asks-1208.test.mjs - 8 Dec 2026 (Codex money-loop close-the-month ease 2, broken): "Close anyway"
// closed November at once. With things still left it now asks once more in the app's own box, like Reopen.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { closeAnywayAsk } from "../src/pages/stella/accounting/monthEndWords.ts";

test("the Close anyway question names the month and what is left", () => {
  assert.deepEqual(closeAnywayAsk("November", 3), { title: "Close November with 3 things still to do?", body: "Everything dated in it is locked as it is now. You can reopen it later, and that is recorded.", confirmLabel: "Yes, close it", cancelLabel: "Not yet" });
  assert.equal(closeAnywayAsk("October", 1).title, "Close October with 1 thing still to do?");
});
test("Close anyway asks first; a safe close goes straight through", () => {
  const page = fs.readFileSync(new URL("../src/pages/stella/accounting/PeriodClosePage.tsx", import.meta.url), "utf8");
  assert.match(page, /if \(dialogReady && dialogReady\.safe === false\) \{ setAsk\(\{ \.\.\.closeAnywayAsk\(dialogReady\.month, dialogReady\.items\.length\), onConfirm: \(\) => void runClose\(\) \}\); return; \}/);
  const how = fs.readFileSync(new URL("../src/help/howto/reports-close-month.ts", import.meta.url), "utf8");
  assert.match(how, /IDA asks once more before it closes: Yes, close it or Not yet/);
});
